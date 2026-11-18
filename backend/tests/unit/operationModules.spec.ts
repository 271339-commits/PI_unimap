import { AuditOrigin, ImpedimentSeverity, OperationalChangeType, Prisma } from '@prisma/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { auditRepository } from '../../src/repositories/audit.repository';
import { impedimentRepository } from '../../src/repositories/impediment.repository';
import { infrastructureRepository } from '../../src/repositories/infrastructure.repository';
import { operationRepository } from '../../src/repositories/operation.repository';
import { scheduleRepository, type ScheduleWithDetails } from '../../src/repositories/schedule.repository';
import { transactionRepository } from '../../src/repositories/transaction.repository';
import { occupancyEngineService } from '../../src/services/OccupancyEngineService';
import {
  buildImpedimentCreatedAuditInput, buildImpedimentReleasedAuditInput,
  buildOperationalChangeAuditInput, buildOperationalChangeRevokedAuditInput,
  listActiveOperationsAndImpediments, prepareOperationScope, registerOperation,
  releaseImpediment, revokeOperationalChange,
} from '../../src/services/operations';
import { AppError } from '../../src/utils/errors';
import * as socketModule from '../../src/websocket/socket';
import {
  buildOfficialScheduleFixture, buildUnifioBaseRoom, buildUnifioEnvironment,
  UNIFIO_CLASS_GROUPS, UNIFIO_PROFESSORS, UNIFIO_SUBJECTS,
} from '../helpers/unifioFixtures';

const ADMIN_ID = 'usr-admin-es';
const SP_NIGHT_ISO = '2026-11-17T21:15:00.000-03:00'; // Terça 21:15 -03:00 (UTC já é Quarta 00:15Z)
const WIN_START = new Date('2026-11-17T18:00:00.000-03:00');
const WIN_END = new Date('2026-11-18T23:59:59.000-03:00');
const BLOCK_3 = { id: 'blk-3', code: '3', name: 'Bloco 3 - Central 03', description: 'Central 03', isActive: true };
const FLOOR_3_0 = { id: 'flr-3-0', level: 0, name: 'Térreo (Central 03)', blockId: BLOCK_3.id, block: BLOCK_3 };
const env102 = buildUnifioBaseRoom('102');
const env208 = buildUnifioBaseRoom('208');
const env210 = buildUnifioBaseRoom('210');
const env725 = buildUnifioBaseRoom('725');
const env305 = buildUnifioEnvironment({ id: 'env-305', code: '305', name: 'Sala de Aula 305 | Central 03', capacity: 50, floor: FLOOR_3_0 });
const fakeTx = {} as Prisma.TransactionClient;

function makeDetailedSchedule(
  id: string, env: typeof env208, classGroup: typeof UNIFIO_CLASS_GROUPS.cg6A,
  subject: typeof UNIFIO_SUBJECTS.ccs, professor: typeof UNIFIO_PROFESSORS.matheus
): ScheduleWithDetails {
  const base = buildOfficialScheduleFixture({ id, environment: env, dayOfWeek: 2, startTime: '21:10', endTime: '22:50', subject, professor, classGroup });
  return { ...base, environment: { ...base.environment, floor: env.floor }, changes: [] };
}

const sched208 = makeDetailedSchedule('sch-208-tue', env208, UNIFIO_CLASS_GROUPS.cg6A, UNIFIO_SUBJECTS.ccs, UNIFIO_PROFESSORS.matheus);
const sched725 = makeDetailedSchedule('sch-725-tue', env725, UNIFIO_CLASS_GROUPS.cg6B, UNIFIO_SUBJECTS.vvs, UNIFIO_PROFESSORS.rafael);

function spyOperationScope(sched: ScheduleWithDetails, origEnv: typeof env208, destEnv: typeof env210) {
  const agendaSpy = vi.spyOn(scheduleRepository, 'findSchedulesForAgenda').mockResolvedValue([sched]);
  vi.spyOn(scheduleRepository, 'findByIdWithDetails').mockResolvedValue(sched);
  vi.spyOn(infrastructureRepository, 'findEnvironmentById').mockResolvedValue(origEnv);
  const engineSpy = vi.spyOn(occupancyEngineService, 'validateEnvironmentAvailabilityForAllocation')
    .mockResolvedValue({ available: true, environment: destEnv });
  return { agendaSpy, engineSpy };
}

