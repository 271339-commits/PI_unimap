import { OperationalChangeType } from '@prisma/client';
import { scheduleRepository, type ScheduleWithDetails } from '../../repositories/schedule.repository';
import { extractSaoPauloParts, type SaoPauloDateTimeParts } from '../../utils/timezone';
import {
  type AgendaAlertDTO,
  buildAgendaChangeDetails,
  buildAgendaLessonDTO,
  buildCancelledAgendaAlert,
  buildTransferredAgendaAlert,
  DAY_LABELS,
} from './scheduleAgendaPresentation';

export interface AgendaFilterParams {
  dayOfWeek?: number;
  professorId?: string;
  classGroupId?: string;
  environmentId?: string;
  search?: string;
  at?: string | Date;
}

type AgendaOperationalStatus = 'NORMAL' | 'TRANSFERRED' | 'CANCELLED';

function resolveEffectiveDayOfWeek(
  requestedDayOfWeek: number | undefined,
  currentSaoPauloDayOfWeek: number
): number {
  if (requestedDayOfWeek !== undefined) return requestedDayOfWeek;
  // Se o usuário não filtrou explicitamente por dayOfWeek e o dia atual for fim de semana (0 ou 6),
  // usa Segunda-feira (1) como padrão de exibição da grade letiva semanal
  return currentSaoPauloDayOfWeek >= 1 && currentSaoPauloDayOfWeek <= 5
    ? currentSaoPauloDayOfWeek
    : 1;
}

function resolveActiveChangeContext(
  sched: ScheduleWithDetails,
  timestamp: Date,
  activeAlertsMap: Map<string, AgendaAlertDTO>
) {
  const plannedCode = sched.environment.code;
  const plannedName = sched.environment.name;
  const activeChange = sched.changes.find(
    (ch) => ch.isActive && ch.startsAt <= timestamp && ch.endsAt >= timestamp
  );

  if (!activeChange) {
    return {
      operationalStatus: 'NORMAL' as const,
      effectiveCode: plannedCode,
      effectiveName: plannedName,
      activeChange: null,
    };
  }

  let operationalStatus: AgendaOperationalStatus = 'NORMAL';
  let effectiveCode = plannedCode;
  let effectiveName = plannedName;

  const baseAlert = {
    id: activeChange.id,
    type: activeChange.type,
    classGroupName: sched.lesson.classGroup.name,
    subjectName: sched.lesson.subject.name,
    professorName: sched.lesson.professor.name,
    originEnvironmentCode: plannedCode,
    reason: activeChange.reason,
    startTime: sched.startTime,
    endTime: sched.endTime,
  };

  if (
    activeChange.type === OperationalChangeType.ROOM_TRANSFER &&
    activeChange.destinationEnvironment
  ) {
    operationalStatus = 'TRANSFERRED';
    effectiveCode = activeChange.destinationEnvironment.code;
    effectiveName = activeChange.destinationEnvironment.name;

    const alertKey = `${sched.lesson.classGroup.id}_${plannedCode}_${effectiveCode}_${activeChange.reason}`;
    if (!activeAlertsMap.has(alertKey)) {
      activeAlertsMap.set(
        alertKey,
        buildTransferredAgendaAlert({ ...baseAlert, destinationEnvironmentCode: effectiveCode })
      );
    }
  } else if (activeChange.type === OperationalChangeType.CANCELLATION) {
    operationalStatus = 'CANCELLED';
    const alertKey = `${sched.id}_CANCELLED`;
    if (!activeAlertsMap.has(alertKey)) {
      activeAlertsMap.set(alertKey, buildCancelledAgendaAlert(baseAlert));
    }
  }

  return {
    operationalStatus,
    effectiveCode,
    effectiveName,
    activeChange: buildAgendaChangeDetails({
      id: activeChange.id,
      type: activeChange.type,
      reason: activeChange.reason,
      originEnvironmentCode: plannedCode,
      destinationEnvironmentCode: activeChange.destinationEnvironment?.code ?? null,
      startsAt: activeChange.startsAt,
      endsAt: activeChange.endsAt,
    }),
  };
}

function mapScheduleToAgendaItem(
  sched: ScheduleWithDetails,
  spParts: SaoPauloDateTimeParts,
  activeAlertsMap: Map<string, AgendaAlertDTO>
) {
  const isHappeningNow =
    sched.dayOfWeek === spParts.dayOfWeek &&
    sched.startTime <= spParts.timeHHmm &&
    sched.endTime >= spParts.timeHHmm;

  const changeContext = resolveActiveChangeContext(
    sched,
    spParts.originalTimestamp,
    activeAlertsMap
  );

  return {
    id: sched.id,
    dayOfWeek: sched.dayOfWeek,
    dayOfWeekLabel: DAY_LABELS[sched.dayOfWeek] || 'Dia útil',
    startTime: sched.startTime,
    endTime: sched.endTime,
    timeSlotLabel: `${sched.startTime} - ${sched.endTime}`,
    isHappeningNow,
    operationalStatus: changeContext.operationalStatus,
    plannedEnvironment: {
      id: sched.environment.id,
      code: sched.environment.code,
      name: sched.environment.name,
      blockCode: sched.environment.floor.block.code,
      floorLevel: sched.environment.floor.level,
    },
    effectiveEnvironment: {
      code: changeContext.effectiveCode,
      name: changeContext.effectiveName,
    },
    lesson: buildAgendaLessonDTO(sched.lesson),
    activeChange: changeContext.activeChange,
  };
}

/**
 * Consulta a agenda ("Minha Agenda") filtrada por professor, turma, sala ou dia da semana
 * em America/Sao_Paulo, destacando alertas visuais deduplicados de transferências e cancelamentos.
 */
export async function getScheduleAgenda(params: AgendaFilterParams) {
  const spParts = extractSaoPauloParts(params.at);
  const effectiveDayOfWeek = resolveEffectiveDayOfWeek(params.dayOfWeek, spParts.dayOfWeek);

  const schedules = await scheduleRepository.findSchedulesForAgenda({
    dayOfWeek: effectiveDayOfWeek,
    professorId: params.professorId,
    classGroupId: params.classGroupId,
    environmentId: params.environmentId,
    search: params.search,
    activeOnly: true,
  });

  const activeAlertsMap = new Map<string, AgendaAlertDTO>();
  const items = schedules.map((sched) => mapScheduleToAgendaItem(sched, spParts, activeAlertsMap));

  return {
    evaluatedAt: {
      iso: spParts.originalTimestamp.toISOString(),
      formattedBR: spParts.formattedBR,
      timeHHmm: spParts.timeHHmm,
      dayOfWeek: spParts.dayOfWeek,
    },
    selectedDayOfWeek: effectiveDayOfWeek,
    selectedDayLabel: DAY_LABELS[effectiveDayOfWeek] || 'Segunda-feira',
    activeAlerts: Array.from(activeAlertsMap.values()),
    items,
  };
}
