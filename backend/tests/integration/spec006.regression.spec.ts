import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { app } from '../../src/app';
import { prisma } from '../../src/config/prisma';
import * as socketModule from '../../src/websocket/socket';
import { TestCleanupTracker } from '../helpers/dbCleanup';

describe('Suíte Regressiva Complementar Spec 006 (CA-01 a CA-05)', () => {
  const tracker = new TestCleanupTracker();
  let adminToken = '';
  let adminUserId = '';
  let studentToken = '';
  const ids = { env102: '', env305: '', env713: '', env725: '', block3: '', lesson0: '', lesson1: '', sched725: '' };

  const postAdmin = (url: string, body: object) => request(app).post(url).set('Authorization', `Bearer ${adminToken}`).send(body);
  const patchAuth = (url: string, body?: object, token = adminToken) =>
    body ? request(app).patch(url).set('Authorization', `Bearer ${token}`).send(body) : request(app).patch(url).set('Authorization', `Bearer ${token}`);
  const getActiveOps = (at: string) => request(app).get('/api/v1/operations/active').set('Authorization', `Bearer ${adminToken}`).query({ at });
  const hasId = (items: Array<{ id: string }>, id: string) => items.some((item) => item.id === id);

  beforeAll(async () => {
    const [adminLogin, studentLogin, envsRes, blocksRes, catalogRes, agendaRes] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({ email: 'coord.es@unifio.edu.br', password: 'Unifio@2026' }),
      request(app).post('/api/v1/auth/login').send({ email: 'aluno.es@unifio.edu.br', password: 'Unifio@2026' }),
      request(app).get('/api/v1/environments'),
      request(app).get('/api/v1/blocks'),
      request(app).get('/api/v1/academic/catalog'),
      request(app).get('/api/v1/schedules/agenda').query({ dayOfWeek: 1, search: '6º Termo B' }),
    ]);
    adminToken = adminLogin.body.token;
    adminUserId = adminLogin.body.user.id;
    studentToken = studentLogin.body.token;

    const envs = envsRes.body.environments as Array<{ id: string; code: string }>;
    ids.env102 = envs.find((e) => e.code === '102')!.id;
    ids.env305 = envs.find((e) => e.code === '305')!.id;
    ids.env713 = envs.find((e) => e.code === '713')!.id;
    ids.env725 = envs.find((e) => e.code === '725')!.id;
    ids.block3 = (blocksRes.body.blocks as Array<{ id: string; code: string }>).find((b) => b.code === '3')!.id;
    ids.lesson0 = catalogRes.body.lessons[0].id;
    ids.lesson1 = catalogRes.body.lessons[1].id;
    ids.sched725 = agendaRes.body.items[0].id;
  });

  afterEach(() => vi.restoreAllMocks());
  afterAll(() => tracker.cleanupAll());

  it('[CA-01] mapeia P2025 em PATCH /blocks/:id/active e P2003 em POST /environments com floorId inexistente', async () => {
    const missingBlockRes = await patchAuth('/api/v1/blocks/00000000-0000-0000-0000-000000000000/active', { isActive: false });
    expect(missingBlockRes.status).toBe(404);
    expect(missingBlockRes.body.error.code).toBe('RECORD_NOT_FOUND');
    expect(missingBlockRes.body.error.message).not.toMatch(/prisma|invocation/i);
    expect(missingBlockRes.body.error.details).toBeDefined();

    const invalidFloorEnvRes = await postAdmin('/api/v1/environments', {
      code: '999', name: 'Sala FK Inexistente', type: 'CLASSROOM', floorId: '00000000-0000-0000-0000-000000000000',
    });
    expect(invalidFloorEnvRes.status).toBe(400);
    expect(invalidFloorEnvRes.body.error.code).toBe('FOREIGN_KEY_VIOLATION');
    expect(invalidFloorEnvRes.body.error.details).toBeDefined();
  });

  it('[CA-02] exige ADMIN em PATCH /blocks/:id/active, emite occupancy:updated e bloqueia 409 RN06 na Sala 305', async () => {
    const forbiddenRes = await patchAuth(`/api/v1/blocks/${ids.block3}/active`, { isActive: false }, studentToken);
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body.error.code).toBe('FORBIDDEN_ADMIN_ONLY');

    tracker.trackAuditEntity(ids.block3);
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated');
    const deactivateRes = await patchAuth(`/api/v1/blocks/${ids.block3}/active`, { isActive: false });
    expect(deactivateRes.status).toBe(200);
    expect(deactivateRes.body.isActive).toBe(false);

    try {
      expect(socketSpy).toHaveBeenCalledWith(expect.objectContaining({ trigger: 'CRUD_UPDATE' }));

      const blockedTransfer = await postAdmin('/api/v1/operations/register', {
        scheduleId: ids.sched725, type: 'ROOM_TRANSFER', destinationEnvironmentId: ids.env305, reason: 'Spec 006 RN06 Bloco 3 inativo',
      });
      expect(blockedTransfer.status).toBe(409);
      expect(blockedTransfer.body.error).toMatchObject({ code: 'DESTINATION_CONFLICT', message: expect.stringContaining('RN06') });

      const blockedSchedule = await postAdmin('/api/v1/schedules', {
        lessonId: ids.lesson0, environmentId: ids.env305, dayOfWeek: 4, startTime: '19:15', endTime: '20:55',
      });
      expect(blockedSchedule.status).toBe(409);
      expect(blockedSchedule.body.error).toMatchObject({ code: 'SCHEDULE_CONFLICT', message: expect.stringContaining('RN06') });
    } finally {
      expect((await patchAuth(`/api/v1/blocks/${ids.block3}/active`, { isActive: true })).status).toBe(200);
    }
  });

  it('[CA-03] rejeita 409 SCHEDULE_CONFLICT para UNUSABLE sem prazo (endsAt: null) e choque RN10 sob bloqueio pontual', async () => {
    const sched713 = { lessonId: ids.lesson0, environmentId: ids.env713, dayOfWeek: 4, startTime: '19:15', endTime: '20:55' };
    const unusableImp = await prisma.impediment.create({
      data: { environmentId: ids.env713, severity: 'UNUSABLE', reason: 'Spec 006 - Interdição sem prazo', startsAt: new Date('2026-11-16T08:00:00.000-03:00'), endsAt: null, createdByUserId: adminUserId },
    });
    tracker.trackImpediment(unusableImp.id);

    const rejectedIndefinite = await postAdmin('/api/v1/schedules', sched713);
    expect(rejectedIndefinite.status).toBe(409);
    expect(rejectedIndefinite.body.error).toMatchObject({ code: 'SCHEDULE_CONFLICT', message: expect.stringContaining('RN07') });
    expect((await patchAuth(`/api/v1/impediments/${unusableImp.id}/release`, { revertAssociatedTransfers: false })).status).toBe(200);

    const pointImp = await postAdmin('/api/v1/operations/register', {
      originEnvironmentId: ids.env713, type: 'CANCELLATION', reason: 'Spec 006 - Manutenção 2 dias',
      startsAt: '2026-11-16T08:00:00.000-03:00', endsAt: '2026-11-18T22:50:00.000-03:00',
      applyOriginImpediment: true, impedimentSeverity: 'BLOCKED',
    });
    expect(pointImp.status).toBe(201);
    tracker.trackImpediment(pointImp.body.impediment.id);

    const transferToBlocked = await postAdmin('/api/v1/operations/register', {
      scheduleId: ids.sched725, type: 'ROOM_TRANSFER', destinationEnvironmentId: ids.env713,
      reason: 'Spec 006 - Transferência durante bloqueio pontual',
      startsAt: '2026-11-16T19:00:00.000-03:00', endsAt: '2026-11-16T22:50:00.000-03:00',
    });
    expect(transferToBlocked.status).toBe(409);
    expect(transferToBlocked.body.error).toMatchObject({ code: 'DESTINATION_CONFLICT', message: expect.stringContaining('RN05') });

    const firstSched = await postAdmin('/api/v1/schedules', sched713);
    expect(firstSched.status).toBe(201);
    tracker.trackSchedule(firstSched.body.id);

    const conflictRn10 = await postAdmin('/api/v1/schedules', { ...sched713, lessonId: ids.lesson1 });
    expect(conflictRn10.status).toBe(409);
    expect(conflictRn10.body.error).toMatchObject({ code: 'SCHEDULE_CONFLICT', message: expect.stringContaining('RN10') });
  });

  it('[CA-04] resolve dayOfWeek = 2 na virada de dia UTC na Terça-feira noturna (21:15 -03:00 / 00:15Z)', async () => {
    expect(new Date('2026-11-17T21:15:00.000-03:00').toISOString()).toBe('2026-11-18T00:15:00.000Z');
    const regRes = await postAdmin('/api/v1/operations/register', {
      originEnvironmentId: ids.env102, type: 'CANCELLATION', reason: 'Spec 006 - Virada UTC Terça noturna',
      startsAt: '2026-11-18T00:15:00.000Z', endsAt: '2026-11-18T02:00:00.000Z', referenceAt: '2026-11-17T21:15:00.000-03:00',
    });
    expect(regRes.status).toBe(201);
    const changes = regRes.body.changes as Array<{ id: string; schedule: { dayOfWeek: number; lesson: { subject: { code: string } } } }>;
    try {
      for (const ch of changes) tracker.trackOperationalChange(ch.id);
      expect(changes.length).toBeGreaterThan(0);
      expect(changes.every((ch) => ch.schedule.dayOfWeek === 2 && ch.schedule.lesson.subject.code === 'ES-PI8')).toBe(true);
    } finally {
      for (const ch of changes) expect((await patchAuth(`/api/v1/operations/${ch.id}/revoke`)).status).toBe(200);
    }
  });

  it('[CA-05] sincroniza GET /operations/active?at= e release com revertAssociatedTransfers: true em referenceAt passado', async () => {
    const pastRef = '2026-10-12T19:30:00.000-03:00';
    const releaseRef = '2026-10-12T20:00:00.000-03:00';
    const regRes = await postAdmin('/api/v1/operations/register', {
      originEnvironmentId: ids.env725, type: 'ROOM_TRANSFER', destinationEnvironmentId: ids.env305,
      reason: 'Spec 006 - Janela passada revertAssociatedTransfers',
      applyOriginImpediment: true, impedimentSeverity: 'BLOCKED', referenceAt: pastRef,
    });
    expect(regRes.status).toBe(201);
    const impId = regRes.body.impediment.id as string;
    const changeIds = (regRes.body.changes as Array<{ id: string }>).map((c) => c.id);
    tracker.trackImpediment(impId);
    for (const chId of changeIds) tracker.trackOperationalChange(chId);

    const activeBefore = await getActiveOps(pastRef);
    expect(activeBefore.status).toBe(200);
    expect(hasId(activeBefore.body.activeImpediments, impId)).toBe(true);
    expect(changeIds.every((id) => hasId(activeBefore.body.activeChanges, id))).toBe(true);

    const releaseRes = await patchAuth(`/api/v1/impediments/${impId}/release`, { revertAssociatedTransfers: true, referenceAt: releaseRef });
    expect(releaseRes.status).toBe(200);
    expect(releaseRes.body.releasedAt).toBe(new Date(releaseRef).toISOString());

    const activeAfter = await getActiveOps(releaseRef);
    expect(hasId(activeAfter.body.activeImpediments, impId)).toBe(false);
    expect(changeIds.some((id) => hasId(activeAfter.body.activeChanges, id))).toBe(false);

    const occAfter = await request(app).get('/api/v1/environments/occupancy').query({ at: releaseRef });
    const envsAfter = occAfter.body.environments as Array<{ code: string; status: string; currentOccupation: { isTransferred: boolean } | null }>;
    expect(envsAfter.find((e) => e.code === '725')).toMatchObject({ status: 'OCCUPIED', currentOccupation: { isTransferred: false } });
    expect(envsAfter.find((e) => e.code === '305')?.status).toBe('FREE');

    const activeHistorical = await getActiveOps(pastRef);
    expect(hasId(activeHistorical.body.activeImpediments, impId)).toBe(true);
    const occHistorical = await request(app).get('/api/v1/environments/occupancy').query({ at: pastRef, search: '725' });
    expect(occHistorical.body.environments[0].status).toBe('BLOCKED');
  });
});
