import { AuditOrigin } from '@prisma/client';
import { type ShiftTransitionDefinition } from '../config/academicShifts';
import { env } from '../config/env';
import { auditRepository } from '../repositories/audit.repository';
import { extractSaoPauloParts } from '../utils/timezone';
import { emitOccupancyUpdated } from './socket';

export interface ShiftSchedulerOptions {
  transitions?: Record<string, ShiftTransitionDefinition>;
  activeDaysOfWeek?: number[];
  intervalMs?: number;
}

let schedulerInterval: NodeJS.Timeout | null = null;
let lastTriggeredKey = '';

export function stopShiftTransitionScheduler(): void {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
  }
  lastTriggeredKey = '';
}

export function startShiftTransitionScheduler(options: ShiftSchedulerOptions = {}): void {
  stopShiftTransitionScheduler();

  const transitions = options.transitions ?? env.SHIFT_TRANSITIONS;
  const activeDays = new Set(options.activeDaysOfWeek ?? env.SHIFT_ACTIVE_DAYS);
  const intervalMs =
    options.intervalMs && options.intervalMs > 0 ? options.intervalMs : 15_000;

  // Avalia periodicamente se o relógio em America/Sao_Paulo atingiu um horário de virada de turno
  schedulerInterval = setInterval(async () => {
    try {
      const sp = extractSaoPauloParts(new Date());
      if (!activeDays.has(sp.dayOfWeek)) return;

      const transition = transitions[sp.timeHHmm];
      if (!transition) return;

      const triggerKey = `${sp.dateISO}_${sp.timeHHmm}`;
      if (lastTriggeredKey === triggerKey) return;
      lastTriggeredKey = triggerKey;

      await auditRepository.create({
        origin: AuditOrigin.AUTOMATIC_ENGINE,
        actionType: transition.actionType,
        entityName: 'OccupancyEngine',
        entityId: triggerKey,
        description: transition.description,
        metadata: {
          dateISO: sp.dateISO,
          timeHHmm: sp.timeHHmm,
          dayOfWeek: sp.dayOfWeek,
          timezone: 'America/Sao_Paulo',
        },
      });

      emitOccupancyUpdated({
        reason: transition.description,
        trigger: 'AUTOMATIC_SHIFT',
        occurredAt: new Date().toISOString(),
        details: {
          shiftTime: sp.timeHHmm,
          dateISO: sp.dateISO,
        },
      });
    } catch (error) {
      console.error('[ShiftScheduler] Erro ao processar transição automática de turno:', error);
    }
  }, intervalMs);
}

