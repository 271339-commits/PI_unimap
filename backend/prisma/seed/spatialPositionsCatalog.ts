import type { SeedEnvironmentMapPosition } from './types';

type Waypoint = readonly [number, number];

interface SectorSpatialTemplate {
  origin: readonly [number, number, number];
  blockFilterKey: string;
  defaultWalkTime: string;
  waypoints: readonly Waypoint[];
}

const CENTRAL_SPINE: readonly Waypoint[] = [[1465, 1170], [1362, 1030], [1245, 875], [1150, 730]];
const SOUTH_RING: readonly Waypoint[] = [[1465, 1170], [1310, 1225], [1150, 1250], [970, 1215]];
const EAST_NORTH_RING: readonly Waypoint[] = [[1465, 1170], [1595, 985], [1655, 750], [1595, 515], [1440, 340]];

/** Origens SVG e trajetos compartilhados por setor do campus UNIFIO. */
export const SECTOR_SPATIAL_TEMPLATES = {
  bloco1: { origin: [1435, 625, -32], blockFilterKey: 'Bloco 1', defaultWalkTime: '~2 min', waypoints: [...CENTRAL_SPINE, [1315, 675]] },
  bloco2: { origin: [1240, 455, 12], blockFilterKey: 'Bloco 2', defaultWalkTime: '~3 min', waypoints: [...CENTRAL_SPINE, [1205, 595]] },
  bloco3: { origin: [1005, 515, -35], blockFilterKey: 'Bloco 3', defaultWalkTime: '~3 min', waypoints: [...CENTRAL_SPINE, [1070, 635]] },
  bloco4: { origin: [860, 725, 11], blockFilterKey: 'Bloco 4', defaultWalkTime: '~3 min', waypoints: [...CENTRAL_SPINE, [1005, 740]] },
  bloco5: { origin: [895, 985, -33], blockFilterKey: 'Bloco 5', defaultWalkTime: '~3 min', waypoints: [...CENTRAL_SPINE, [1005, 915]] },
  convivencia: { origin: [650, 995, -20], blockFilterKey: 'Convivência', defaultWalkTime: '~4 min (via Anel Sul)', waypoints: [...SOUTH_RING, [810, 1095], [690, 1015]] },
  bloco6: { origin: [465, 1245, -35], blockFilterKey: 'Bloco 6', defaultWalkTime: '~6 min (via Av. Bloco 6)', waypoints: [...SOUTH_RING, [805, 1085]] },
  lasp: { origin: [830, 265, 0], blockFilterKey: 'LASP', defaultWalkTime: '~5 min (via Anel Viário)', waypoints: [...EAST_NORTH_RING, [1220, 250], [1000, 270], [860, 315]] },
  bloco7: { origin: [1275, 125, 10], blockFilterKey: 'Bloco 7', defaultWalkTime: '~5 min (via Anel Leste/Norte)', waypoints: [...EAST_NORTH_RING, [1265, 250]] },
} as const satisfies Record<string, SectorSpatialTemplate>;

function buildSpatialPos(
  template: SectorSpatialTemplate,
  localX: number,
  localY: number,
  shortLabel: string,
  sector: string,
  options?: { walkTime?: string; terminalWaypoint?: Waypoint }
): SeedEnvironmentMapPosition {
  const routeWaypoints: Array<[number, number]> = template.waypoints.map(([x, y]) => [x, y]);
  if (options?.terminalWaypoint) {
    routeWaypoints.push([options.terminalWaypoint[0], options.terminalWaypoint[1]]);
  }

  return {
    originX: template.origin[0],
    originY: template.origin[1],
    rotationDeg: template.origin[2],
    localX,
    localY,
    routeWaypoints,
    shortLabel,
    blockFilterKey: template.blockFilterKey,
    walkTime: options?.walkTime ?? template.defaultWalkTime,
    sector,
  };
}

const T = SECTOR_SPATIAL_TEMPLATES;