describe('Submódulos de OperationService (operations/*) — Isolado com Mocks', () => {
  afterEach(() => { vi.restoreAllMocks(); });

  it('operationAuditBuilder gera payloads padronizados para impedimentos, transferências, cancelamentos e revogações', () => {
    const impCreated = buildImpedimentCreatedAuditInput({
      impedimentId: 'imp-208', environmentCode: '208', severity: ImpedimentSeverity.UNUSABLE,
      reason: 'Curto-circuito no quadro', startsAt: WIN_START, endsAt: WIN_END, timeHHmm: '21:15', adminUserId: ADMIN_ID,
    });
    expect(impCreated).toMatchObject({ origin: AuditOrigin.MANUAL_ADMIN, actionType: 'IMPEDIMENT_CREATED', entityId: 'imp-208' });
    expect(impCreated.description).toContain('21:15 [Inutilizável]');

    const transferAudit = buildOperationalChangeAuditInput({
      changeId: 'chg-208', type: OperationalChangeType.ROOM_TRANSFER, originEnvironmentCode: '208', destinationEnvironmentCode: '210',
      classGroupName: '6º Termo A', subjectName: UNIFIO_SUBJECTS.ccs.name, reason: 'Manutenção no projetor', schedulesCount: 1,
      startsAt: WIN_START, endsAt: WIN_END, timeHHmm: '21:15', adminUserId: ADMIN_ID,
    });
    expect(transferAudit.actionType).toBe('ROOM_TRANSFER_REGISTERED');
    expect(transferAudit.description).toContain('208 -> 210 (6º Termo A');

    const cancelAudit = buildOperationalChangeAuditInput({
      changeId: 'chg-102', type: OperationalChangeType.CANCELLATION, originEnvironmentCode: '102', destinationEnvironmentCode: null,
      classGroupName: '8º Termo', subjectName: UNIFIO_SUBJECTS.tg.name, reason: 'Banca externa', schedulesCount: 1,
      startsAt: WIN_START, endsAt: WIN_END, timeHHmm: '21:15', adminUserId: ADMIN_ID,
    });
    expect(cancelAudit.actionType).toBe('LESSON_CANCELLATION_REGISTERED');
    expect(cancelAudit.description).toContain('Sala 102');

    expect(buildImpedimentReleasedAuditInput({
      impedimentId: 'imp-725', environmentCode: '725', previousReason: 'Som', revertAssociatedTransfers: true, timeHHmm: '21:15', adminUserId: ADMIN_ID,
    }).description).toContain('retorno das aulas');
    expect(buildOperationalChangeRevokedAuditInput({
      changeId: 'chg-725', classGroupName: '6º Termo B', originEnvironmentCode: '725', destinationEnvironmentCode: '305', timeHHmm: '21:15', adminUserId: ADMIN_ID,
    }).actionType).toBe('OPERATIONAL_CHANGE_REVOKED');
  });

  it('operationScopeValidator resolve dayOfWeek em America/Sao_Paulo (2026-11-17T21:15-03:00) e valida guardrails', async () => {
    const { agendaSpy, engineSpy } = spyOperationScope(sched208, env208, env210);
    const ctx = await prepareOperationScope({
      originEnvironmentId: env208.id, destinationEnvironmentId: env210.id, type: OperationalChangeType.ROOM_TRANSFER,
      reason: 'Manutenção no projetor', referenceAt: SP_NIGHT_ISO,
    });
    expect(agendaSpy).toHaveBeenCalledWith({ environmentId: env208.id, dayOfWeek: 2, activeOnly: true });
    expect(engineSpy).toHaveBeenCalledWith(expect.objectContaining({ environmentId: env210.id, dayOfWeek: 2, ignoreScheduleId: sched208.id }));
    expect(ctx).toMatchObject({ originEnvironment: { code: '208' }, destinationEnvironment: { code: '210' } });

    await expect(prepareOperationScope({ type: OperationalChangeType.CANCELLATION, reason: '   ' })).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_REASON' });
    await expect(prepareOperationScope({
      scheduleId: sched208.id, type: OperationalChangeType.CANCELLATION, reason: 'Teste janela',
      startsAt: WIN_END.toISOString(), endsAt: WIN_START.toISOString(),
    })).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_TIME_WINDOW' });

    agendaSpy.mockResolvedValueOnce([]);
    await expect(prepareOperationScope({
      originEnvironmentId: env208.id, type: OperationalChangeType.ROOM_TRANSFER, destinationEnvironmentId: env210.id,
      reason: 'Sem aula no dia', referenceAt: SP_NIGHT_ISO, applyOriginImpediment: false,
    })).rejects.toMatchObject({ statusCode: 400, code: 'SCHEDULE_REQUIRED' });

    spyOperationScope(sched725, env725, env305).engineSpy.mockResolvedValueOnce({ available: false, reason: 'Sala 305 já ocupada (RN10)' });
    await expect(prepareOperationScope({
      scheduleId: sched725.id, destinationEnvironmentId: env305.id, type: OperationalChangeType.ROOM_TRANSFER,
      reason: 'Troca com conflito', referenceAt: SP_NIGHT_ISO,
    })).rejects.toBeInstanceOf(AppError);
  });

  it('operationRegistrationService persiste 725 -> 305 em transação atômica e emite socket somente após commit', async () => {
    spyOperationScope(sched725, env725, env305);
    vi.spyOn(transactionRepository, 'runInTransaction').mockImplementation(async (fn) => fn(fakeTx));
    const impSpy = vi.spyOn(impedimentRepository, 'create').mockResolvedValue({ id: 'imp-725' } as never);
    const deactSpy = vi.spyOn(operationRepository, 'deactivateOverlappingForSchedule').mockResolvedValue({ count: 0 });
    const createOpSpy = vi.spyOn(operationRepository, 'create').mockResolvedValue({ id: 'chg-725', schedule: sched725 } as never);
    const auditSpy = vi.spyOn(auditRepository, 'create').mockResolvedValue({ id: 'aud-1' } as never);
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);

    const res = await registerOperation({
      scheduleId: sched725.id, type: OperationalChangeType.ROOM_TRANSFER, destinationEnvironmentId: env305.id,
      reason: 'Manutenção no som da 725', applyOriginImpediment: true, referenceAt: SP_NIGHT_ISO,
    }, ADMIN_ID);

    expect(res.impediment?.id).toBe('imp-725');
    expect(res.changes).toHaveLength(1);
    expect(impSpy).toHaveBeenCalledWith(expect.objectContaining({ environmentId: env725.id, severity: ImpedimentSeverity.BLOCKED }), fakeTx);
    expect(deactSpy).toHaveBeenCalledWith(sched725.id, expect.any(Date), expect.any(Date), fakeTx);
    expect(createOpSpy).toHaveBeenCalledWith(expect.objectContaining({ destinationEnvironmentId: env305.id }), fakeTx);
    expect(auditSpy).toHaveBeenCalledTimes(2);
    expect(auditSpy).toHaveBeenNthCalledWith(1, expect.objectContaining({ actionType: 'IMPEDIMENT_CREATED' }), fakeTx);
    expect(auditSpy).toHaveBeenNthCalledWith(2, expect.objectContaining({ actionType: 'ROOM_TRANSFER_REGISTERED' }), fakeTx);
    expect(socketSpy).toHaveBeenCalledWith(expect.objectContaining({
      trigger: 'MANUAL_ADMIN', details: { originRoom: '725', destinationRoom: '305', type: OperationalChangeType.ROOM_TRANSFER },
    }));
  });

  it('operationRegistrationService não emite socket occupancy:updated quando a transação falha', async () => {
    spyOperationScope(sched208, env208, env210);
    vi.spyOn(transactionRepository, 'runInTransaction').mockImplementation(async (fn) => fn(fakeTx));
    vi.spyOn(operationRepository, 'deactivateOverlappingForSchedule').mockResolvedValue({ count: 0 });
    vi.spyOn(operationRepository, 'create').mockRejectedValue(new Error('DB_TX_ABORTED'));
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);

    await expect(registerOperation({
      scheduleId: sched208.id, type: OperationalChangeType.ROOM_TRANSFER, destinationEnvironmentId: env210.id,
      reason: 'Falha simulada de commit', referenceAt: SP_NIGHT_ISO,
    }, ADMIN_ID)).rejects.toThrow('DB_TX_ABORTED');
    expect(socketSpy).not.toHaveBeenCalled();
  });

  it('operationLifecycleService libera impedimento revertendo transferências, revoga operação e lista ativos', async () => {
    vi.spyOn(transactionRepository, 'runInTransaction').mockImplementation(async (fn) => fn(fakeTx));
    vi.spyOn(impedimentRepository, 'findByIdWithEnvironment')
      .mockResolvedValueOnce({ id: 'imp-725', environmentId: env725.id, releasedAt: null, environment: env725 } as never)
      .mockResolvedValueOnce({ id: 'imp-old', environmentId: env102.id, releasedAt: WIN_START, environment: env102 } as never);
    vi.spyOn(impedimentRepository, 'release').mockResolvedValue({ id: 'imp-725', reason: 'Som', environment: env725 } as never);
    const schedIdsSpy = vi.spyOn(scheduleRepository, 'findIdsByEnvironmentId').mockResolvedValue([sched725.id]);
    const deactSpy = vi.spyOn(operationRepository, 'deactivateByScheduleIdsAfter').mockResolvedValue({ count: 1 });
    const auditSpy = vi.spyOn(auditRepository, 'create').mockResolvedValue({ id: 'aud-rel' } as never);
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);

    await releaseImpediment('imp-725', ADMIN_ID, true, SP_NIGHT_ISO);
    expect(schedIdsSpy).toHaveBeenCalledWith(env725.id, fakeTx);
    expect(deactSpy).toHaveBeenCalledWith([sched725.id], new Date(SP_NIGHT_ISO), fakeTx);
    expect(auditSpy).toHaveBeenCalledWith(expect.objectContaining({ actionType: 'IMPEDIMENT_RELEASED' }), fakeTx);
    expect(socketSpy).toHaveBeenCalledWith(expect.objectContaining({ details: { environmentCode: '725' } }));
    await expect(releaseImpediment('imp-old', ADMIN_ID)).rejects.toMatchObject({ statusCode: 400, code: 'ALREADY_RELEASED' });

    vi.spyOn(operationRepository, 'findByIdWithDetails').mockResolvedValue({ id: 'chg-102', schedule: sched208, destinationEnvironment: env210 } as never);
    const revokeSpy = vi.spyOn(operationRepository, 'revokeById').mockResolvedValue({ id: 'chg-102', isActive: false } as never);
    await revokeOperationalChange('chg-102', ADMIN_ID, SP_NIGHT_ISO);
    expect(revokeSpy).toHaveBeenCalledWith('chg-102', fakeTx);
    expect(auditSpy).toHaveBeenLastCalledWith(expect.objectContaining({ actionType: 'OPERATIONAL_CHANGE_REVOKED' }), fakeTx);

    const activeImpSpy = vi.spyOn(impedimentRepository, 'findActive').mockResolvedValue([]);
    const activeOpSpy = vi.spyOn(operationRepository, 'findActive').mockResolvedValue([]);
    expect(await listActiveOperationsAndImpediments(SP_NIGHT_ISO)).toEqual({ activeImpediments: [], activeChanges: [] });
    expect(activeImpSpy).toHaveBeenCalledWith(new Date(SP_NIGHT_ISO));
    expect(activeOpSpy).toHaveBeenCalledWith(new Date(SP_NIGHT_ISO));
  });
});
