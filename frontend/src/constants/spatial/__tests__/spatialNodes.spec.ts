import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { MapBlocksLayer } from '../../../components/map/MapBlocksLayer';
import type { EnvironmentMapPosition, EvaluatedEnvironmentDTO } from '../../../types/api';
import { buildSpatialNodes, hasSvgMapPosition, resolveLiveRoomPresentation } from '../buildSpatialNodes';
import { toWorldCoords } from '../spatialTypes';

function makeSvgPos(
  origin: [number, number, number], localX: number, localY: number,
  shortLabel: string, blockFilterKey: string, sector: string, walkTime = '~3 min',
  routeWaypoints: Array<[number, number]> = [[1465, 1170], [1245, 875], [1150, 730]]
): EnvironmentMapPosition {
  return { originX: origin[0], originY: origin[1], rotationDeg: origin[2], localX, localY, routeWaypoints, shortLabel, blockFilterKey, walkTime, sector };
}

function makeEnvDto(overrides: Partial<EvaluatedEnvironmentDTO> & { code: string; name: string }): EvaluatedEnvironmentDTO {
  return {
    id: `env-${overrides.code}`, type: 'CLASSROOM', capacity: 45, isActive: true,
    block: { id: 'blk-2', code: '2', name: 'Bloco 2 - Central 02' },
    floor: { id: 'flr-2-0', level: 0, name: 'Térreo (Central 02)' },
    mapPosition: null, status: 'FREE', precedenceLevel: 6,
    currentOccupation: null, activeChange: null, activeImpediment: null, nextScheduledOccupation: null,
    ...overrides,
  };
}

