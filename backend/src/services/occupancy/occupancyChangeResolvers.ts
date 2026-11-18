import { ImpedimentSeverity, OperationalChangeType } from '@prisma/client';
import { EnvironmentWithOccupancyRelations } from '../../repositories/environment.repository';
import {
  ActiveImpedimentDTO,
  ActiveOperationalChangeDTO,
  NextScheduledOccupationDTO,
  OccupationContextDTO,
} from '../../types/occupancy.types';
import { SaoPauloDateTimeParts } from '../../utils/timezone';
import { formatIncomingTransferNotice, formatOutgoingChangeNotice } from './occupancyPresentation';

type ScheduleBase = EnvironmentWithOccupancyRelations['transferredChanges'][number]['schedule'];
type EnvSummary = { code: string; name: string };
type ChangeWindow = { isActive: boolean; startsAt: Date; endsAt: Date };
export type ImpedimentWindow = { releasedAt: Date | null; startsAt: Date; endsAt: Date | null };

const isWindowActiveAt = (item: ChangeWindow, ts: Date): boolean =>
  item.isActive && item.startsAt <= ts && item.endsAt >= ts;

export const isImpedimentActiveAt = (imp: ImpedimentWindow, ts: Date): boolean =>
  (imp.releasedAt === null || imp.releasedAt > ts) && imp.startsAt <= ts && (imp.endsAt === null || imp.endsAt >= ts);

const isScheduleValidOnDay = (sched: ScheduleBase, ts: Date, dayOfWeek: number): boolean =>
  sched.isActive && sched.dayOfWeek === dayOfWeek && sched.validFrom <= ts && sched.validUntil >= ts;

const isWithinSlot = (sched: ScheduleBase, timeHHmm: string): boolean =>
  sched.startTime <= timeHHmm && sched.endTime >= timeHHmm;

const pickScheduleSummary = (sched: ScheduleBase) => ({
  scheduleId: sched.id,
  subjectName: sched.lesson.subject.name,
  professorName: sched.lesson.professor.name,
  classGroupName: sched.lesson.classGroup.name,
  startTime: sched.startTime,
  endTime: sched.endTime,
});

function buildOccupationContext(
  sched: ScheduleBase,
  origin: EnvSummary,
  current: EnvSummary,
  isTransferred: boolean
): OccupationContextDTO {
  const { subject, professor, classGroup } = sched.lesson;
  return {
    ...pickScheduleSummary(sched),
    lessonId: sched.lesson.id,
    subjectCode: subject.code,
    professorId: professor.id,
    classGroupId: classGroup.id,
    courseName: classGroup.course.name,
    semester: classGroup.semester,
    shift: classGroup.shift,
    dayOfWeek: sched.dayOfWeek,
    originEnvironmentCode: origin.code,
    originEnvironmentName: origin.name,
    currentEnvironmentCode: current.code,
    currentEnvironmentName: current.name,
    isTransferred,
  };
}

function buildActiveChangeDTO(
  change: { id: string; type: OperationalChangeType; reason: string; startsAt: Date; endsAt: Date },
  sched: ScheduleBase,
  direction: ActiveOperationalChangeDTO['direction'],
  origin: EnvSummary,
  destination: { code: string | null; name: string | null },
  formattedNotice: string
): ActiveOperationalChangeDTO {
  return {
    id: change.id,
    ...pickScheduleSummary(sched),
    type: change.type,
    direction,
    reason: change.reason,
    originEnvironmentCode: origin.code,
    originEnvironmentName: origin.name,
    destinationEnvironmentCode: destination.code,
    destinationEnvironmentName: destination.name,
    startsAt: change.startsAt.toISOString(),
    endsAt: change.endsAt.toISOString(),
    formattedNotice,
  };
}

/** Verifica se há impedimento ativo da severidade solicitada para o ambiente no timestamp. */
export function findActiveImpediment(
  env: EnvironmentWithOccupancyRelations,
  timestamp: Date,
  severity: ImpedimentSeverity
): ActiveImpedimentDTO | null {
  const match = env.impediments.find((imp) => imp.severity === severity && isImpedimentActiveAt(imp, timestamp));
  if (!match) return null;
  return {
    id: match.id,
    severity: match.severity,
    reason: match.reason,
    startsAt: match.startsAt.toISOString(),
    endsAt: match.endsAt ? match.endsAt.toISOString() : null,
    createdByName: match.createdBy.name,
  };
}

