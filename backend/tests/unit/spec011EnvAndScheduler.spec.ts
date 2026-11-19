import { AuditOrigin, OperationalChangeType } from '@prisma/client';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { app } from '../../src/app';
import { env, resolveEnvConfig } from '../../src/config/env';
import { auditRepository } from '../../src/repositories/audit.repository';
import { infrastructureRepository } from '../../src/repositories/infrastructure.repository';
import { scheduleRepository } from '../../src/repositories/schedule.repository';
import { occupancyEngineService } from '../../src/services/OccupancyEngineService';
import { prepareOperationScope } from '../../src/services/operations';
import { createOfficialSchedule } from '../../src/services/schedules';
import { buildSaoPauloYearBounds } from '../../src/utils/timezone';
import { startShiftTransitionScheduler, stopShiftTransitionScheduler } from '../../src/websocket/shiftScheduler';
import * as socketModule from '../../src/websocket/socket';
import { buildOfficialScheduleFixture, buildUnifioBaseRoom, UNIFIO_CLASS_GROUPS, UNIFIO_PROFESSORS, UNIFIO_SUBJECTS } from '../helpers/unifioFixtures';

const ORIGINAL_ENV_SNAPSHOT = {
  DEFAULT_OPERATION_DURATION_DAYS: env.DEFAULT_OPERATION_DURATION_DAYS,
  DEFAULT_SCHEDULE_VALID_FROM: env.DEFAULT_SCHEDULE_VALID_FROM,
  DEFAULT_SCHEDULE_VALID_UNTIL: env.DEFAULT_SCHEDULE_VALID_UNTIL,
  ACADEMIC_TIME_SLOTS: env.ACADEMIC_TIME_SLOTS,
  SIMULATION_PRESETS: env.SIMULATION_PRESETS,
};

