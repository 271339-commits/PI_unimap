import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../src/app';

interface EnvMapPosition {
  originX: number; originY: number; rotationDeg: number; localX: number; localY: number;
  routeWaypoints: Array<[number, number]>; shortLabel: string; blockFilterKey: string;
}

interface EnvDto {
  code: string; status: string; precedenceLevel: number; mapPosition: EnvMapPosition | null;
  activeImpediment: { reason: string } | null;
  activeChange: { destinationEnvironmentCode: string | null; direction: string } | null;
  currentOccupation: {
    isTransferred: boolean; classGroupName: string; subjectCode: string; startTime: string; endTime: string;
  } | null;
}

describe('Integração Ocupação Dinâmica e Agenda Acadêmica (CA-02, CA-05)', () => {
  it('avalia corretamente 1º horário noturno (19:30) com transferência real 208 -> 210 e aulas do seed', async () => {
    const res = await request(app)
      .get('/api/v1/environments/occupancy')
      .query({ at: '2026-11-16T19:30:00.000-03:00' });

    expect(res.status).toBe(200);
    expect(res.body.evaluatedAt).toMatchObject({ timezone: 'America/Sao_Paulo', dayOfWeek: 1, timeHHmm: '19:30' });
    expect(res.body.summary.total).toBe(23);

    const envs = res.body.environments as EnvDto[];
    for (const env of envs) {
      expect(env.mapPosition).toMatchObject({
        originX: expect.any(Number), originY: expect.any(Number), rotationDeg: expect.any(Number),
        localX: expect.any(Number), localY: expect.any(Number),
      });
      expect((env.mapPosition?.routeWaypoints ?? []).length).toBeGreaterThanOrEqual(2);
    }

    const byCode = new Map<string, EnvDto>(envs.map((e) => [e.code, e]));
    expect(byCode.get('b1-sec')).toMatchObject({ status: 'FREE', mapPosition: { shortLabel: 'SEC', blockFilterKey: 'Bloco 1', localX: 76, localY: -12 } });
    expect(byCode.get('b6-odonto')).toMatchObject({ status: 'FREE', mapPosition: { shortLabel: '601', blockFilterKey: 'Bloco 6', originX: 465, originY: 1245 } });
    expect(byCode.get('lasp')).toMatchObject({ status: 'FREE', mapPosition: { shortLabel: 'LASP', blockFilterKey: 'LASP', originX: 830, originY: 265 } });

    const env208 = byCode.get('208');
    expect(env208?.status).toBe('BLOCKED');
    expect(env208?.precedenceLevel).toBe(3);
    expect(env208?.activeImpediment?.reason).toBe('Manutenção no projetor');
    expect(env208?.activeChange?.destinationEnvironmentCode).toBe('210');

    const env210 = byCode.get('210');
    expect(env210?.status).toBe('OCCUPIED');
    expect(env210?.precedenceLevel).toBe(4);
    expect(env210?.currentOccupation?.isTransferred).toBe(true);
    expect(env210?.currentOccupation?.classGroupName).toBe('6º Termo A');
    expect(env210?.currentOccupation?.subjectCode).toBe('ES-VVS');

    const env725 = byCode.get('725');
    expect(env725?.status).toBe('OCCUPIED');
    expect(env725?.precedenceLevel).toBe(5);
    expect(env725?.currentOccupation?.classGroupName).toBe('6º Termo B');
    expect(env725?.currentOccupation?.subjectCode).toBe('ES-CCS');

    const env305 = byCode.get('305');
    expect(env305?.status).toBe('FREE');
    expect(env305?.precedenceLevel).toBe(6);
  });

  it('avalia 2º horário noturno (21:30) e aplica filtros blockCode, status e search', async () => {
    const secondSlot = await request(app)
      .get('/api/v1/environments/occupancy')
      .query({ at: '2026-11-16T21:30:00.000-03:00', blockCode: '7' });

    expect(secondSlot.status).toBe(200);
    expect(secondSlot.body.summary.total).toBe(7);
    const env725 = (secondSlot.body.environments as EnvDto[]).find((e) => e.code === '725');
    expect(env725?.currentOccupation?.startTime).toBe('21:10');
    expect(env725?.currentOccupation?.endTime).toBe('22:50');

    const blockedOnly = await request(app)
      .get('/api/v1/environments/occupancy')
      .query({ at: '2026-11-16T21:30:00.000-03:00', status: 'BLOCKED' });

    expect(blockedOnly.status).toBe(200);
    expect((blockedOnly.body.environments as EnvDto[]).map((e) => e.code)).toEqual(['208']);

    const search725 = await request(app)
      .get('/api/v1/environments/occupancy')
      .query({ at: '2026-11-16T21:30:00.000-03:00', search: '725' });

    expect(search725.status).toBe(200);
    expect((search725.body.environments as EnvDto[]).map((e) => e.code)).toEqual(['725']);
  });

  it('retorna agenda com status TRANSFERRED, NORMAL e alertas deduplicados na Sala 208/210 e 725', async () => {
    const agenda6A = await request(app)
      .get('/api/v1/schedules/agenda')
      .query({ at: '2026-11-16T19:30:00.000-03:00', search: '6º Termo A' });

    expect(agenda6A.status).toBe(200);
    expect(agenda6A.body.selectedDayOfWeek).toBe(1);
    expect(agenda6A.body.items).toHaveLength(2);
    expect(agenda6A.body.activeAlerts).toHaveLength(1);
    expect(agenda6A.body.activeAlerts[0]).toMatchObject({
      type: 'ROOM_TRANSFER',
      originEnvironmentCode: '208',
      destinationEnvironmentCode: '210',
    });
    expect(agenda6A.body.items[0]).toMatchObject({
      operationalStatus: 'TRANSFERRED',
      isHappeningNow: true,
      plannedEnvironment: { code: '208' },
      effectiveEnvironment: { code: '210' },
    });

    const agenda6B = await request(app)
      .get('/api/v1/schedules/agenda')
      .query({ at: '2026-11-16T19:30:00.000-03:00', dayOfWeek: 1, search: '6º Termo B' });

    expect(agenda6B.status).toBe(200);
    expect(agenda6B.body.items[0]).toMatchObject({
      operationalStatus: 'NORMAL',
      plannedEnvironment: { code: '725' },
      effectiveEnvironment: { code: '725' },
    });
  });

  it('aplica fallback de fim de semana para Segunda-feira (selectedDayOfWeek = 1) quando dayOfWeek é omitido', async () => {
    const sundayAgenda = await request(app)
      .get('/api/v1/schedules/agenda')
      .query({ at: '2026-11-15T14:00:00.000-03:00' });

    expect(sundayAgenda.status).toBe(200);
    expect(sundayAgenda.body.evaluatedAt.dayOfWeek).toBe(0);
    expect(sundayAgenda.body.selectedDayOfWeek).toBe(1);
    expect(sundayAgenda.body.selectedDayLabel).toBe('Segunda-feira');
    expect(sundayAgenda.body.items.length).toBeGreaterThan(0);
  });
});
