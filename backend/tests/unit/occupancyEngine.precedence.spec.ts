import { ImpedimentSeverity, OperationalChangeType } from '@prisma/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { environmentRepository } from '../../src/repositories/environment.repository';
import { occupancyEngineService } from '../../src/services/OccupancyEngineService';
import { extractSaoPauloParts } from '../../src/utils/timezone';
import {
  buildImpedimentFixture,
  buildOfficialScheduleFixture,
  buildTransferFixture,
  buildUnifioBaseRoom,
  UNIFIO_CLASS_GROUPS,
  UNIFIO_PROFESSORS,
  UNIFIO_SUBJECTS,
} from '../helpers/unifioFixtures';

const MONDAY_FIRST_SLOT = extractSaoPauloParts('2026-11-09T19:30:00.000-03:00');
const WIN_START = new Date('2026-11-02T00:00:00.000-03:00');
const WIN_END = new Date('2026-11-23T23:59:59.000-03:00');

describe('OccupancyEngineService - 6 Níveis de Precedência e Filtros (CA-02)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Nível 1: ambiente INACTIVE sobrepõe impedimento UNUSABLE e aula oficial', () => {
    const base102 = buildUnifioBaseRoom('102', { isActive: false });
    const sched = buildOfficialScheduleFixture({ id: 'sch-102', environment: base102, dayOfWeek: 1, startTime: '19:15', endTime: '20:55', subject: UNIFIO_SUBJECTS.tg, professor: UNIFIO_PROFESSORS.fernanda, classGroup: UNIFIO_CLASS_GROUPS.cg8A });
    const imp = buildImpedimentFixture({ id: 'imp-102', environmentId: base102.id, severity: ImpedimentSeverity.UNUSABLE, reason: 'Reforma elétrica', startsAt: WIN_START, endsAt: WIN_END });
    const env = buildUnifioBaseRoom('102', { isActive: false, officialSchedules: [sched], impediments: [imp] });

    const res = occupancyEngineService.evaluateEnvironment(env, MONDAY_FIRST_SLOT);
    expect(res.status).toBe('INACTIVE');
    expect(res.hexColor).toBe('#6b7280');
    expect(res.visualColor).toBe('GRAY');
    expect(res.precedenceLevel).toBe(1);
    expect(res.currentOccupation).toBeNull();
    expect(res.activeImpediment).toBeNull();
    expect(res.nextScheduledOccupation).toBeNull();
  });

  it('Nível 2: UNUSABLE sobrepõe BLOCKED e aulas, preservando outgoingChange e anulando nextScheduledOccupation', () => {
    const base208 = buildUnifioBaseRoom('208');
    const base210 = buildUnifioBaseRoom('210');
    const sched = buildOfficialScheduleFixture({
      id: 'sch-208-unusable',
      environment: base208,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      changes: [{ id: 'chg-out', scheduleId: 'sch-208-unusable', type: OperationalChangeType.ROOM_TRANSFER, destinationEnvironmentId: base210.id, reason: 'Infiltração grave no teto', startsAt: WIN_START, endsAt: WIN_END, createdByUserId: 'usr-admin-es', isActive: true, createdAt: WIN_START, destinationEnvironment: { ...base210 } }],
    });
    const env = buildUnifioBaseRoom('208', {
      officialSchedules: [sched],
      impediments: [
        buildImpedimentFixture({ id: 'imp-b', environmentId: base208.id, severity: ImpedimentSeverity.BLOCKED, reason: 'Projetor', startsAt: WIN_START, endsAt: WIN_END }),
        buildImpedimentFixture({ id: 'imp-u', environmentId: base208.id, severity: ImpedimentSeverity.UNUSABLE, reason: 'Infiltração grave no teto', startsAt: WIN_START, endsAt: WIN_END }),
      ],
    });

    const res = occupancyEngineService.evaluateEnvironment(env, MONDAY_FIRST_SLOT);
    expect(res.status).toBe('UNUSABLE');
    expect(res.hexColor).toBe('#ef4444');
    expect(res.visualColor).toBe('RED');
    expect(res.precedenceLevel).toBe(2);
    expect(res.activeImpediment?.severity).toBe('UNUSABLE');
    expect(res.activeChange?.direction).toBe('OUTGOING_TRANSFER');
    expect(res.nextScheduledOccupation).toBeNull();
  });

  it('Nível 3: Sala 208 BLOCKED expõe impedimento ativo, transferência de saída p/ 210 e próxima aula livre', () => {
    const base208 = buildUnifioBaseRoom('208');
    const base210 = buildUnifioBaseRoom('210');
    const sched1 = buildOfficialScheduleFixture({
      id: 'sch-208-1',
      environment: base208,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      changes: [{ id: 'chg-208-210', scheduleId: 'sch-208-1', type: OperationalChangeType.ROOM_TRANSFER, destinationEnvironmentId: base210.id, reason: 'Manutenção no projetor', startsAt: WIN_START, endsAt: WIN_END, createdByUserId: 'usr-admin-es', isActive: true, createdAt: WIN_START, destinationEnvironment: { ...base210 } }],
    });
    const sched2 = buildOfficialScheduleFixture({ id: 'sch-208-2', environment: base208, dayOfWeek: 1, startTime: '21:10', endTime: '22:50' });
    const env208 = buildUnifioBaseRoom('208', {
      officialSchedules: [sched1, sched2],
      impediments: [buildImpedimentFixture({ id: 'imp-208', environmentId: base208.id, severity: ImpedimentSeverity.BLOCKED, reason: 'Manutenção no projetor', startsAt: WIN_START, endsAt: WIN_END })],
    });

    const res = occupancyEngineService.evaluateEnvironment(env208, MONDAY_FIRST_SLOT);
    expect(res.status).toBe('BLOCKED');
    expect(res.hexColor).toBe('#eab308');
    expect(res.precedenceLevel).toBe(3);
    expect(res.activeImpediment?.reason).toBe('Manutenção no projetor');
    expect(res.activeChange?.destinationEnvironmentCode).toBe('210');
    expect(res.nextScheduledOccupation?.startTime).toBe('21:10');
  });

  it('Nível 4: Sala 210 OCCUPIED por transferência recebida da Sala 208 (precedenceLevel 4)', () => {
    const base208 = buildUnifioBaseRoom('208');
    const base210 = buildUnifioBaseRoom('210');
    const sched208 = buildOfficialScheduleFixture({ id: 'sch-208-in', environment: base208, dayOfWeek: 1, startTime: '19:15', endTime: '20:55' });
    const transfer = buildTransferFixture({ id: 'tr-208-210', schedule: sched208, destination: base210, reason: 'Manutenção no projetor', startsAt: WIN_START, endsAt: WIN_END });
    const env210 = buildUnifioBaseRoom('210', { transferredChanges: [transfer] });

    const res = occupancyEngineService.evaluateEnvironment(env210, MONDAY_FIRST_SLOT);
    expect(res.status).toBe('OCCUPIED');
    expect(res.hexColor).toBe('#3b82f6');
    expect(res.precedenceLevel).toBe(4);
    expect(res.currentOccupation?.isTransferred).toBe(true);
    expect(res.currentOccupation?.originEnvironmentCode).toBe('208');
    expect(res.activeChange?.direction).toBe('INCOMING_TRANSFER');
  });

  it('Nível 5 e Nível 6: Sala 725 OCCUPIED oficial (nível 5), cancelamento e FREE com próxima aula (nível 6)', () => {
    const base725 = buildUnifioBaseRoom('725');
    const sched725_1 = buildOfficialScheduleFixture({ id: 'sch-725-1', environment: base725, dayOfWeek: 1, startTime: '19:15', endTime: '20:55', subject: UNIFIO_SUBJECTS.ccs, professor: UNIFIO_PROFESSORS.matheus, classGroup: UNIFIO_CLASS_GROUPS.cg6B });
    const sched725_2 = buildOfficialScheduleFixture({ id: 'sch-725-2', environment: base725, dayOfWeek: 1, startTime: '21:10', endTime: '22:50', subject: UNIFIO_SUBJECTS.ccs, professor: UNIFIO_PROFESSORS.matheus, classGroup: UNIFIO_CLASS_GROUPS.cg6B });
    const occRes = occupancyEngineService.evaluateEnvironment(buildUnifioBaseRoom('725', { officialSchedules: [sched725_1, sched725_2] }), MONDAY_FIRST_SLOT);

    expect(occRes.status).toBe('OCCUPIED');
    expect(occRes.precedenceLevel).toBe(5);
    expect(occRes.currentOccupation?.isTransferred).toBe(false);
    expect(occRes.activeChange).toBeNull();
    expect(occRes.nextScheduledOccupation?.startTime).toBe('21:10');

    const base102 = buildUnifioBaseRoom('102');
    const cancelledSched = buildOfficialScheduleFixture({
      id: 'sch-102-cancel',
      environment: base102,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      subject: UNIFIO_SUBJECTS.pi6,
      professor: UNIFIO_PROFESSORS.carlos,
      classGroup: UNIFIO_CLASS_GROUPS.cg8A,
      changes: [{ id: 'chg-cancel', scheduleId: 'sch-102-cancel', type: OperationalChangeType.CANCELLATION, destinationEnvironmentId: null, reason: 'Participação em simpósio', startsAt: WIN_START, endsAt: WIN_END, createdByUserId: 'usr-admin-es', isActive: true, createdAt: WIN_START, destinationEnvironment: null }],
    });
    const next102 = buildOfficialScheduleFixture({ id: 'sch-102-next', environment: base102, dayOfWeek: 1, startTime: '21:10', endTime: '22:50', subject: UNIFIO_SUBJECTS.tg, professor: UNIFIO_PROFESSORS.fernanda, classGroup: UNIFIO_CLASS_GROUPS.cg8A });
    const freeRes = occupancyEngineService.evaluateEnvironment(buildUnifioBaseRoom('102', { officialSchedules: [cancelledSched, next102] }), MONDAY_FIRST_SLOT);

    expect(freeRes.status).toBe('FREE');
    expect(freeRes.hexColor).toBe('#22c55e');
    expect(freeRes.precedenceLevel).toBe(6);
    expect(freeRes.activeChange?.direction).toBe('CANCELLATION');
    expect(freeRes.nextScheduledOccupation?.startTime).toBe('21:10');
  });

  it('evaluateAllEnvironments aplica filtros search/status e contabiliza summary corretamente', async () => {
    const base208 = buildUnifioBaseRoom('208', { impediments: [buildImpedimentFixture({ id: 'imp-208-s', environmentId: 'env-208', severity: ImpedimentSeverity.BLOCKED, reason: 'Manutenção no projetor', startsAt: WIN_START, endsAt: WIN_END })] });
    const base725 = buildUnifioBaseRoom('725');
    const sched725 = buildOfficialScheduleFixture({ id: 'sch-725-sum', environment: base725, dayOfWeek: 1, startTime: '19:15', endTime: '20:55', subject: UNIFIO_SUBJECTS.ccs, professor: UNIFIO_PROFESSORS.matheus, classGroup: UNIFIO_CLASS_GROUPS.cg6B });
    const env725 = buildUnifioBaseRoom('725', { officialSchedules: [sched725] });
    const env102 = buildUnifioBaseRoom('102', { isActive: false });

    vi.spyOn(environmentRepository, 'findAllForOccupancy').mockResolvedValue([base208, env725, env102]);

    const full = await occupancyEngineService.evaluateAllEnvironments({ at: '2026-11-09T19:30:00.000-03:00' });
    expect(full.summary).toEqual({ total: 3, FREE: 0, OCCUPIED: 1, BLOCKED: 1, INACTIVE: 1, UNUSABLE: 0 });

    const bySearch = await occupancyEngineService.evaluateAllEnvironments({ at: '2026-11-09T19:30:00.000-03:00', search: 'Matheus' });
    expect(bySearch.environments.map((e) => e.code)).toEqual(['725']);

    const byStatus = await occupancyEngineService.evaluateAllEnvironments({ at: '2026-11-09T19:30:00.000-03:00', status: 'BLOCKED' });
    expect(byStatus.environments.map((e) => e.code)).toEqual(['208']);
  });
});
