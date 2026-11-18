import { describe, expect, it } from 'vitest';
import { EvaluatedEnvironmentDTO } from '../../../types/api';
import { CAMPUS_BLOCKS_CONFIG } from '../../mapConfig';
import { buildSpatialNodes } from '../buildSpatialNodes';
import { RAW_SPATIAL_DEFINITIONS } from '../rawSpatialCatalog';
import { toWorldCoords } from '../spatialTypes';

function blockOf(code: string) {
  return { id: `blk-${code}`, code, name: `Bloco ${code} - Central 0${code}` };
}

function floorOf(blockCode: string, level: number, name: string) {
  return { id: `flr-${blockCode}-${level}`, level, name };
}

function makeEnvDto(
  overrides: Partial<EvaluatedEnvironmentDTO> & { code: string; name: string }
): EvaluatedEnvironmentDTO {
  return {
    id: `env-${overrides.code}`,
    type: 'CLASSROOM',
    capacity: 45,
    isActive: true,
    block: blockOf('7'),
    floor: floorOf('7', 1, '1º Andar (Central 07)'),
    mapPosition: null,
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

describe('Nós Espaciais Dinâmicos do CRUD (Spec 007 — CA-04 / CA-05)', () => {
  it('posiciona múltiplas salas dinâmicas nos Blocos 1, 2, 3 e 7 com distância >= 38px e rotas desde [1465, 1170]', () => {
    const dynEnvs: EvaluatedEnvironmentDTO[] = [
      makeEnvDto({ code: '716', name: 'Sala Nova 716 | Central 07' }),
      makeEnvDto({ code: '212', name: 'Sala Nova 212 | Central 02', block: blockOf('2'), floor: floorOf('2', 0, 'Térreo (Central 02)') }),
      makeEnvDto({ code: '714', name: 'Sala Nova 714 | Central 07' }),
      makeEnvDto({ code: '308', name: 'Sala Nova 308 | Central 03', block: blockOf('3'), floor: floorOf('3', 0, 'Térreo (Central 03)') }),
      makeEnvDto({ code: '106', name: 'Sala Nova 106 | Central 01', block: blockOf('1'), floor: floorOf('1', 0, 'Térreo (Central 01)') }),
      makeEnvDto({ code: '715', name: 'Sala Nova 715 | Central 07' }),
    ];

    const nodes = buildSpatialNodes(dynEnvs);
    const sortedNodes = buildSpatialNodes([...dynEnvs].sort((a, b) => a.code.localeCompare(b.code)));
    expect(nodes).toHaveLength(RAW_SPATIAL_DEFINITIONS.length + 6);
    expect(nodes).toEqual(sortedNodes);

    const expectedBlocks: Record<string, string> = {
      '714': 'Bloco 7', '715': 'Bloco 7', '716': 'Bloco 7',
      '212': 'Bloco 2', '106': 'Bloco 1', '308': 'Bloco 3',
    };

    for (const [code, blockFilterKey] of Object.entries(expectedBlocks)) {
      const node = nodes.find((item) => item.code === code)!;
      expect(node).toMatchObject({ id: `env-${code}`, code, shortLabel: code, blockFilterKey, isAcademicBackendRoom: true });
      expect(Number.isFinite(node.targetX) && Number.isFinite(node.targetY)).toBe(true);
      expect({ x: node.targetX, y: node.targetY }).toEqual(toWorldCoords(...node.blockOrigin, ...node.localCenter));
      expect(node.routeWaypoints.length).toBeGreaterThanOrEqual(2);
      expect(node.routeWaypoints[0]).toEqual([1465, 1170]);
      for (const [wx, wy] of node.routeWaypoints) {
        expect(Number.isFinite(wx) && Number.isFinite(wy)).toBe(true);
      }
    }

    for (const filterKey of ['Bloco 7', 'Bloco 2', 'Bloco 1', 'Bloco 3']) {
      const peers = nodes.filter((item) => item.blockFilterKey === filterKey);
      for (let i = 0; i < peers.length; i += 1) {
        for (let j = i + 1; j < peers.length; j += 1) {
          const dist = Math.hypot(peers[i].localCenter[0] - peers[j].localCenter[0], peers[i].localCenter[1] - peers[j].localCenter[1]);
          expect(dist).toBeGreaterThanOrEqual(38);
        }
      }
    }
  });

  it('aloca sala em bloco inédito fora de CAMPUS_BLOCKS_CONFIG (Bloco 8 / Sala 801) com alinhamento SVG e rota válida', () => {
    const block8 = blockOf('8');
    const floor8 = floorOf('8', 0, 'Térreo (Central 08)');
    const nodes = buildSpatialNodes([
      makeEnvDto({ code: '801', name: 'Sala Inovação 801 | Central 08', block: block8, floor: floor8 }),
      makeEnvDto({ code: '802', name: 'Sala Inovação 802 | Central 08', block: block8, floor: floor8 }),
    ]);

    const node801 = nodes.find((item) => item.code === '801')!;
    const node802 = nodes.find((item) => item.code === '802')!;
    expect(CAMPUS_BLOCKS_CONFIG.some((b) => b.blockFilterKey === node801.blockFilterKey)).toBe(false);
    expect(node801).toMatchObject({
      code: '801', shortLabel: '801', blockFilterKey: 'Bloco 8',
      sector: 'Bloco 8 - Central 08 • Térreo (Central 08)',
    });
    expect({ x: node801.targetX, y: node801.targetY }).toEqual(toWorldCoords(...node801.blockOrigin, ...node801.localCenter));
    expect(node801.routeWaypoints.length).toBeGreaterThanOrEqual(2);
    expect(node801.routeWaypoints[0]).toEqual([1465, 1170]);
    expect(Math.hypot(node801.localCenter[0] - node802.localCenter[0], node801.localCenter[1] - node802.localCenter[1])).toBeGreaterThanOrEqual(38);
  });

  it('formata apresentação de sala dinâmica ocupada, impedida e com capacity: null (fallback 40 lugares)', () => {
    const occupied714 = makeEnvDto({
      code: '714', name: 'Sala Nova 714 | Central 07', capacity: null, status: 'OCCUPIED',
      statusLabel: 'Ocupado', visualColor: 'BLUE', hexColor: '#3b82f6', precedenceLevel: 5,
      currentOccupation: {
        scheduleId: 'sch-714', lessonId: 'lsn-714', subjectCode: 'ES-PI6', subjectName: '[PR] Projeto Integrador VI',
        professorId: 'prof-carlos', professorName: 'Carlos Alberto Mendes', classGroupId: 'cg-6a',
        classGroupName: '6º Termo A', courseName: 'Engenharia de Software', semester: 6, shift: 'NOTURNO',
        dayOfWeek: 3, startTime: '19:15', endTime: '20:55', originEnvironmentCode: '714',
        originEnvironmentName: 'Sala Nova 714 | Central 07', currentEnvironmentCode: '714',
        currentEnvironmentName: 'Sala Nova 714 | Central 07', isTransferred: false,
      },
    });
    const blocked715 = makeEnvDto({
      code: '715', name: 'Lab. Novo 715 | Central 07', capacity: 35, status: 'BLOCKED',
      statusLabel: 'Impedido', visualColor: 'YELLOW', hexColor: '#eab308', precedenceLevel: 3,
      activeImpediment: {
        id: 'imp-715', severity: 'BLOCKED', reason: 'Manutenção elétrica',
        startsAt: '2026-11-18T19:00:00-03:00', endsAt: null, createdByName: 'Coordenação Engenharia de Software',
      },
    });
    const free106 = makeEnvDto({
      code: '106', name: 'Sala Nova 106 | Central 01', capacity: null,
      block: blockOf('1'), floor: floorOf('1', 0, 'Térreo (Central 01)'),
    });

    const nodes = buildSpatialNodes([occupied714, blocked715, free106]);
    expect(nodes.find((item) => item.code === '714')).toMatchObject({
      status: 'OCCUPIED', hexColor: '#3b82f6', capacityLabel: '40 lugares',
      subjectName: '[PR] Projeto Integrador VI', professorName: 'Carlos Alberto Mendes',
      classGroupName: '6º Termo A', scheduleLabel: '19:15 - 20:55',
    });
    expect(nodes.find((item) => item.code === '715')).toMatchObject({
      status: 'BLOCKED', hexColor: '#eab308', capacityLabel: '35 lugares',
      subjectName: 'Impedido: Manutenção elétrica', professorName: 'Coordenação / Manutenção',
      classGroupName: 'Impedido', scheduleLabel: 'Temporariamente indisponível',
    });
    expect(nodes.find((item) => item.code === '106')).toMatchObject({
      status: 'FREE', capacityLabel: '40 lugares', subjectName: 'Ambiente Livre no Horário Atual',
    });
  });
});
