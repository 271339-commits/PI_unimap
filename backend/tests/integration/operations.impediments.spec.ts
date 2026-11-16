import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { app } from '../../src/app';
import * as socketModule from '../../src/websocket/socket';
import { TestCleanupTracker } from '../helpers/dbCleanup';

describe('Integração Operações Administrativas, Impedimentos e Auditoria (CA-06)', () => {
  const tracker = new TestCleanupTracker();
  let adminToken = '';
  let env305Id = '';
  let schedule725Id = '';

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'coord.es@unifio.edu.br', password: 'Unifio@2026' });
    adminToken = loginRes.body.token;

    const envsRes = await request(app).get('/api/v1/environments');
    const envs = envsRes.body.environments as Array<{ id: string; code: string }>;
    env305Id = envs.find((e) => e.code === '305')!.id;

    const agendaRes = await request(app)
      .get('/api/v1/schedules/agenda')
      .query({ dayOfWeek: 1, search: '6º Termo B' });
    schedule725Id = agendaRes.body.items[0].id;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await tracker.cleanupAll();
  });

  it('registra ROOM_TRANSFER com impedimento na origem (725 -> 305), lista ativos, libera revertendo e grava auditoria', async () => {
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated');

    const registerRes = await request(app)
      .post('/api/v1/operations/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        scheduleId: schedule725Id,
        type: 'ROOM_TRANSFER',
        destinationEnvironmentId: env305Id,
        reason: 'Manutenção preventiva no sistema de som da Sala 725',
        applyOriginImpediment: true,
        impedimentSeverity: 'BLOCKED',
      });

    expect(registerRes.status).toBe(201);
    const impedimentId = registerRes.body.impediment.id as string;
    const changeId = registerRes.body.changes[0].id as string;
    tracker.trackImpediment(impedimentId);
    tracker.trackOperationalChange(changeId);

    expect(registerRes.body.impediment.severity).toBe('BLOCKED');
    expect(registerRes.body.changes[0].destinationEnvironment.code).toBe('305');
    expect(socketSpy).toHaveBeenCalledWith(
      expect.objectContaining({ trigger: 'MANUAL_ADMIN' })
    );

    const activeRes = await request(app)
      .get('/api/v1/operations/active')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(activeRes.status).toBe(200);
    expect(
      (activeRes.body.activeImpediments as Array<{ id: string }>).some((i) => i.id === impedimentId)
    ).toBe(true);
    expect(
      (activeRes.body.activeChanges as Array<{ id: string }>).some((c) => c.id === changeId)
    ).toBe(true);

    const releaseRes = await request(app)
      .patch(`/api/v1/impediments/${impedimentId}/release`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ revertAssociatedTransfers: true });

    expect(releaseRes.status).toBe(200);
    expect(releaseRes.body.releasedAt).not.toBeNull();
    expect(releaseRes.body.environment.code).toBe('725');

    const afterReleaseActive = await request(app)
      .get('/api/v1/operations/active')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(
      (afterReleaseActive.body.activeImpediments as Array<{ id: string }>).some(
        (i) => i.id === impedimentId
      )
    ).toBe(false);
    expect(
      (afterReleaseActive.body.activeChanges as Array<{ id: string }>).some(
        (c) => c.id === changeId
      )
    ).toBe(false);
  });

  it('registra CANCELLATION, revoga via PATCH /operations/:id/revoke (RN09) e consulta AuditHistory', async () => {
    const cancelRes = await request(app)
      .post('/api/v1/operations/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        scheduleId: schedule725Id,
        type: 'CANCELLATION',
        reason: 'Participação do 6º Termo B em semana acadêmica UNIFIO',
      });

    expect(cancelRes.status).toBe(201);
    const changeId = cancelRes.body.changes[0].id as string;
    tracker.trackOperationalChange(changeId);

    const revokeRes = await request(app)
      .patch(`/api/v1/operations/${changeId}/revoke`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.isActive).toBe(false);

    const auditRes = await request(app)
      .get('/api/v1/audit-history')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ origin: 'MANUAL_ADMIN', entityName: 'OperationalChange', limit: 20 });

    expect(auditRes.status).toBe(200);
    const logs = auditRes.body.logs as Array<{ entityId: string; actionType: string }>;
    expect(
      logs.some((l) => l.entityId === changeId && l.actionType === 'LESSON_CANCELLATION_REGISTERED')
    ).toBe(true);
    expect(
      logs.some((l) => l.entityId === changeId && l.actionType === 'OPERATIONAL_CHANGE_REVOKED')
    ).toBe(true);
  });
});
