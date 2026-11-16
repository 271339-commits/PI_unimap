import { AuditOrigin } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { auditRepository } from '../../src/repositories/audit.repository';
import * as socketModule from '../../src/websocket/socket';
import { startShiftTransitionScheduler } from '../../src/websocket/shiftScheduler';

describe('shiftScheduler - Agendador Automático de Turnos (CA-08)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('dispara auditoria AUTOMATIC_ENGINE e evento Socket.IO nos 4 horários oficiais (Segunda a Sábado)', async () => {
    const auditSpy = vi.spyOn(auditRepository, 'create').mockResolvedValue({} as never);
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);

    const cases = [
      { iso: '2026-11-09T19:14:50.000-03:00', time: '19:15', actionType: 'SHIFT_START_1', key: '2026-11-09_19:15' },
      { iso: '2026-11-09T20:54:50.000-03:00', time: '20:55', actionType: 'SHIFT_INTERVAL', key: '2026-11-09_20:55' },
      { iso: '2026-11-09T21:09:50.000-03:00', time: '21:10', actionType: 'SHIFT_START_2', key: '2026-11-09_21:10' },
      { iso: '2026-11-14T22:49:50.000-03:00', time: '22:50', actionType: 'SHIFT_END', key: '2026-11-14_22:50' },
    ];

    startShiftTransitionScheduler();

    for (const item of cases) {
      vi.setSystemTime(new Date(item.iso));
      await vi.advanceTimersByTimeAsync(15_000);

      expect(auditSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          origin: AuditOrigin.AUTOMATIC_ENGINE,
          actionType: item.actionType,
          entityName: 'OccupancyEngine',
          entityId: item.key,
          metadata: expect.objectContaining({
            timeHHmm: item.time,
            timezone: 'America/Sao_Paulo',
          }),
        })
      );

      expect(socketSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          trigger: 'AUTOMATIC_SHIFT',
          details: expect.objectContaining({ shiftTime: item.time }),
        })
      );
    }

    expect(auditSpy).toHaveBeenCalledTimes(4);
    expect(socketSpy).toHaveBeenCalledTimes(4);
  });

  it('deduplica disparos dentro do mesmo minuto pelo triggerKey', async () => {
    const auditSpy = vi.spyOn(auditRepository, 'create').mockResolvedValue({} as never);
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);

    // Usa terça-feira (2026-11-10) para não colidir com lastTriggeredKey do teste anterior
    vi.setSystemTime(new Date('2026-11-10T19:15:00.000-03:00'));
    startShiftTransitionScheduler();

    await vi.advanceTimersByTimeAsync(15_000); // 19:15:15 -> dispara
    await vi.advanceTimersByTimeAsync(15_000); // 19:15:30 -> ignorado pela deduplicação
    await vi.advanceTimersByTimeAsync(15_000); // 19:15:45 -> ignorado pela deduplicação

    expect(auditSpy).toHaveBeenCalledTimes(1);
    expect(auditSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        entityId: '2026-11-10_19:15',
        actionType: 'SHIFT_START_1',
      })
    );
    expect(socketSpy).toHaveBeenCalledTimes(1);
  });

  it('permanece silencioso no Domingo (dayOfWeek = 0) mesmo nos horários de turno', async () => {
    const auditSpy = vi.spyOn(auditRepository, 'create').mockResolvedValue({} as never);
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);

    // 2026-11-08 é Domingo; 22:15 UTC equivale a 19:15 em America/Sao_Paulo
    vi.setSystemTime(new Date('2026-11-08T22:14:50.000Z'));
    startShiftTransitionScheduler();

    await vi.advanceTimersByTimeAsync(15_000);

    expect(auditSpy).not.toHaveBeenCalled();
    expect(socketSpy).not.toHaveBeenCalled();
  });
});