describe('Geometria Espacial 2D e Consumo Direto de mapPosition da API (CA-06)', () => {
  it('calcula toWorldCoords com rotação 0° e rotações trigonométricas reais dos Blocos 2 e 7', () => {
    expect(toWorldCoords(830, 265, 0, 0, 8)).toEqual({ x: 830, y: 273 });
    const rad2 = (12 * Math.PI) / 180;
    expect(toWorldCoords(1240, 455, 12, -28, -58)).toEqual({
      x: Math.round(1240 + (-28 * Math.cos(rad2) - -58 * Math.sin(rad2))),
      y: Math.round(455 + (-28 * Math.sin(rad2) + -58 * Math.cos(rad2))),
    });
    const rad7 = (10 * Math.PI) / 180;
    expect(toWorldCoords(1275, 125, 10, 0, 42)).toEqual({
      x: Math.round(1275 - 42 * Math.sin(rad7)),
      y: Math.round(125 + 42 * Math.cos(rad7)),
    });
  });

  it('resolveLiveRoomPresentation formata sala ocupada, impedida (com e sem transferência) e livre', () => {
    const occupied725 = makeEnvDto({
      code: '725', name: 'Sala de Aula 725 | Central 07', status: 'OCCUPIED', precedenceLevel: 5,
      currentOccupation: {
        scheduleId: 'sch-725', lessonId: 'lsn-725', subjectCode: 'ES-CCS', subjectName: '[PR] Computação Cognitiva e Semântica',
        professorId: 'prof-matheus', professorName: 'Matheus Farias Coutinho', classGroupId: 'cg-6b', classGroupName: '6º Termo B',
        courseName: 'Engenharia de Software', semester: 6, shift: 'NOTURNO', dayOfWeek: 1, startTime: '19:15', endTime: '20:55',
        originEnvironmentCode: '725', originEnvironmentName: 'Sala 725', currentEnvironmentCode: '725', currentEnvironmentName: 'Sala 725', isTransferred: false,
      },
    });
    expect(resolveLiveRoomPresentation(occupied725)).toEqual({
      subjectName: '[PR] Computação Cognitiva e Semântica', professorName: 'Matheus Farias Coutinho', classGroupName: '6º Termo B', scheduleLabel: '19:15 - 20:55',
    });

    const blockedWithTransfer208 = makeEnvDto({
      code: '208', name: 'Sala de Aula 208 | Central 02', status: 'BLOCKED', precedenceLevel: 3,
      activeImpediment: { id: 'imp-208', severity: 'BLOCKED', reason: 'Manutenção no projetor', startsAt: '2026-11-09T00:00:00.000Z', endsAt: null, createdByName: 'Coordenação ES' },
      activeChange: {
        id: 'chg-208', scheduleId: 'sch-208', type: 'ROOM_TRANSFER', direction: 'OUTGOING_TRANSFER', reason: 'Manutenção no projetor',
        originEnvironmentCode: '208', originEnvironmentName: 'Sala 208', destinationEnvironmentCode: '210', destinationEnvironmentName: 'Sala 210',
        subjectName: 'Verificação e Validação de Software', professorName: 'Rafael Abrantes Silveira', classGroupName: '6º Termo A',
        startTime: '19:15', endTime: '20:55', startsAt: '2026-11-09T00:00:00.000Z', endsAt: '2026-11-23T00:00:00.000Z',
      },
    });
    expect(resolveLiveRoomPresentation(blockedWithTransfer208)).toEqual({
      subjectName: 'Transferida p/ Sala 210: Verificação e Validação de Software', professorName: 'Rafael Abrantes Silveira',
      classGroupName: '6º Termo A', scheduleLabel: '19:15 - 20:55 (➔ Sala 210)',
    });

    const blockedOnly = makeEnvDto({
      code: '208', name: 'Sala 208', status: 'BLOCKED',
      activeImpediment: { id: 'imp-1', severity: 'BLOCKED', reason: 'Manutenção elétrica', startsAt: '2026-11-09T00:00:00.000Z', endsAt: null, createdByName: 'Coordenação' },
    });
    expect(resolveLiveRoomPresentation(blockedOnly).subjectName).toBe('Impedido: Manutenção elétrica');

    const freeWithNext102 = makeEnvDto({
      code: '102', name: 'Sala 102',
      nextScheduledOccupation: { scheduleId: 'sch-102', subjectName: 'Trabalho de Graduação', professorName: 'Fernanda Lacerda Campos', classGroupName: '8º Termo', startTime: '21:10', endTime: '22:50', isIncomingTransfer: false },
    });
    expect(resolveLiveRoomPresentation(freeWithNext102).subjectName).toBe('Livre agora • Próx: Trabalho de Graduação');
    expect(resolveLiveRoomPresentation(makeEnvDto({ code: '305', name: 'Sala 305' })).subjectName).toBe('Ambiente Livre no Horário Atual');
  });

  it('buildSpatialNodes consome exclusivamente DTOs da API (incluindo pontos físicos b1-sec, b6-odonto e lasp) sem nós simulados', () => {
    expect(buildSpatialNodes([])).toEqual([]);
    expect(hasSvgMapPosition({ block: 2, slot: 1 })).toBe(false);
    expect(hasSvgMapPosition(null)).toBe(false);

    const b1 = { id: 'blk-1', code: '1', name: 'Bloco 1 - Central 01' };
    const b6 = { id: 'blk-6', code: '6', name: 'Bloco 6 - Saúde & Odonto' };
    const bLasp = { id: 'blk-lasp', code: 'LASP', name: 'LASP - Laboratório de Solos' };
    const b7 = { id: 'blk-7', code: '7', name: 'Bloco 7 - Central 07' };
    const b7Origin: [number, number, number] = [1275, 125, 10];

    const apiDtos: EvaluatedEnvironmentDTO[] = [
      makeEnvDto({ code: '208', name: 'Sala 208', status: 'BLOCKED', precedenceLevel: 3, mapPosition: makeSvgPos([1240, 455, 12], -28, -58, '208', 'Bloco 2', 'Central 02 • Térreo', '~3 min') }),
      makeEnvDto({ code: 'b1-sec', name: 'Secretaria & Central do Aluno', type: 'OTHER', block: b1, floor: { id: 'flr-1', level: 0, name: 'Térreo' }, mapPosition: makeSvgPos([1435, 625, -32], 76, -12, 'SEC', 'Bloco 1', 'Ala Leste • Atendimento Geral', '~2 min') }),
      makeEnvDto({ code: 'b6-odonto', name: 'Clínica Odontológica & Saúde', type: 'LABORATORY', block: b6, floor: { id: 'flr-6', level: 0, name: 'Térreo' }, mapPosition: makeSvgPos([465, 1245, -35], -64, -8, '601', 'Bloco 6', 'Setor Sudoeste Externo • Saúde', '~6 min (via Av. Bloco 6)', [[1465, 1170], [970, 1215], [535, 1275]]) }),
      makeEnvDto({ code: 'lasp', name: 'LASP • Laboratório de Solos', type: 'LABORATORY', block: bLasp, floor: { id: 'flr-lasp', level: 0, name: 'Térreo' }, mapPosition: makeSvgPos([830, 265, 0], 0, 8, 'LASP', 'LASP', 'Anel Viário Noroeste', '~5 min (via Anel Viário)', [[1465, 1170], [1595, 985], [860, 315]]) }),
      makeEnvDto({ code: '705', name: 'Lab 705', block: b7, floor: { id: 'flr-7-0', level: 0, name: 'Térreo' }, mapPosition: makeSvgPos(b7Origin, -135, -18, '705', 'Bloco 7', 'Central 07 • Térreo') }),
      makeEnvDto({ code: '709', name: 'Lab 709', block: b7, floor: { id: 'flr-7-0', level: 0, name: 'Térreo' }, mapPosition: makeSvgPos(b7Origin, -45, -18, '709', 'Bloco 7', 'Central 07 • Térreo') }),
      makeEnvDto({ code: '711', name: 'Lab 711', block: b7, floor: { id: 'flr-7-1', level: 1, name: '1º Andar' }, mapPosition: makeSvgPos(b7Origin, 45, -18, '711', 'Bloco 7', 'Central 07 • 1º Andar') }),
      makeEnvDto({ code: '712', name: 'Lab 712', block: b7, floor: { id: 'flr-7-1', level: 1, name: '1º Andar' }, mapPosition: makeSvgPos(b7Origin, 135, -18, '712', 'Bloco 7', 'Central 07 • 1º Andar') }),
      makeEnvDto({ code: '713', name: 'Lab 713', block: b7, floor: { id: 'flr-7-1', level: 1, name: '1º Andar' }, mapPosition: makeSvgPos(b7Origin, -95, 42, '713', 'Bloco 7', 'Central 07 • 1º Andar') }),
      makeEnvDto({ code: '725', name: 'Sala 725', capacity: 50, block: b7, floor: { id: 'flr-7-2', level: 2, name: '2º Andar' }, mapPosition: makeSvgPos(b7Origin, 0, 42, '725', 'Bloco 7', 'Central 07 • 2º Andar') }),
      makeEnvDto({ code: '730', name: 'Lab 730', block: b7, floor: { id: 'flr-7-3', level: 3, name: '3º Andar' }, mapPosition: makeSvgPos(b7Origin, 95, 42, '730', 'Bloco 7', 'Central 07 • 3º Andar') }),
      makeEnvDto({ code: '714', name: 'Sala Nova 714', block: b7, floor: { id: 'flr-7-1', level: 1, name: '1º Andar' }, mapPosition: null }),
    ];

    const nodes = buildSpatialNodes(apiDtos);
    expect(nodes).toHaveLength(12);
    expect(nodes.every((n) => n.isAcademicBackendRoom && Boolean(n.evaluatedEnv))).toBe(true);

    expect(nodes.find((n) => n.code === 'b1-sec')).toMatchObject({ shortLabel: 'SEC', blockFilterKey: 'Bloco 1', sector: 'Ala Leste • Atendimento Geral' });
    expect(nodes.find((n) => n.code === 'b6-odonto')).toMatchObject({ shortLabel: '601', blockFilterKey: 'Bloco 6', walkTime: '~6 min (via Av. Bloco 6)' });
    expect(nodes.find((n) => n.code === 'lasp')).toMatchObject({ shortLabel: 'LASP', blockFilterKey: 'LASP', targetX: 830, targetY: 273 });

    const node714 = nodes.find((n) => n.code === '714')!;
    for (const peer of nodes.filter((n) => ['705', '709', '711', '712', '713', '725', '730'].includes(n.code))) {
      expect(Math.hypot(node714.localCenter[0] - peer.localCenter[0], node714.localCenter[1] - peer.localCenter[1])).toBeGreaterThanOrEqual(38);
    }

    const moved208 = makeEnvDto({
      code: '208', name: 'Sala 208',
      mapPosition: makeSvgPos([1500, 700, 0], 15, -25, '208M', 'Bloco 2', 'Anexo API', '~1 min', [[1465, 1170], [1500, 700]]),
    });
    const [movedNode] = buildSpatialNodes([moved208]);
    expect(movedNode).toMatchObject({ shortLabel: '208M', blockOrigin: [1500, 700, 0], localCenter: [15, -25], targetX: 1515, targetY: 675 });
    expect(movedNode.routeWaypoints).toEqual([[1465, 1170], [1500, 700]]);
  });

  it('MapBlocksLayer renderiza nós por blockFilterKey/blockOrigin e envia customizados ou inéditos para group-dynamic-blocks', () => {
    const b1Sec = makeEnvDto({ code: 'b1-sec', name: 'Secretaria', block: { id: 'blk-1', code: '1', name: 'Bloco 1' }, floor: { id: 'f1', level: 0, name: 'Térreo' }, mapPosition: makeSvgPos([1435, 625, -32], 76, -12, 'SEC', 'Bloco 1', 'Ala Leste') });
    const lasp = makeEnvDto({ code: 'lasp', name: 'LASP', block: { id: 'blk-l', code: 'LASP', name: 'LASP' }, floor: { id: 'fl', level: 0, name: 'Térreo' }, mapPosition: makeSvgPos([830, 265, 0], 0, 8, 'LASP', 'LASP', 'Anel Noroeste') });
    const custom208 = makeEnvDto({ code: '208', name: 'Sala 208 Movida', mapPosition: makeSvgPos([1600, 620, 0], 10, 20, '208', 'Bloco 2', 'Origem Customizada') });
    const unseen801 = makeEnvDto({ code: '801', name: 'Sala 801', block: { id: 'blk-8', code: '8', name: 'Bloco 8' }, floor: { id: 'f8', level: 0, name: 'Térreo' }, mapPosition: null });

    const nodeByCode = new Map(buildSpatialNodes([b1Sec, lasp, custom208, unseen801]).map((n) => [n.code, n]));
    const svgHtml = renderToStaticMarkup(
      React.createElement(
        'svg',
        null,
        React.createElement(MapBlocksLayer, {
          nodeByCode,
          selectedRoomCode: null,
          hoveredCode: null,
          isNodeVisibleByFilter: () => true,
          onRoomClick: vi.fn(),
          onRoomMouseEnter: vi.fn(),
          onRoomMouseLeave: vi.fn(),
        })
      )
    );

    const [staticBlocksHtml, dynamicBlocksHtml = ''] = svgHtml.split('id="group-dynamic-blocks"');
    expect(staticBlocksHtml).toContain('id="room-b1-sec"');
    expect(staticBlocksHtml).toContain('id="room-lasp"');
    expect(staticBlocksHtml).not.toContain('id="room-208"');
    expect(staticBlocksHtml).not.toContain('id="room-801"');
    expect(dynamicBlocksHtml).toContain('id="room-208"');
    expect(dynamicBlocksHtml).toContain('id="room-801"');
    expect(dynamicBlocksHtml).toContain('translate(1600, 620) rotate(0)');
  });
});
