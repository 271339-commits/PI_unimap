import { AuditOrigin } from '@prisma/client';
import { auditRepository } from '../repositories/audit.repository';
import { extractSaoPauloParts } from '../utils/timezone';
import { emitOccupancyUpdated } from './socket';

/**
 * Horários oficiais de virada de turno da UNIFIO:
 * - 19:15 -> Início do 1º horário noturno
 * - 20:55 -> Término do 1º horário noturno (Intervalo)
 * - 21:10 -> Início do 2º horário noturno
 * - 22:50 -> Término do 2º horário noturno (Liberação geral das salas)
 */
const SHIFT_TRANSITION_TIMES: Record<
  string,
  { actionType: string; description: string }
> = {
  '19:15': {
    actionType: 'SHIFT_START_1',
    description: '19:15 [Em Aula] Transição Automática: início da grade oficial do 1º horário noturno (19:15 às 20:55)',
  },
  '20:55': {
    actionType: 'SHIFT_INTERVAL',
    description: '20:55 [Intervalo] Transição Automática: término do 1º horário noturno e início do intervalo acadêmico',
  },
  '21:10': {
    actionType: 'SHIFT_START_2',
    description: '21:10 [Em Aula] Transição Automática: início da grade oficial do 2º horário noturno (21:10 às 22:50)',
  },
  '22:50': {
    actionType: 'SHIFT_END',
    description: '22:50 [Livre] Transição Automática: término do turno letivo noturno e liberação automática dos ambientes',
  },
};

let schedulerInterval: NodeJS.Timeout | null = null;
let lastTriggeredKey = '';

export function startShiftTransitionScheduler(): void {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
  }

  // Avalia a cada 15 segundos se o relógio em America/Sao_Paulo atingiu um horário de virada de turno
  schedulerInterval = setInterval(async () => {
    try {
      const sp = extractSaoPauloParts(new Date());
      // Apenas dias úteis de segunda (1) a sábado (6)
      if (sp.dayOfWeek === 0) return;

      const transition = SHIFT_TRANSITION_TIMES[sp.timeHHmm];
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
  }, 15_000);
}

