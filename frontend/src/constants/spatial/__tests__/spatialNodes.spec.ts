import { describe, expect, it } from 'vitest';
import { EvaluatedEnvironmentDTO } from '../../../types/api';
import { buildSpatialNodes, resolveLiveRoomPresentation } from '../buildSpatialNodes';
import { RAW_SPATIAL_DEFINITIONS } from '../rawSpatialCatalog';
import { toWorldCoords } from '../spatialTypes';

function makeEnvDto(overrides: Partial<EvaluatedEnvironmentDTO> & { code: string; name: string }): EvaluatedEnvironmentDTO {
  return {
    id: `env-${overrides.code}`,
    type: 'CLASSROOM',
    capacity: 45,
    isActive: true,
    block: { id: 'blk-2', code: '2', name: 'Bloco 2 - Central 02' },
    floor: { id: 'flr-2-0', level: 0, name: 'Térreo (Central 02)' },
    mapPosition: { block: 2, slot: 1 },
    status: 'FREE',
    statusLabel: 'Livre',
    visualColor: 'GREEN',
    hexColor: '#22c55e',
    precedenceLevel: 6,
    currentOccupation: null,
    activeChange: null,
    activeImpediment: null,
    nextScheduledOccupation: null,
    ...overrides,
  };
}

describe('Geometria Espacial 2D e Apresentação de Salas UNIFIO (CA-09)', () => {
  it('calcula toWorldCoords com rotação 0° e rotações trigonométricas reais dos Blocos 2 e 7', () => {
    // LASP (0°)
    expect(toWorldCoords(830, 265, 0, 0, 8)).toEqual({ x: 830, y: 273 });

    // Sala 208 (Bloco 2: [1240, 455, 12], local [-28, -58])
    const rad2 = (12 * Math.PI) / 180;
    expect(toWorldCoords(1240, 455, 12, -28, -58)).toEqual({
      x: Math.round(1240 + (-28 * Math.cos(rad2) - -58 * Math.sin(rad2))),
      y: Math.round(455 + (-28 * Math.sin(rad2) + -58 * Math.cos(rad2))),
    });

    // Sala 725 (Bloco 7: [1275, 125, 10], local [0, 42])
    const rad7 = (10 * Math.PI) / 180;
    expect(toWorldCoords(1275, 125, 10, 0, 42)).toEqual({
      x: Math.round(1275 - 42 * Math.sin(rad7)),
      y: Math.round(125 + 42 * Math.cos(rad7)),
    });
  });

  it('resolveLiveRoomPresentation formata sala ocupada, impedida (com e sem transferência) e livre', () => {
    const occupied725 = makeEnvDto({
      code: '725',
      name: 'Sala de Aula 725 | Central 07',
      status: 'OCCUPIED',
      statusLabel: 'Ocupado',
      visualColor: 'BLUE',
      hexColor: '#3b82f6',
      precedenceLevel: 5,
      currentOccupation: {
        scheduleId: 'sch-725',
        lessonId: 'lsn-725',
        subjectCode: 'ES-CCS',
        subjectName: '[PR] Computação Cognitiva e Semântica',
        professorId: 'prof-matheus',
        professorName: 'Matheus Farias Coutinho',
        classGroupId: 'cg-6b',
        classGroupName: '6º Termo B',
        courseName: 'Engenharia de Software',
        semester: 6,
        shift: 'NOTURNO',
        dayOfWeek: 1,
        startTime: '19:15',
        endTime: '20:55',
        originEnvironmentCode: '725',
        originEnvironmentName: 'Sala de Aula 725 | Central 07',
        currentEnvironmentCode: '725',
        currentEnvironmentName: 'Sala de Aula 725 | Central 07',
        isTransferred: false,
      },
    });
    expect(resolveLiveRoomPresentation(occupied725)).toEqual({
      subjectName: '[PR] Computação Cognitiva e Semântica',
      professorName: 'Matheus Farias Coutinho',
      classGroupName: '6º Termo B',
      scheduleLabel: '19:15 - 20:55',
    });

    const blockedWithTransfer208 = makeEnvDto({
      code: '208',
      name: 'Sala de Aula 208 | Central 02',
      status: 'BLOCKED',
      statusLabel: 'Impedido',
      visualColor: 'YELLOW',
      hexColor: '#eab308',
      precedenceLevel: 3,
      activeImpediment: { id: 'imp-208', severity: 'BLOCKED', reason: 'Manutenção no projetor', startsAt: '2026-11-09T00:00:00.000Z', endsAt: null, createdByName: 'Coordenação Engenharia de Software' },
      activeChange: {
        id: 'chg-208',
        scheduleId: 'sch-208',
        type: 'ROOM_TRANSFER',
        direction: 'OUTGOING_TRANSFER',
        reason: 'Manutenção no projetor',
        originEnvironmentCode: '208',
        originEnvironmentName: 'Sala de Aula 208',
        destinationEnvironmentCode: '210',
        destinationEnvironmentName: 'Sala de Aula 210',
        subjectName: 'Verificação e Validação de Software',
        professorName: 'Rafael Abrantes Silveira',
        classGroupName: '6º Termo A',
        startTime: '19:15',
        endTime: '20:55',
        startsAt: '2026-11-09T00:00:00.000Z',
        endsAt: '2026-11-23T00:00:00.000Z',
        formattedNotice: 'Aula transferida da sala 208 para a sala 210.',
      },
    });
    expect(resolveLiveRoomPresentation(blockedWithTransfer208)).toEqual({
      subjectName: 'Transferida p/ Sala 210: Verificação e Validação de Software',
      professorName: 'Rafael Abrantes Silveira',
      classGroupName: '6º Termo A',
      scheduleLabel: '19:15 - 20:55 (➔ Sala 210)',
    });

    const blockedOnly = makeEnvDto({
      code: '208',
      name: 'Sala 208',
      status: 'BLOCKED',
      activeImpediment: { id: 'imp-1', severity: 'BLOCKED', reason: 'Manutenção elétrica', startsAt: '2026-11-09T00:00:00.000Z', endsAt: null, createdByName: 'Coordenação' },
    });
    expect(resolveLiveRoomPresentation(blockedOnly)).toEqual({
      subjectName: 'Impedido: Manutenção elétrica',
      professorName: 'Coordenação / Manutenção',
      classGroupName: 'Impedido',
      scheduleLabel: 'Temporariamente indisponível',
    });

    const freeWithNext102 = makeEnvDto({
      code: '102',
      name: 'Sala de Aula 102',
      nextScheduledOccupation: {
        scheduleId: 'sch-102-2',
        subjectName: 'Trabalho de Graduação',
        professorName: 'Fernanda Lacerda Campos',
        classGroupName: '8º Termo',
        startTime: '21:10',
        endTime: '22:50',
        isIncomingTransfer: false,
      },
    });
    expect(resolveLiveRoomPresentation(freeWithNext102).subjectName).toBe('Livre agora • Próx: Trabalho de Graduação');
    expect(resolveLiveRoomPresentation(freeWithNext102).scheduleLabel).toBe('Próxima às 21:10');

    expect(resolveLiveRoomPresentation(makeEnvDto({ code: '305', name: 'Sala 305' }))).toEqual({
      subjectName: 'Ambiente Livre no Horário Atual',
      professorName: '—',
      classGroupName: 'Disponível',
      scheduleLabel: 'Livre neste turno',
    });
  });

  it('buildSpatialNodes cruza RAW_SPATIAL_DEFINITIONS com DTOs reais, preserva fallbacks e inclui salas do CRUD (CA-04)', () => {
    const dto208 = makeEnvDto({ code: '208', name: 'Sala de Aula 208 | Central 02', status: 'BLOCKED', statusLabel: 'Impedido', hexColor: '#eab308', precedenceLevel: 3, activeImpediment: { id: 'imp-208', severity: 'BLOCKED', reason: 'Manutenção no projetor', startsAt: '2026-11-09T00:00:00.000Z', endsAt: null, createdByName: 'Coordenação' } });
    const dto210 = makeEnvDto({ code: '210', name: 'Sala de Aula 210 | Central 02', status: 'OCCUPIED', statusLabel: 'Ocupado', hexColor: '#3b82f6', precedenceLevel: 4 });
    const dto725 = makeEnvDto({ code: '725', name: 'Sala de Aula 725 | Central 07', capacity: 50, status: 'OCCUPIED', statusLabel: 'Ocupado', hexColor: '#3b82f6', precedenceLevel: 5, block: { id: 'blk-7', code: '7', name: 'Bloco 7 - Central 07' }, floor: { id: 'flr-7-2', level: 2, name: '2º Andar (Central 07)' } });
    const extraRoom714 = makeEnvDto({
      code: '714',
      name: 'Sala Nova 714 | Central 07',
      block: { id: 'blk-7', code: '7', name: 'Bloco 7 - Central 07' },
      floor: { id: 'flr-7-1', level: 1, name: '1º Andar (Central 07)' },
    });

    const nodes = buildSpatialNodes([dto208, dto210, dto725, extraRoom714]);
    expect(nodes).toHaveLength(RAW_SPATIAL_DEFINITIONS.length + 1);

    const node208 = nodes.find((n) => n.code === '208')!;
    expect(node208.status).toBe('BLOCKED');
    expect(node208.evaluatedEnv?.id).toBe('env-208');
    expect(node208.targetX).toBe(toWorldCoords(...node208.blockOrigin, ...node208.localCenter).x);

    const node725 = nodes.find((n) => n.code === '725')!;
    expect(node725.capacityLabel).toBe('50 lugares');
    expect(node725.sector).toBe('Bloco 7 - Central 07 • 2º Andar (Central 07)');

    const fallbackSec = nodes.find((n) => n.code === 'b1-sec')!;
    expect(fallbackSec.id).toBe('b1-sec');
    expect(fallbackSec.evaluatedEnv).toBeUndefined();

    const node714 = nodes.find((n) => n.code === '714')!;
    expect(node714).toMatchObject({ code: '714', shortLabel: '714', blockFilterKey: 'Bloco 7' });
    expect(Number.isFinite(node714.targetX) && Number.isFinite(node714.targetY)).toBe(true);
    expect({ x: node714.targetX, y: node714.targetY }).toEqual(toWorldCoords(...node714.blockOrigin, ...node714.localCenter));

    const block7Peers = nodes.filter((n) => ['705', '709', '711', '712', '713', '725', '730'].includes(n.code));
    expect(block7Peers).toHaveLength(7);
    for (const peer of block7Peers) {
      expect(Math.hypot(node714.localCenter[0] - peer.localCenter[0], node714.localCenter[1] - peer.localCenter[1])).toBeGreaterThanOrEqual(38);
    }
  });
});
