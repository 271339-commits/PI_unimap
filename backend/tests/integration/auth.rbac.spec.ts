import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';

describe('Autenticação JWT e Controle de Acesso RBAC (CA-04)', () => {
  it('autentica ADMIN, PROFESSOR e STUDENT oficiais do seed e retorna perfis corretos', async () => {
    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'coord.es@unifio.edu.br', password: 'Unifio@2026' });

    expect(adminRes.status).toBe(200);
    expect(adminRes.body.token).toEqual(expect.any(String));
    expect(adminRes.body.user).toMatchObject({
      email: 'coord.es@unifio.edu.br',
      role: 'ADMIN',
      professorId: null,
    });

    const profRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'carlos.mendes@unifio.edu.br', password: 'Unifio@2026' });

    expect(profRes.status).toBe(200);
    expect(profRes.body.user.role).toBe('PROFESSOR');
    expect(profRes.body.user.professorId).toEqual(expect.any(String));

    const studentRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'aluno.es@unifio.edu.br', password: 'Unifio@2026' });

    expect(studentRes.status).toBe(200);
    expect(studentRes.body.user).toMatchObject({
      email: 'aluno.es@unifio.edu.br',
      role: 'STUDENT',
      professorId: null,
    });
  });

  it('rejeita senha incorreta e e-mail inexistente com 401 UNAUTHORIZED', async () => {
    const wrongPass = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'coord.es@unifio.edu.br', password: 'SenhaIncorreta@2026' });

    expect(wrongPass.status).toBe(401);
    expect(wrongPass.body.error.code).toBe('UNAUTHORIZED');

    const unknownUser = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'inexistente@unifio.edu.br', password: 'Unifio@2026' });

    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body.error.code).toBe('UNAUTHORIZED');
  });

  it('valida GET /api/v1/auth/me com token válido, ausente (401 MISSING_TOKEN) e inválido (401 INVALID_TOKEN)', async () => {
    const noToken = await request(app).get('/api/v1/auth/me');
    expect(noToken.status).toBe(401);
    expect(noToken.body.error.code).toBe('MISSING_TOKEN');

    const invalidToken = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer token.jwt.invalido');
    expect(invalidToken.status).toBe(401);
    expect(invalidToken.body.error.code).toBe('INVALID_TOKEN');

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'coord.es@unifio.edu.br', password: 'Unifio@2026' });

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.user).toMatchObject({
      email: 'coord.es@unifio.edu.br',
      role: 'ADMIN',
    });
  });

  it('bloqueia STUDENT e PROFESSOR com 403 FORBIDDEN_ADMIN_ONLY em rotas administrativas (RN08)', async () => {
    const [studentLogin, profLogin] = await Promise.all([
      request(app).post('/api/v1/auth/login').send({ email: 'aluno.es@unifio.edu.br', password: 'Unifio@2026' }),
      request(app).post('/api/v1/auth/login').send({ email: 'carlos.mendes@unifio.edu.br', password: 'Unifio@2026' }),
    ]);

    const tokens = [studentLogin.body.token as string, profLogin.body.token as string];

    for (const token of tokens) {
      const activeOps = await request(app)
        .get('/api/v1/operations/active')
        .set('Authorization', `Bearer ${token}`);
      expect(activeOps.status).toBe(403);
      expect(activeOps.body.error.code).toBe('FORBIDDEN_ADMIN_ONLY');

      const registerOp = await request(app)
        .post('/api/v1/operations/register')
        .set('Authorization', `Bearer ${token}`)
        .send({ type: 'CANCELLATION', reason: 'Teste RBAC' });
      expect(registerOp.status).toBe(403);
      expect(registerOp.body.error.code).toBe('FORBIDDEN_ADMIN_ONLY');

      const auditRes = await request(app)
        .get('/api/v1/audit-history')
        .set('Authorization', `Bearer ${token}`);
      expect(auditRes.status).toBe(403);
      expect(auditRes.body.error.code).toBe('FORBIDDEN_ADMIN_ONLY');

      const blockRes = await request(app)
        .post('/api/v1/blocks')
        .set('Authorization', `Bearer ${token}`)
        .send({ code: '9', name: 'Bloco Teste RBAC' });
      expect(blockRes.status).toBe(403);
      expect(blockRes.body.error.code).toBe('FORBIDDEN_ADMIN_ONLY');
    }
  });
});