describe('Spec 011 (T01) — Env seguro, ShiftScheduler parametrizado, Vigências RN12 e /schedules/config', () => {
  afterEach(() => {
    stopShiftTransitionScheduler();
    vi.useRealTimers();
    vi.restoreAllMocks();
    Object.assign(env, ORIGINAL_ENV_SNAPSHOT);
  });

  it('exige DATABASE_URL e JWT_SECRET em NODE_ENV=production e preserva defaults fora de produção', () => {
    expect(() => resolveEnvConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgres://ok', JWT_SECRET: '   ' })).toThrow(/JWT_SECRET/);
    expect(() => resolveEnvConfig({ NODE_ENV: 'production', DATABASE_URL: '', JWT_SECRET: 'secret-ok' })).toThrow(/DATABASE_URL/);
    expect(() => resolveEnvConfig({ NODE_ENV: 'production' })).toThrow(/DATABASE_URL.*JWT_SECRET/);

    const prod = resolveEnvConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://prod/db', JWT_SECRET: 'prod-secret-key' });
    expect(prod.DATABASE_URL).toBe('postgresql://prod/db');
    expect(prod.JWT_SECRET).toBe('prod-secret-key');

    const dev = resolveEnvConfig({ NODE_ENV: 'development' });
    expect(dev.DATABASE_URL).toContain('postgresql://');
    expect(dev.JWT_SECRET.length).toBeGreaterThan(10);
    expect(dev.DEFAULT_OPERATION_DURATION_DAYS).toBe(7);
  });

  it('lê SHIFT_TRANSITIONS_JSON, SHIFT_ACTIVE_DAYS, ACADEMIC_SLOTS_JSON, SIMULATION_PRESETS_JSON e valida erros', () => {
    const custom = resolveEnvConfig({
      NODE_ENV: 'test',
      DEFAULT_OPERATION_DURATION_DAYS: '14',
      DEFAULT_SCHEDULE_VALID_FROM: '2027-02-01T00:00:00.000-03:00',
      DEFAULT_SCHEDULE_VALID_UNTIL: '2027-12-15T23:59:59.000-03:00',
      SHIFT_TRANSITIONS_JSON: JSON.stringify({ '08:00': { actionType: 'MORNING_1', description: 'Início Matutino' } }),
      SHIFT_ACTIVE_DAYS: '1,3,5',
      ACADEMIC_SLOTS_JSON: JSON.stringify([{ value: '08:00-09:40', label: '1º Matutino (08:00 às 09:40)' }]),
      SIMULATION_PRESETS_JSON: JSON.stringify([{ time: '08:30', label: 'Manhã (08:30)', hasPlayIcon: true }]),
    });

    expect(custom.DEFAULT_OPERATION_DURATION_DAYS).toBe(14);
    expect(custom.DEFAULT_SCHEDULE_VALID_FROM).toBe('2027-02-01T00:00:00.000-03:00');
    expect(custom.SHIFT_TRANSITIONS['08:00'].actionType).toBe('MORNING_1');
    expect(custom.SHIFT_ACTIVE_DAYS).toEqual([1, 3, 5]);
    expect(custom.ACADEMIC_TIME_SLOTS).toEqual([{ value: '08:00-09:40', label: '1º Matutino (08:00 às 09:40)' }]);
    expect(custom.SIMULATION_PRESETS).toEqual([{ time: '08:30', label: 'Manhã (08:30)', hasPlayIcon: true }]);

    expect(() => resolveEnvConfig({ ACADEMIC_SLOTS_JSON: JSON.stringify([{ value: '22:00-20:00', label: 'Inválido' }]) })).toThrow(/ACADEMIC_SLOTS_JSON/);
    expect(() => resolveEnvConfig({ DEFAULT_OPERATION_DURATION_DAYS: '0' })).toThrow(/DEFAULT_OPERATION_DURATION_DAYS/);
  });

  it('executa shiftScheduler com horários e dias customizados e interrompe via stopShiftTransitionScheduler', async () => {
    vi.useFakeTimers();
    const auditSpy = vi.spyOn(auditRepository, 'create').mockResolvedValue({} as never);
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);

    startShiftTransitionScheduler({
      transitions: { '08:00': { actionType: 'MORNING_START', description: '08:00 Matutino' } },
      activeDaysOfWeek: [0, 1],
      intervalMs: 5_000,
    });

    vi.setSystemTime(new Date('2026-11-08T08:00:00.000-03:00')); // Domingo (0)
    await vi.advanceTimersByTimeAsync(5_000);
    expect(auditSpy).toHaveBeenCalledTimes(1);
    expect(auditSpy).toHaveBeenLastCalledWith(expect.objectContaining({ origin: AuditOrigin.AUTOMATIC_ENGINE, actionType: 'MORNING_START' }));

    vi.setSystemTime(new Date('2026-11-10T08:00:00.000-03:00')); // Terça (2) fora de [0, 1]
    await vi.advanceTimersByTimeAsync(5_000);
    expect(auditSpy).toHaveBeenCalledTimes(1);

    stopShiftTransitionScheduler();
    vi.setSystemTime(new Date('2026-11-09T08:00:00.000-03:00')); // Segunda (1) após stop
    await vi.advanceTimersByTimeAsync(15_000);
    expect(auditSpy).toHaveBeenCalledTimes(1);
    expect(socketSpy).toHaveBeenCalledTimes(1);
  });

  it('aplica env.DEFAULT_OPERATION_DURATION_DAYS quando endsAt é omitido em prepareOperationScope', async () => {
    const env208 = buildUnifioBaseRoom('208');
    const sched = buildOfficialScheduleFixture({
      id: 'sch-208-op', environment: env208, dayOfWeek: 1, startTime: '19:15', endTime: '20:55',
      subject: UNIFIO_SUBJECTS.vvs, professor: UNIFIO_PROFESSORS.rafael, classGroup: UNIFIO_CLASS_GROUPS.cg6A,
    });
    vi.spyOn(scheduleRepository, 'findByIdWithDetails').mockResolvedValue({ ...sched, changes: [] } as never);
    vi.spyOn(infrastructureRepository, 'findEnvironmentById').mockResolvedValue(env208);

    env.DEFAULT_OPERATION_DURATION_DAYS = 14;
    const ctx = await prepareOperationScope({
      scheduleId: sched.id,
      type: OperationalChangeType.CANCELLATION,
      reason: 'Manutenção programada por 14 dias',
      referenceAt: '2026-11-16T19:30:00.000-03:00',
    });

    const diffDays = (ctx.endsAt.getTime() - ctx.refDate.getTime()) / (24 * 60 * 60 * 1000);
    expect(diffDays).toBe(14);
  });

  it('calcula vigência anual em America/Sao_Paulo na virada UTC (2027-01-01T01:30Z -> 2026) e em 2027-02-01 (2027)', async () => {
    const rolloverBounds = buildSaoPauloYearBounds('2027-01-01T01:30:00Z'); // 2026-12-31T22:30:00-03:00
    expect(rolloverBounds.year).toBe(2026);
    expect(rolloverBounds.validFrom.toISOString()).toBe(new Date('2026-01-01T00:00:00.000-03:00').toISOString());
    expect(rolloverBounds.validUntil.toISOString()).toBe(new Date('2026-12-31T23:59:59.999-03:00').toISOString());

    const bounds2027 = buildSaoPauloYearBounds('2027-02-01');
    expect(bounds2027.year).toBe(2027);
    expect(bounds2027.validFrom.toISOString()).toBe(new Date('2027-01-01T00:00:00.000-03:00').toISOString());
    expect(bounds2027.validUntil.toISOString()).toBe(new Date('2027-12-31T23:59:59.999-03:00').toISOString());

    const env725 = buildUnifioBaseRoom('725');
    vi.spyOn(occupancyEngineService, 'validateEnvironmentAvailabilityForAllocation').mockResolvedValue({ available: true, environment: env725 });
    const createSpy = vi.spyOn(scheduleRepository, 'create').mockResolvedValue({
      id: 'sch-yr', dayOfWeek: 1, startTime: '19:15', endTime: '20:55', environment: env725,
      lesson: { classGroup: UNIFIO_CLASS_GROUPS.cg6B, subject: UNIFIO_SUBJECTS.pi6, professor: UNIFIO_PROFESSORS.carlos },
    } as never);
    vi.spyOn(auditRepository, 'create').mockResolvedValue({ id: 'aud-yr' } as never);
    vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);

    await createOfficialSchedule(
      { lessonId: 'lsn-1', environmentId: env725.id, dayOfWeek: 1, startTime: '19:15', endTime: '20:55', referenceAt: '2026-12-31T22:30:00-03:00' },
      'usr-admin'
    );
    expect(createSpy).toHaveBeenLastCalledWith(expect.objectContaining({ validFrom: rolloverBounds.validFrom, validUntil: rolloverBounds.validUntil }));

    await createOfficialSchedule(
      { lessonId: 'lsn-1', environmentId: env725.id, dayOfWeek: 1, startTime: '19:15', endTime: '20:55', referenceAt: '2027-02-01' },
      'usr-admin'
    );
    expect(createSpy).toHaveBeenLastCalledWith(expect.objectContaining({ validFrom: bounds2027.validFrom, validUntil: bounds2027.validUntil }));

    await expect(
      createOfficialSchedule({ lessonId: 'lsn-1', environmentId: env725.id, dayOfWeek: 1, startTime: '19:15', endTime: '20:55', validFrom: 'invalid-date' }, 'usr-admin')
    ).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_SCHEDULE_VALIDITY' });
  });

  it('expõe rota pública GET /api/v1/schedules/config com timeSlots e simulationPresets tipados', async () => {
    const res = await request(app).get('/api/v1/schedules/config');
    expect(res.status).toBe(200);
    expect(res.body.timezone).toBe('America/Sao_Paulo');
    expect(res.body.timeSlots).toEqual([
      { value: '19:15-20:55', label: '1º Horário (19:15 às 20:55)' },
      { value: '21:10-22:50', label: '2º Horário (21:10 às 22:50)' },
    ]);
    expect(res.body.simulationPresets).toEqual([
      { time: '19:30', label: '1º Horário (19:30)', hasPlayIcon: true },
      { time: '21:00', label: 'Intervalo (21:00)', hasPlayIcon: false },
      { time: '21:30', label: '2º Horário (21:30)', hasPlayIcon: true },
      { time: '23:00', label: 'Pós-Aula (23:00)', hasPlayIcon: false },
    ]);
    expect(res.body.activeDaysOfWeek).toEqual([1, 2, 3, 4, 5, 6]);
    expect(res.body.shiftTransitions['19:15']).toBeDefined();
  });
});
