import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../../src/app';
import { TestCleanupTracker } from '../helpers/dbCleanup';

describe('Integração Rotas Públicas, CRUDs Estruturais/Acadêmicos, Grade e Auditoria (CA-07)', () => {
  const tracker = new TestCleanupTracker();
  let adminToken = '';
  let courseEsId = '';

  beforeAll(async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'coord.es@unifio.edu.br', password: 'Unifio@2026' });
    adminToken = loginRes.body.token;
  });

  afterAll(async () => {
    await tracker.cleanupAll();
  });

  it('responde healthcheck e listagens públicas de estrutura e catálogo acadêmico', async () => {
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body).toMatchObject({ status: 'ok', timezone: 'America/Sao_Paulo' });

    const blocks = await request(app).get('/api/v1/blocks');
    expect(blocks.status).toBe(200);
    expect(blocks.body.blocks).toHaveLength(9);

    const floors = await request(app).get('/api/v1/floors');
    expect(floors.status).toBe(200);
    expect(floors.body.floors).toHaveLength(12);

    const envs = await request(app).get('/api/v1/environments');
    expect(envs.status).toBe(200);
    expect(envs.body.environments).toHaveLength(23);
    for (const env of envs.body.environments as Array<{ mapPosition?: Record<string, unknown> }>) {
      expect(typeof env.mapPosition?.originX).toBe('number');
      expect(typeof env.mapPosition?.originY).toBe('number');
      expect(typeof env.mapPosition?.rotationDeg).toBe('number');
      expect(typeof env.mapPosition?.localX).toBe('number');
      expect(typeof env.mapPosition?.localY).toBe('number');
      expect(Array.isArray(env.mapPosition?.routeWaypoints)).toBe(true);
      expect((env.mapPosition?.routeWaypoints as unknown[]).length).toBeGreaterThanOrEqual(2);
    }

    const catalog = await request(app).get('/api/v1/academic/catalog');
    expect(catalog.status).toBe(200);
    expect(catalog.body.courses.length).toBeGreaterThanOrEqual(1);
    courseEsId = catalog.body.courses[0].id;
  });

  it('cria bloco, andar e ambiente validando regra D10/D11 (3 dígitos), erro P2002 (409) e toggle isActive', async () => {
    const blockRes = await request(app)
      .post('/api/v1/blocks')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: '8', name: 'Bloco 8 - Anexo Engenharia de Software' });
    expect(blockRes.status).toBe(201);
    const blockId = blockRes.body.id as string;
    tracker.trackBlock(blockId);

    const floorRes = await request(app)
      .post('/api/v1/floors')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ blockId, level: 0, name: 'Térreo (Central 08)' });
    expect(floorRes.status).toBe(201);
    const floorId = floorRes.body.id as string;
    tracker.trackFloor(floorId);

    const invalidEnv = await request(app)
      .post('/api/v1/environments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: '81', name: 'Sala Inválida', type: 'CLASSROOM', floorId });
    expect(invalidEnv.status).toBe(400);
    expect(invalidEnv.body.error.code).toBe('VALIDATION_ERROR');

    const envRes = await request(app)
      .post('/api/v1/environments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: '801', name: 'Sala de Aula 801 | Central 08', type: 'CLASSROOM', capacity: 45, floorId });
    expect(envRes.status).toBe(201);
    expect(envRes.body.mapPosition).toMatchObject({
      originX: 1780, originY: 440, rotationDeg: 0, shortLabel: '801', blockFilterKey: 'Bloco 8',
    });
    expect(typeof envRes.body.mapPosition?.localX).toBe('number');
    expect(typeof envRes.body.mapPosition?.localY).toBe('number');
    expect(Array.isArray(envRes.body.mapPosition?.routeWaypoints)).toBe(true);
    expect(envRes.body.mapPosition.routeWaypoints.length).toBeGreaterThanOrEqual(2);
    expect(envRes.body.mapPosition).not.toMatchObject({ x: 1, y: 1, width: 1, height: 1 });
    const envId = envRes.body.id as string;
    tracker.trackEnvironment(envId);

    const duplicateEnv = await request(app)
      .post('/api/v1/environments')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: '801', name: 'Duplicada', type: 'CLASSROOM', floorId });
    expect(duplicateEnv.status).toBe(409);
    expect(duplicateEnv.body.error.code).toBe('UNIQUE_CONSTRAINT_VIOLATION');

    const deactivateEnv = await request(app)
      .patch(`/api/v1/environments/${envId}/active`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(deactivateEnv.status).toBe(200);
    expect(deactivateEnv.body.isActive).toBe(false);

    const reactivateEnv = await request(app)
      .patch(`/api/v1/environments/${envId}/active`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: true });
    expect(reactivateEnv.status).toBe(200);

    const profRes = await request(app)
      .post('/api/v1/professors')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Prof. Marcos Vinícius Ferreira', email: 'marcos.ferreira@unifio.edu.br', registration: 'DOC-9001' });
    expect(profRes.status).toBe(201);
    tracker.trackProfessor(profRes.body.id);

    const subjRes = await request(app)
      .post('/api/v1/subjects')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'ES-TST', name: 'Tópicos Especiais em Engenharia de Software' });
    expect(subjRes.status).toBe(201);
    tracker.trackSubject(subjRes.body.id);

    const cgRes = await request(app)
      .post('/api/v1/class-groups')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: '8º Termo B', semester: 8, shift: 'NOTURNO', year: 2026, courseId: courseEsId });
    expect(cgRes.status).toBe(201);
    tracker.trackClassGroup(cgRes.body.id);

    const lessonRes = await request(app)
      .post('/api/v1/lessons')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ subjectId: subjRes.body.id, professorId: profRes.body.id, classGroupId: cgRes.body.id });
    expect(lessonRes.status).toBe(201);
    tracker.trackLesson(lessonRes.body.id);

    const schedRes = await request(app)
      .post('/api/v1/schedules')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ lessonId: lessonRes.body.id, environmentId: envId, dayOfWeek: 1, startTime: '19:15', endTime: '20:55' });
    expect(schedRes.status).toBe(201);
    const scheduleId = schedRes.body.id as string;
    tracker.trackSchedule(scheduleId);

    const conflictSched = await request(app)
      .post('/api/v1/schedules')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ lessonId: lessonRes.body.id, environmentId: envId, dayOfWeek: 1, startTime: '19:15', endTime: '20:55' });
    expect(conflictSched.status).toBe(409);
    expect(conflictSched.body.error.code).toBe('SCHEDULE_CONFLICT');

    const deactivateSched = await request(app)
      .patch(`/api/v1/schedules/${scheduleId}/deactivate`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deactivateSched.status).toBe(200);
    expect(deactivateSched.body.isActive).toBe(false);

    const auditRes = await request(app)
      .get('/api/v1/audit-history')
      .set('Authorization', `Bearer ${adminToken}`)
      .query({ limit: 30 });
    expect(auditRes.status).toBe(200);
    expect(
      (auditRes.body.logs as Array<{ entityId: string; actionType: string }>).some(
        (l) => l.entityId === scheduleId && l.actionType === 'OFFICIAL_SCHEDULE_DEACTIVATED'
      )
    ).toBe(true);
  });
});
