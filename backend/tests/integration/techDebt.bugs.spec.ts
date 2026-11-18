import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { TestCleanupTracker } from '../helpers/dbCleanup';

/**
 * Suíte Diagnóstica de Dívida Técnica (docs/TECH_DEBT.md Seção 4: bugs 4.1 a 4.6).
 * Nota: O bug 4.3 (ambientes novos fora de RAW_SPATIAL_DEFINITIONS) é verificado em spatialNodes.spec.ts.
 */
describe('Diagnóstico de Bugs Latentes TECH_DEBT.md Seção 4 (CA-10)', () => {
  const tracker = new TestCleanupTracker();
  let adminToken = '';
  let env305Id = '';
  let env713Id = '';
  let env725Id = '';
  let block3Id = '';
  let sampleLessonId = '';

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'coord.es@unifio.edu.br', password: 'Unifio@2026' });
    adminToken = loginRes.body.token;

    const envsRes = await request(app).get('/api/v1/environments');
    const envs = envsRes.body.environments as Array<{ id: string; code: string }>;
    env305Id = envs.find((e) => e.code === '305')!.id;
    env713Id = envs.find((e) => e.code === '713')!.id;
    env725Id = envs.find((e) => e.code === '725')!.id;

    const blocksRes = await request(app).get('/api/v1/blocks');
    block3Id = (blocksRes.body.blocks as Array<{ id: string; code: string }>).find((b) => b.code === '3')!.id;

    const catalogRes = await request(app).get('/api/v1/academic/catalog');
    sampleLessonId = catalogRes.body.lessons[0].id;
  });

  afterAll(async () => {
    await tracker.cleanupAll();
  });

  it('[Bug 4.1] operação sem scheduleId respeita apenas o dia da semana alvo sem fallback semanal', async () => {
    const tuesdaySched = await request(app)
      .post('/api/v1/schedules')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ lessonId: sampleLessonId, environmentId: env305Id, dayOfWeek: 2, startTime: '19:15', endTime: '20:55' });
    expect(tuesdaySched.status).toBe(201);
    tracker.trackSchedule(tuesdaySched.body.id);

    const sundayRes = await request(app)
      .post('/api/v1/operations/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        originEnvironmentId: env725Id,
        type: 'ROOM_TRANSFER',
        destinationEnvironmentId: env305Id,
        reason: 'Spec 006 Bug 4.1 - Domingo sem aula',
        startsAt: '2026-11-15T14:00:00.000-03:00',
        endsAt: '2026-11-20T23:00:00.000-03:00',
      });
    expect(sundayRes.status).toBe(400);
    expect(sundayRes.body.error.code).toBe('SCHEDULE_REQUIRED');

    const mondayRes = await request(app)
      .post('/api/v1/operations/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        originEnvironmentId: env725Id,
        type: 'ROOM_TRANSFER',
        destinationEnvironmentId: env305Id,
        reason: 'Spec 006 Bug 4.1 - Transferência Segunda-feira 725 -> 305',
        startsAt: '2026-11-16T19:00:00.000-03:00',
        endsAt: '2026-11-20T23:00:00.000-03:00',
      });
    expect(mondayRes.status).toBe(201);
    const createdChanges = mondayRes.body.changes as Array<{ id: string }>;
    expect(createdChanges.length).toBeGreaterThan(0);

    try {
      for (const ch of createdChanges) tracker.trackOperationalChange(ch.id);
    } finally {
      for (const ch of createdChanges) {
        const rev = await request(app)
          .patch(`/api/v1/operations/${ch.id}/revoke`)
          .set('Authorization', `Bearer ${adminToken}`);
        expect(rev.status).toBe(200);
      }
    }
  });

  it('[Bug 4.2] sincroniza OperationService com referenceAt e preserva histórico em [startsAt, releasedAt)', async () => {
    const simulatedBefore = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const get713Status = async (at: Date): Promise<string> => {
      const res = await request(app).get('/api/v1/environments/occupancy').query({ at: at.toISOString(), search: '713' });
      expect(res.status).toBe(200);
      return res.body.environments[0].status;
    };

    const regRes = await request(app)
      .post('/api/v1/operations/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        originEnvironmentId: env713Id,
        type: 'CANCELLATION',
        reason: 'Spec 006 Bug 4.2 - Manutenção Sala 713',
        applyOriginImpediment: true,
        impedimentSeverity: 'BLOCKED',
        referenceAt: simulatedBefore.toISOString(),
      });
    expect(regRes.status).toBe(201);
    const imp = regRes.body.impediment as { id: string };
    tracker.trackImpediment(imp.id);

    expect(await get713Status(simulatedBefore)).toBe('BLOCKED');

    const releaseRes = await request(app)
      .patch(`/api/v1/impediments/${imp.id}/release`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ revertAssociatedTransfers: false, referenceAt: simulatedBefore.toISOString() });
    expect(releaseRes.status).toBe(200);

    expect(await get713Status(simulatedBefore)).toBe('FREE');
    const beforeReleaseAt = new Date(simulatedBefore.getTime() - 30_000);
    expect(await get713Status(beforeReleaseAt)).toBe('BLOCKED');
  });

  it('[Bug 4.4] permite grade semestral sob manutenção pontual de 2 dias mantendo BLOCKED no período', async () => {
    for (const range of [{ validFrom: '2026-12-31T00:00:00.000-03:00', validUntil: '2026-01-01T00:00:00.000-03:00' }, { validFrom: 'invalid-date' }]) {
      const badRes = await request(app).post('/api/v1/schedules').set('Authorization', `Bearer ${adminToken}`)
        .send({ lessonId: sampleLessonId, environmentId: env713Id, dayOfWeek: 4, startTime: '19:15', endTime: '20:55', ...range });
      expect(badRes.status).toBe(400);
      expect(badRes.body.error.code).toBe('INVALID_SCHEDULE_VALIDITY');
    }
    const regImp = await request(app).post('/api/v1/operations/register').set('Authorization', `Bearer ${adminToken}`).send({
      originEnvironmentId: env713Id, type: 'CANCELLATION', reason: 'Bug 4.4 - Manutenção de 2 dias na Sala 713',
      startsAt: '2026-11-16T08:00:00.000-03:00', endsAt: '2026-11-18T22:50:00.000-03:00',
      applyOriginImpediment: true, impedimentSeverity: 'BLOCKED',
    });
    expect(regImp.status).toBe(201);
    tracker.trackImpediment(regImp.body.impediment.id);

    const schedRes = await request(app).post('/api/v1/schedules').set('Authorization', `Bearer ${adminToken}`)
      .send({ lessonId: sampleLessonId, environmentId: env713Id, dayOfWeek: 4, startTime: '19:15', endTime: '20:55' });
    expect(schedRes.status).toBe(201);
    tracker.trackSchedule(schedRes.body.id);

    for (const at of ['2026-11-16T19:30:00.000-03:00', '2026-11-18T19:30:00.000-03:00']) {
      const occ = await request(app).get('/api/v1/environments/occupancy').query({ at, search: '713' });
      expect(occ.status).toBe(200);
      expect(occ.body.environments[0]).toMatchObject({ code: '713', status: 'BLOCKED' });
    }
  });

  it('[Bug 4.5] inativação de bloco (Block.isActive = false) propaga INACTIVE na Sala 305 e restaura FREE ao reativar', async () => {
    tracker.trackAuditEntity(block3Id);
    const find305 = async () => {
      const res = await request(app).get('/api/v1/environments/occupancy').query({ at: '2026-11-16T19:30:00.000-03:00', blockCode: '3' });
      expect(res.status).toBe(200);
      return (res.body.environments as Array<{ code: string; status: string; precedenceLevel: number; hexColor: string; isActive: boolean }>).find((e) => e.code === '305');
    };

    const toggleBlock = (isActive: boolean) =>
      request(app).patch(`/api/v1/blocks/${block3Id}/active`).set('Authorization', `Bearer ${adminToken}`).send({ isActive });

    const deactivateRes = await toggleBlock(false);
    expect(deactivateRes.status).toBe(200);
    try {
      expect(deactivateRes.body.isActive).toBe(false);
      expect(await find305()).toMatchObject({ status: 'INACTIVE', precedenceLevel: 1, hexColor: '#6b7280', isActive: false });
    } finally {
      expect((await toggleBlock(true)).status).toBe(200);
    }

    expect(await find305()).toMatchObject({ status: 'FREE', precedenceLevel: 6, isActive: true });
  });

  it('[Bug 4.6] mapeia erros Prisma P2025 (404 RECORD_NOT_FOUND) e P2003 (400 FOREIGN_KEY_VIOLATION) no errorHandler', async () => {
    const missingEnvRes = await request(app)
      .patch('/api/v1/environments/00000000-0000-0000-0000-000000000000/active')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(missingEnvRes.status).toBe(404);
    expect(missingEnvRes.body.error.code).toBe('RECORD_NOT_FOUND');
    expect(missingEnvRes.body.error.message).not.toMatch(/prisma|invocation/i);
    expect(missingEnvRes.body.error.details).toBeDefined();

    const invalidFkFloorRes = await request(app)
      .post('/api/v1/floors')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ blockId: '00000000-0000-0000-0000-000000000000', level: 9, name: 'Andar Diagnóstico FK' });
    expect(invalidFkFloorRes.status).toBe(400);
    expect(invalidFkFloorRes.body.error.code).toBe('FOREIGN_KEY_VIOLATION');
    expect(invalidFkFloorRes.body.error.details).toBeDefined();
  });
});