/** Coordenadas SVG exatas das 12 salas acadêmicas e dos 11 pontos físicos oficiais do campus. */
export const SPATIAL_POSITION_BY_CODE: Record<string, SeedEnvironmentMapPosition> = {
  // Bloco 1 (Central 01)
  '102': buildSpatialPos(T.bloco1, -76, -12, '102', 'Central 01 • Térreo'),
  '104': buildSpatialPos(T.bloco1, 0, 22, '104', 'Central 01 • Térreo'),
  'b1-sec': buildSpatialPos(T.bloco1, 76, -12, 'SEC', 'Ala Leste • Atendimento Geral'),

  // Bloco 2 (Central 02)
  '208': buildSpatialPos(T.bloco2, -28, -58, '208', 'Central 02 • Térreo'),
  '210': buildSpatialPos(T.bloco2, 28, 36, '210', 'Central 02 • Térreo'),

  // Bloco 3 (Central 03)
  'b3-anfiteatro': buildSpatialPos(T.bloco3, 0, -172, 'ANF', 'Anexo Superior Noroeste', { walkTime: '~4 min' }),
  '305': buildSpatialPos(T.bloco3, -26, -48, '305', 'Central 03 • Térreo'),
  'b3-apoio': buildSpatialPos(T.bloco3, 26, 44, '302', 'Setor Noroeste'),

  // Bloco 4 (Biblioteca e Graduação)
  'b4-biblio': buildSpatialPos(T.bloco4, -56, -8, 'BIB', 'Setor Oeste • Acervo & Estudo', { walkTime: '~4 min' }),
  'b4-402': buildSpatialPos(T.bloco4, 56, 16, '402', 'Setor Oeste • Graduação'),

  // Bloco 5 (Engenharias e Exatas)
  'b5-lab': buildSpatialPos(T.bloco5, -56, -8, '501', 'Setor Sudoeste • Engenharias'),
  'b5-502': buildSpatialPos(T.bloco5, 56, 16, '502', 'Setor Sudoeste • Exatas'),

  // Convivência (Giovanelli)
  giovanelli: buildSpatialPos(T.convivencia, 0, 8, 'CANT', 'Anel Viário Sudoeste (Ao lado do Bloco 5)'),

  // Bloco 6 (Saúde & Odonto)
  'b6-odonto': buildSpatialPos(T.bloco6, -64, -8, '601', 'Setor Sudoeste Externo • Saúde', { terminalWaypoint: [535, 1275] }),
  'b6-602': buildSpatialPos(T.bloco6, 64, 16, '602', 'Setor Sudoeste Externo • Saúde', { terminalWaypoint: [580, 1240] }),

  // LASP (Laboratório de Solos)
  lasp: buildSpatialPos(T.lasp, 0, 8, 'LASP', 'Anel Viário Noroeste'),

  // Bloco 7 (Central 07 — Engenharia de Software)
  '705': buildSpatialPos(T.bloco7, -135, -18, '705', 'Central 07 • Térreo', { terminalWaypoint: [1140, 160] }),
  '709': buildSpatialPos(T.bloco7, -45, -18, '709', 'Central 07 • Térreo', { terminalWaypoint: [1215, 165] }),
  '711': buildSpatialPos(T.bloco7, 45, -18, '711', 'Central 07 • 1º Andar', { terminalWaypoint: [1330, 175] }),
  '712': buildSpatialPos(T.bloco7, 135, -18, '712', 'Central 07 • 1º Andar', { terminalWaypoint: [1440, 185] }),
  '713': buildSpatialPos(T.bloco7, -95, 42, '713', 'Central 07 • 1º Andar', { terminalWaypoint: [1150, 210] }),
  '725': buildSpatialPos(T.bloco7, 0, 42, '725', 'Central 07 • 2º Andar', { terminalWaypoint: [1275, 215] }),
  '730': buildSpatialPos(T.bloco7, 95, 42, '730', 'Central 07 • 3º Andar', { terminalWaypoint: [1410, 220] }),
};
