import { OperationalChangeType } from '@prisma/client';
import { env } from '../../config/env';
import { infrastructureRepository } from '../../repositories/infrastructure.repository';
import { scheduleRepository, ScheduleWithDetails } from '../../repositories/schedule.repository';
import { AppError } from '../../utils/errors';
import { extractSaoPauloParts, resolveSaoPauloReferenceDate } from '../../utils/timezone';
import { occupancyEngineService } from '../OccupancyEngineService';
import type {
  OperationEnvironmentRef,
  PreparedOperationContext,
  RegisterOperationInput,
} from './operationTypes';

function resolveOperationWindow(input: RegisterOperationInput): {
  refDate: Date;
  startsAt: Date;
  endsAt: Date;
} {
  const refDate = resolveSaoPauloReferenceDate(input.referenceAt);
  const startsAt = input.startsAt
    ? new Date(input.startsAt)
    : new Date(refDate.getTime() - 60 * 1000);
  const endsAt = input.endsAt
    ? new Date(input.endsAt)
    : new Date(refDate.getTime() + env.DEFAULT_OPERATION_DURATION_DAYS * 24 * 60 * 60 * 1000);

  if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || startsAt >= endsAt) {
    throw new AppError(
      'Janela de validade temporal inválida: startsAt deve ser anterior a endsAt (RN03).',
      400,
      'INVALID_TIME_WINDOW'
    );
  }

  return { refDate, startsAt, endsAt };
}

async function resolveTargetScheduleIds(
  input: RegisterOperationInput,
  startsAt: Date,
  refDate: Date
): Promise<string[]> {
  if (input.scheduleId) {
    return [input.scheduleId];
  }

  if (input.originEnvironmentId) {
    const targetDayOfWeek =
      input.dayOfWeek ?? extractSaoPauloParts(input.startsAt ? startsAt : refDate).dayOfWeek;
    const daySchedules = await scheduleRepository.findSchedulesForAgenda({
      environmentId: input.originEnvironmentId,
      dayOfWeek: targetDayOfWeek,
      activeOnly: true,
    });
    return daySchedules.map((schedule) => schedule.id);
  }

  return [];
}

async function validateDestinationEnvironment(params: {
  destinationEnvironmentId?: string;
  originEnvironmentId: string;
  validSchedules: ScheduleWithDetails[];
  startsAt: Date;
  endsAt: Date;
  refDate: Date;
}): Promise<OperationEnvironmentRef | null> {
  if (!params.destinationEnvironmentId) {
    throw new AppError(
      'Para transferência de sala (ROOM_TRANSFER), a sala de destino é obrigatória.',
      400,
      'DESTINATION_REQUIRED'
    );
  }

  if (params.destinationEnvironmentId === params.originEnvironmentId) {
    throw new AppError(
      'A sala de destino deve ser diferente da sala de origem.',
      400,
      'SAME_ENVIRONMENT'
    );
  }

  let destinationEnvironment: OperationEnvironmentRef | null = null;

  // Valida cada schedule transferida contra RN05, RN06, RN07 e RN10 na sala de destino
  for (const sched of params.validSchedules) {
    const validation = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
      environmentId: params.destinationEnvironmentId,
      dayOfWeek: sched.dayOfWeek,
      startTime: sched.startTime,
      endTime: sched.endTime,
      startsAt: params.startsAt,
      endsAt: params.endsAt,
      ignoreScheduleId: sched.id,
      referenceAt: params.refDate,
    });

    if (!validation.available || !validation.environment) {
      throw new AppError(
        validation.reason || 'A sala de destino possui conflito no horário selecionado.',
        409,
        'DESTINATION_CONFLICT'
      );
    }

    destinationEnvironment = {
      id: validation.environment.id,
      code: validation.environment.code,
      name: validation.environment.name,
    };
  }

  return destinationEnvironment;
}

/**
 * Valida motivo, janela temporal, escopo diário em America/Sao_Paulo,
 * ambiente de origem e disponibilidade da sala de destino antes da transação.
 */
export async function prepareOperationScope(
  input: RegisterOperationInput
): Promise<PreparedOperationContext> {
  const reason = input.reason.trim();
  if (!reason) {
    throw new AppError('O motivo da alteração operacional é obrigatório.', 400, 'INVALID_REASON');
  }

  const { refDate, startsAt, endsAt } = resolveOperationWindow(input);
  const targetScheduleIds = await resolveTargetScheduleIds(input, startsAt, refDate);

  if (targetScheduleIds.length === 0 && !input.applyOriginImpediment) {
    throw new AppError(
      'Selecione uma aula programada ou marque a aplicação de impedimento no ambiente.',
      400,
      'SCHEDULE_REQUIRED'
    );
  }

  const schedulesToChange = await Promise.all(
    targetScheduleIds.map((id) => scheduleRepository.findByIdWithDetails(id))
  );
  const validSchedules = schedulesToChange.filter(
    (s): s is NonNullable<typeof s> => s !== null && s.isActive
  );

  const resolvedOriginEnvironmentId =
    validSchedules[0]?.environmentId ?? input.originEnvironmentId;

  if (!resolvedOriginEnvironmentId) {
    throw new AppError('Ambiente de origem não identificado.', 400, 'ORIGIN_ENV_REQUIRED');
  }

  const originEnvironment = await infrastructureRepository.findEnvironmentById(
    resolvedOriginEnvironmentId
  );

  if (!originEnvironment) {
    throw new AppError('Ambiente de origem não encontrado.', 404, 'ORIGIN_ENV_NOT_FOUND');
  }

  let destinationEnvironment: OperationEnvironmentRef | null = null;
  if (input.type === OperationalChangeType.ROOM_TRANSFER && validSchedules.length > 0) {
    destinationEnvironment = await validateDestinationEnvironment({
      destinationEnvironmentId: input.destinationEnvironmentId,
      originEnvironmentId: originEnvironment.id,
      validSchedules,
      startsAt,
      endsAt,
      refDate,
    });
  }

  return {
    reason,
    refDate,
    startsAt,
    endsAt,
    originEnvironment: {
      id: originEnvironment.id,
      code: originEnvironment.code,
      name: originEnvironment.name,
    },
    destinationEnvironment,
    validSchedules,
  };
}