/** Verifica se o ambiente recebeu uma aula transferida (ROOM_TRANSFER) ativa no horário avaliado. */
export function findActiveIncomingRoomTransfer(
  env: EnvironmentWithOccupancyRelations,
  timestamp: Date,
  dayOfWeek: number,
  timeHHmm: string
): { occupationContext: OccupationContextDTO; activeChange: ActiveOperationalChangeDTO } | null {
  for (const change of env.transferredChanges) {
    if (change.type !== OperationalChangeType.ROOM_TRANSFER || !isWindowActiveAt(change, timestamp)) continue;
    const sched = change.schedule;
    if (!isScheduleValidOnDay(sched, timestamp, dayOfWeek) || !isWithinSlot(sched, timeHHmm)) continue;
    const origin = { code: sched.environment.code, name: sched.environment.name };
    const notice = formatIncomingTransferNotice(origin.code, env.code, change.reason);
    return {
      occupationContext: buildOccupationContext(sched, origin, env, true),
      activeChange: buildActiveChangeDTO(change, sched, 'INCOMING_TRANSFER', origin, env, notice),
    };
  }
  return null;
}

/** Verifica se há aula da grade oficial ativa no horário e SEM OperationalChange ativa no timestamp. */
export function findActiveOfficialScheduleWithoutChange(
  env: EnvironmentWithOccupancyRelations,
  timestamp: Date,
  dayOfWeek: number,
  timeHHmm: string
): OccupationContextDTO | null {
  for (const sched of env.officialSchedules) {
    if (!isScheduleValidOnDay(sched, timestamp, dayOfWeek) || !isWithinSlot(sched, timeHHmm)) continue;
    if (sched.changes.some((ch) => isWindowActiveAt(ch, timestamp))) continue;
    return buildOccupationContext(sched, env, env, false);
  }
  return null;
}

/** Busca alteração operacional de saída (ROOM_TRANSFER ou CANCELLATION) associada à sala de origem. */
export function findOutgoingOperationalChange(
  env: EnvironmentWithOccupancyRelations,
  timestamp: Date,
  dayOfWeek: number,
  timeHHmm: string
): ActiveOperationalChangeDTO | null {
  const schedulesForDay = env.officialSchedules.filter((s) => isScheduleValidOnDay(s, timestamp, dayOfWeek));
  const exactSchedule = schedulesForDay.find((s) => isWithinSlot(s, timeHHmm));
  const candidates = exactSchedule
    ? [exactSchedule, ...schedulesForDay.filter((s) => s.id !== exactSchedule.id)]
    : schedulesForDay;
  const hasActiveImpediment = env.impediments.some((imp) => isImpedimentActiveAt(imp, timestamp));

  for (const sched of candidates) {
    const activeChange = sched.changes.find((ch) => isWindowActiveAt(ch, timestamp));
    if (!activeChange) continue;
    if (!isWithinSlot(sched, timeHHmm) && !hasActiveImpediment) continue;

    const destCode = activeChange.destinationEnvironment?.code ?? null;
    const destName = activeChange.destinationEnvironment?.name ?? null;
    const direction = activeChange.type === OperationalChangeType.ROOM_TRANSFER ? 'OUTGOING_TRANSFER' : 'CANCELLATION';
    const notice = formatOutgoingChangeNotice(activeChange.type, env.code, destCode, activeChange.reason);
    return buildActiveChangeDTO(activeChange, sched, direction, env, { code: destCode, name: destName }, notice);
  }
  return null;
}

/** Calcula a próxima aula prevista na sala no mesmo dia (US39), incluindo grade oficial e transferências recebidas. */
export function computeNextScheduledOccupation(
  env: EnvironmentWithOccupancyRelations,
  spParts: SaoPauloDateTimeParts
): NextScheduledOccupationDTO | null {
  const { originalTimestamp: timestamp, dayOfWeek, timeHHmm } = spParts;
  const candidates: NextScheduledOccupationDTO[] = [];

  for (const sched of env.officialSchedules) {
    if (!isScheduleValidOnDay(sched, timestamp, dayOfWeek) || sched.startTime <= timeHHmm) continue;
    if (sched.changes.some((ch) => isWindowActiveAt(ch, timestamp))) continue;
    candidates.push({ ...pickScheduleSummary(sched), isIncomingTransfer: false });
  }

  for (const change of env.transferredChanges) {
    if (change.type !== OperationalChangeType.ROOM_TRANSFER || !isWindowActiveAt(change, timestamp)) continue;
    const sched = change.schedule;
    if (!isScheduleValidOnDay(sched, timestamp, dayOfWeek) || sched.startTime <= timeHHmm) continue;
    candidates.push({
      ...pickScheduleSummary(sched),
      isIncomingTransfer: true,
      originEnvironmentCode: sched.environment.code,
    });
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.startTime.localeCompare(b.startTime));
  return candidates[0];
}
