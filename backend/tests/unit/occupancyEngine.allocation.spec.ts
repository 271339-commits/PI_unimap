import { ImpedimentSeverity, OperationalChangeType } from '@prisma/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { environmentRepository } from '../../src/repositories/environment.repository';
import { occupancyEngineService } from '../../src/services/OccupancyEngineService';
import {
  buildImpedimentFixture,
  buildOfficialScheduleFixture,
  buildTransferFixture,
  buildUnifioBaseRoom,
  UNIFIO_CLASS_GROUPS,
  UNIFIO_PROFESSORS,
  UNIFIO_SUBJECTS,
} from '../helpers/unifioFixtures';

const STARTS_AT = new Date('2026-11-09T18:00:00.000-03:00');
const ENDS_AT = new Date('2026-11-16T23:59:59.000-03:00');

describe('OccupancyEngineService.validateEnvironmentAvailabilityForAllocation (CA-03)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('retorna indisponível quando ambiente não existe', async () => {
    vi.spyOn(environmentRepository, 'findByIdForOccupancy').mockResolvedValue(null);

    const res = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
      environmentId: 'env-inexistente',
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
    });

    expect(res).toEqual({
      available: false,
      reason: 'Ambiente de destino não encontrado.',
    });
  });

  it('bloqueia alocação em sala INACTIVE (RN06)', async () => {
    const env210 = buildUnifioBaseRoom('210', { isActive: false });
    vi.spyOn(environmentRepository, 'findByIdForOccupancy').mockResolvedValue(env210);

    const res = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
      environmentId: env210.id,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
    });

    expect(res.available).toBe(false);
    expect(res.reason).toContain('RN06');
  });

  it('bloqueia alocação quando há impedimento BLOCKED (RN05) ou UNUSABLE (RN07) no período', async () => {
    const blockedEnv = buildUnifioBaseRoom('208', {
      impediments: [
        buildImpedimentFixture({
          id: 'imp-208-blk',
          environmentId: 'env-208',
          severity: ImpedimentSeverity.BLOCKED,
          reason: 'Manutenção no projetor',
          startsAt: STARTS_AT,
          endsAt: ENDS_AT,
        }),
      ],
    });
    const spy = vi.spyOn(environmentRepository, 'findByIdForOccupancy').mockResolvedValue(blockedEnv);

    const blockedRes = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
      environmentId: blockedEnv.id,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
    });
    expect(blockedRes.available).toBe(false);
    expect(blockedRes.reason).toContain('RN05');

    const unusableEnv = buildUnifioBaseRoom('210', {
      impediments: [
        buildImpedimentFixture({
          id: 'imp-210-unu',
          environmentId: 'env-210',
          severity: ImpedimentSeverity.UNUSABLE,
          reason: 'Risco elétrico',
          startsAt: STARTS_AT,
          endsAt: null,
        }),
      ],
    });
    spy.mockResolvedValue(unusableEnv);

    const unusableRes = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
      environmentId: unusableEnv.id,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
    });
    expect(unusableRes.available).toBe(false);
    expect(unusableRes.reason).toContain('RN07');
  });

  it('detecta conflito com grade oficial (RN10) e respeita ignoreScheduleId', async () => {
    const base725 = buildUnifioBaseRoom('725');
    const sched = buildOfficialScheduleFixture({
      id: 'sch-725-mon',
      environment: base725,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      subject: UNIFIO_SUBJECTS.ccs,
      professor: UNIFIO_PROFESSORS.matheus,
      classGroup: UNIFIO_CLASS_GROUPS.cg6B,
    });
    const env725 = buildUnifioBaseRoom('725', { officialSchedules: [sched] });
    vi.spyOn(environmentRepository, 'findByIdForOccupancy').mockResolvedValue(env725);

    const conflict = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
      environmentId: env725.id,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
    });
    expect(conflict.available).toBe(false);
    expect(conflict.reason).toContain('RN10');

    const ignored = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
      environmentId: env725.id,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
      ignoreScheduleId: 'sch-725-mon',
    });
    expect(ignored.available).toBe(true);
  });

  it('permite alocação quando a aula oficial da sala destino foi liberada por OperationalChange no período', async () => {
    const base102 = buildUnifioBaseRoom('102');
    const sched = buildOfficialScheduleFixture({
      id: 'sch-102-lib',
      environment: base102,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      subject: UNIFIO_SUBJECTS.tg,
      professor: UNIFIO_PROFESSORS.fernanda,
      classGroup: UNIFIO_CLASS_GROUPS.cg8A,
      changes: [{ id: 'chg-lib', scheduleId: 'sch-102-lib', type: OperationalChangeType.CANCELLATION, destinationEnvironmentId: null, reason: 'Banca externa', startsAt: STARTS_AT, endsAt: ENDS_AT, createdByUserId: 'usr-admin-es', isActive: true, createdAt: STARTS_AT, destinationEnvironment: null }],
    });
    vi.spyOn(environmentRepository, 'findByIdForOccupancy').mockResolvedValue(buildUnifioBaseRoom('102', { officialSchedules: [sched] }));

    const res = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
      environmentId: base102.id,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
    });
    expect(res.available).toBe(true);
  });

  it('detecta conflito com outra transferência recebida (ROOM_TRANSFER) no mesmo dia e horário', async () => {
    const base208 = buildUnifioBaseRoom('208');
    const base210 = buildUnifioBaseRoom('210');
    const sched208 = buildOfficialScheduleFixture({ id: 'sch-208-tr', environment: base208, dayOfWeek: 1, startTime: '19:15', endTime: '20:55' });
    const transfer = buildTransferFixture({ id: 'tr-208-210', schedule: sched208, destination: base210, reason: 'Manutenção no projetor', startsAt: STARTS_AT, endsAt: ENDS_AT });
    vi.spyOn(environmentRepository, 'findByIdForOccupancy').mockResolvedValue(buildUnifioBaseRoom('210', { transferredChanges: [transfer] }));

    const conflict = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
      environmentId: base210.id,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      startsAt: STARTS_AT,
      endsAt: ENDS_AT,
    });
    expect(conflict.available).toBe(false);
    expect(conflict.reason).toContain('RN10');
    expect(conflict.reason).toContain('6º Termo A');
  });
});
