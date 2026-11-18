import { ImpedimentSeverity, OperationalChangeType } from '@prisma/client';
import {
  environmentRepository,
  EnvironmentWithOccupancyRelations,
} from '../../repositories/environment.repository';
import {
  AllocationAvailabilityParams,
  AllocationAvailabilityResult,
} from '../../types/occupancy.types';
import { doTimesOverlap } from '../../utils/timezone';

type PureAllocationParams = Omit<AllocationAvailabilityParams, 'environmentId'> & {
  environmentId?: string;
};

/**
 * Avalia se um impedimento ativo bloqueia a alocação conforme o modo:
 * - OPERATIONAL_TRANSFER (padrão): bloqueia qualquer sobreposição no período (RN05/RN07);
 * - OFFICIAL_SCHEDULE: bloqueia apenas impedimentos indefinidos (endsAt === null) que
 *   iniciem até o fim da grade ou interdições finitas que cubram 100% da vigência.
 */
function doesImpedimentBlockAllocation(
  imp: EnvironmentWithOccupancyRelations['impediments'][number],
  params: PureAllocationParams
): boolean {
  if (imp.releasedAt !== null && (!params.referenceAt || imp.releasedAt <= params.referenceAt)) {
    return false;
  }

  if (params.allocationMode === 'OFFICIAL_SCHEDULE') {
    if (imp.endsAt === null) {
      return imp.startsAt <= params.endsAt;
    }
    return imp.startsAt <= params.startsAt && imp.endsAt >= params.endsAt;
  }

  return imp.startsAt <= params.endsAt && (imp.endsAt === null || imp.endsAt >= params.startsAt);
}

/**
 * Função pura que valida disponibilidade de um ambiente já carregado contra
 * RN06 (INACTIVE), RN05/RN07 (impedimentos) e RN10 (grade oficial e transferências).
 */
export function evaluateEnvironmentAllocationAvailability(
  env: EnvironmentWithOccupancyRelations | null,
  params: PureAllocationParams
): AllocationAvailabilityResult {
  if (!env) {
    return { available: false, reason: 'Ambiente de destino não encontrado.' };
  }

  // RN06: Bloco ou ambiente INACTIVE não participa de alocações operacionais
  if (!env.floor.block.isActive) {
    return {
      available: false,
      reason: `A sala ${env.code} (${env.name}) pertence a um bloco inativo (${env.floor.block.name}) e está indisponível administrativamente (RN06).`,
      environment: env,
    };
  }

  if (!env.isActive) {
    return {
      available: false,
      reason: `A sala ${env.code} (${env.name}) está INATIVA administrativamente (RN06).`,
      environment: env,
    };
  }

  // RN05 e RN07: Ambiente BLOCKED ou UNUSABLE não pode receber alocação ou transferência no período
  const conflictingImpediment = env.impediments.find((imp) =>
    doesImpedimentBlockAllocation(imp, params)
  );

  if (conflictingImpediment) {
    const severityLabel =
      conflictingImpediment.severity === ImpedimentSeverity.UNUSABLE
        ? 'INUTILIZÁVEL (RN07)'
        : 'IMPEDIDA (RN05)';
    return {
      available: false,
      reason: `A sala ${env.code} está ${severityLabel} no período informado. Motivo: ${conflictingImpediment.reason}.`,
      environment: env,
    };
  }

  // RN10: Conflito com programação oficial ativa naquela sala no mesmo dia e faixa de horário
  for (const sched of env.officialSchedules) {
    if (!sched.isActive) continue;
    if (params.ignoreScheduleId && sched.id === params.ignoreScheduleId) continue;
    if (sched.dayOfWeek !== params.dayOfWeek) continue;

    const dateOverlap =
      sched.validFrom <= params.endsAt && sched.validUntil >= params.startsAt;
    if (!dateOverlap) continue;
    if (!doTimesOverlap(sched.startTime, sched.endTime, params.startTime, params.endTime)) {
      continue;
    }

    // Verifica se essa aula oficial da sala de destino já não foi transferida/cancelada durante todo o período
    const isLiberatedByChange = sched.changes.some(
      (ch) => ch.isActive && ch.startsAt <= params.startsAt && ch.endsAt >= params.endsAt
    );
    if (!isLiberatedByChange) {
      return {
        available: false,
        reason: `Conflito de horário (RN10): A sala ${env.code} já possui aula oficial de "${sched.lesson.subject.name}" (${sched.lesson.classGroup.name}) das ${sched.startTime} às ${sched.endTime}.`,
        environment: env,
      };
    }
  }

  // RN10: Conflito com outra transferência (ROOM_TRANSFER) já direcionada para esta sala no mesmo horário
  for (const incoming of env.transferredChanges) {
    if (!incoming.isActive || incoming.type !== OperationalChangeType.ROOM_TRANSFER) continue;
    if (params.ignoreScheduleId && incoming.scheduleId === params.ignoreScheduleId) continue;

    const changeOverlap =
      incoming.startsAt <= params.endsAt && incoming.endsAt >= params.startsAt;
    if (!changeOverlap) continue;

    const sched = incoming.schedule;
    if (!sched.isActive || sched.dayOfWeek !== params.dayOfWeek) continue;
    if (doTimesOverlap(sched.startTime, sched.endTime, params.startTime, params.endTime)) {
      return {
        available: false,
        reason: `Conflito de horário (RN10): A sala ${env.code} já recebe transferência da turma ${sched.lesson.classGroup.name} (${sched.lesson.subject.name}) das ${sched.startTime} às ${sched.endTime}.`,
        environment: env,
      };
    }
  }

  return { available: true, environment: env };
}

/**
 * Consulta o ambiente e valida disponibilidade para alocação ou transferência (RN05, RN06, RN07, RN10).
 */
export async function validateEnvironmentAvailabilityForAllocation(
  params: AllocationAvailabilityParams
): Promise<AllocationAvailabilityResult> {
  const env = await environmentRepository.findByIdForOccupancy(
    params.environmentId,
    params.referenceAt
  );
  return evaluateEnvironmentAllocationAvailability(env, params);
}
