import { AuditOrigin } from '@prisma/client';
import type { AcademicTimeSlotDefinition, ShiftTransitionDefinition, SimulationPresetDefinition } from '../../config/academicShifts';
import { env } from '../../config/env';
import { auditRepository } from '../../repositories/audit.repository';
import { scheduleRepository } from '../../repositories/schedule.repository';
import { AppError } from '../../utils/errors';
import { buildSaoPauloYearBounds, UNIFIO_TIMEZONE } from '../../utils/timezone';
import { emitOccupancyUpdated } from '../../websocket/socket';
import { occupancyEngineService } from '../OccupancyEngineService';
import { DAY_LABELS } from './scheduleAgendaPresentation';

export interface CreateOfficialScheduleInput {
  lessonId: string;
  environmentId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  validFrom?: string;
  validUntil?: string;
  referenceAt?: Date | string;
}

export interface ScheduleConfigDTO {
  timezone: string;
  timeSlots: AcademicTimeSlotDefinition[];
  simulationPresets: SimulationPresetDefinition[];
  shiftTransitions: Record<string, ShiftTransitionDefinition>;
  activeDaysOfWeek: number[];
}

/** Retorna a configuração parametrizada de turnos, slots acadêmicos e presets de simulação. */
export function getScheduleConfig(): ScheduleConfigDTO {
  return {
    timezone: UNIFIO_TIMEZONE,
    timeSlots: env.ACADEMIC_TIME_SLOTS,
    simulationPresets: env.SIMULATION_PRESETS,
    shiftTransitions: env.SHIFT_TRANSITIONS,
    activeDaysOfWeek: env.SHIFT_ACTIVE_DAYS,
  };
}

/** Cria programação oficial na grade (RN01, RN10) e grava log em AuditHistory. */
export async function createOfficialSchedule(
  input: CreateOfficialScheduleInput,
  adminUserId: string,
  referenceAt?: Date | string
) {
  if (input.startTime >= input.endTime) {
    throw new AppError('O horário de início deve ser anterior ao horário de término (RN01).', 400, 'INVALID_SCHEDULE_TIME');
  }

  const fromSource = input.validFrom || env.DEFAULT_SCHEDULE_VALID_FROM;
  const untilSource = input.validUntil || env.DEFAULT_SCHEDULE_VALID_UNTIL;
  const yearBounds = !fromSource || !untilSource ? buildSaoPauloYearBounds(referenceAt ?? input.referenceAt) : null;
  const validFrom = fromSource ? new Date(fromSource) : yearBounds!.validFrom;
  const validUntil = untilSource ? new Date(untilSource) : yearBounds!.validUntil;

  if (Number.isNaN(validFrom.getTime()) || Number.isNaN(validUntil.getTime()) || validFrom >= validUntil) {
    throw new AppError('Janela de vigência inválida: validFrom deve ser anterior a validUntil (RN01).', 400, 'INVALID_SCHEDULE_VALIDITY');
  }

  const validation = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
    environmentId: input.environmentId,
    dayOfWeek: input.dayOfWeek,
    startTime: input.startTime,
    endTime: input.endTime,
    startsAt: validFrom,
    endsAt: validUntil,
    allocationMode: 'OFFICIAL_SCHEDULE',
  });

  if (!validation.available) {
    throw new AppError(validation.reason || 'Conflito de alocação na sala selecionada (RN10).', 409, 'SCHEDULE_CONFLICT');
  }

  const created = await scheduleRepository.create({
    lessonId: input.lessonId,
    environmentId: input.environmentId,
    dayOfWeek: input.dayOfWeek,
    startTime: input.startTime,
    endTime: input.endTime,
    validFrom,
    validUntil,
  });

  await auditRepository.create({
    origin: AuditOrigin.MANUAL_ADMIN,
    actionType: 'OFFICIAL_SCHEDULE_CREATED',
    entityName: 'Schedule',
    entityId: created.id,
    description: `Programação oficial cadastrada: ${created.lesson.classGroup.name} (${created.lesson.subject.name}) na Sala ${created.environment.code} (${DAY_LABELS[created.dayOfWeek]} ${created.startTime}-${created.endTime})`,
    userId: adminUserId,
  });

  emitOccupancyUpdated({ reason: `Nova aula oficial alocada na Sala ${created.environment.code}`, trigger: 'CRUD_UPDATE', occurredAt: new Date().toISOString() });
  return created;
}

/**
 * Exclusão lógica de programação oficial (RN09, US18 - proibido DELETE físico).
 */
export async function deactivateOfficialSchedule(scheduleId: string, adminUserId: string) {
  const existing = await scheduleRepository.findByIdWithDetails(scheduleId);

  if (!existing) {
    throw new AppError('Programação não encontrada.', 404, 'SCHEDULE_NOT_FOUND');
  }

  const updated = await scheduleRepository.deactivate(scheduleId);

  await auditRepository.create({
    origin: AuditOrigin.MANUAL_ADMIN,
    actionType: 'OFFICIAL_SCHEDULE_DEACTIVATED',
    entityName: 'Schedule',
    entityId: scheduleId,
    description: `Programação oficial desativada logicamente: ${existing.lesson.classGroup.name} - ${existing.lesson.subject.name} (Sala ${existing.environment.code})`,
    userId: adminUserId,
  });

  emitOccupancyUpdated({
    reason: `Programação oficial atualizada na Sala ${existing.environment.code}`,
    trigger: 'CRUD_UPDATE',
    occurredAt: new Date().toISOString(),
  });

  return updated;
}
