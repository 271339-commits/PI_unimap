export interface SafeLocalBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface CampusBlockAnchor {
  id: string;
  blockCode: string | null;
  blockFilterKey: string;
  origin: [number, number, number];
  safeBounds: SafeLocalBounds;
  defaultWalkTime: string;
  defaultRouteWaypoints: Array<[number, number]>;
}

/**
 * Âncoras geométricas dos blocos oficiais do campus para posicionamento SVG sem ciclos.
 * Não deve importar `mapConfig.ts` ou `buildSpatialNodes.ts`.
 */
export const CAMPUS_BLOCK_ANCHORS: CampusBlockAnchor[] = [
  {
    id: 'group-bloco-1',
    blockCode: '1',
    blockFilterKey: 'Bloco 1',
    origin: [1435, 625, -32],
    safeBounds: { minX: -112, maxX: 112, minY: -20, maxY: 42 },
    defaultWalkTime: '~2 min',
    defaultRouteWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1315, 675],
    ],
  },
  {
    id: 'group-bloco-2',
    blockCode: '2',
    blockFilterKey: 'Bloco 2',
    origin: [1240, 455, 12],
    safeBounds: { minX: -42, maxX: 42, minY: -82, maxY: 110 },
    defaultWalkTime: '~3 min',
    defaultRouteWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1205, 595],
    ],
  },
  {
    id: 'group-bloco-3',
    blockCode: '3',
    blockFilterKey: 'Bloco 3',
    origin: [1005, 515, -35],
    safeBounds: { minX: -42, maxX: 42, minY: -78, maxY: 104 },
    defaultWalkTime: '~3 min',
    defaultRouteWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1070, 635],
    ],
  },
  {
    id: 'group-bloco-4',
    blockCode: '4',
    blockFilterKey: 'Bloco 4',
    origin: [860, 725, 11],
    safeBounds: { minX: -102, maxX: 102, minY: -18, maxY: 38 },
    defaultWalkTime: '~3 min',
    defaultRouteWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1005, 740],
    ],
  },
  {
    id: 'group-bloco-5',
    blockCode: '5',
    blockFilterKey: 'Bloco 5',
    origin: [895, 985, -33],
    safeBounds: { minX: -102, maxX: 102, minY: -18, maxY: 38 },
    defaultWalkTime: '~3 min',
    defaultRouteWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1005, 915],
    ],
  },
  {
    id: 'group-giovanelli',
    blockCode: null,
    blockFilterKey: 'Convivência',
    origin: [650, 995, -20],
    safeBounds: { minX: -34, maxX: 34, minY: -4, maxY: 22 },
    defaultWalkTime: '~4 min (via Anel Sul)',
    defaultRouteWaypoints: [
      [1465, 1170],
      [1310, 1225],
      [1150, 1250],
      [970, 1215],
      [810, 1095],
      [690, 1015],
    ],
  },
  {
    id: 'group-bloco-6',
    blockCode: '6',
    blockFilterKey: 'Bloco 6',
    origin: [465, 1245, -35],
    safeBounds: { minX: -112, maxX: 112, minY: -18, maxY: 38 },
    defaultWalkTime: '~6 min (via Av. Bloco 6)',
    defaultRouteWaypoints: [
      [1465, 1170],
      [1310, 1225],
      [1150, 1250],
      [970, 1215],
      [805, 1085],
      [580, 1240],
    ],
  },
  {
    id: 'group-lasp',
    blockCode: null,
    blockFilterKey: 'LASP',
    origin: [830, 265, 0],
    safeBounds: { minX: -50, maxX: 50, minY: -4, maxY: 22 },
    defaultWalkTime: '~5 min (via Anel Viário)',
    defaultRouteWaypoints: [
      [1465, 1170],
      [1595, 985],
      [1655, 750],
      [1595, 515],
      [1440, 340],
      [1220, 250],
      [1000, 270],
      [860, 315],
    ],
  },
  {
    id: 'group-bloco-7',
    blockCode: '7',
    blockFilterKey: 'Bloco 7',
    origin: [1275, 125, 10],
    safeBounds: { minX: -165, maxX: 165, minY: -22, maxY: 56 },
    defaultWalkTime: '~5 min (via Anel Leste/Norte)',
    defaultRouteWaypoints: [
      [1465, 1170],
      [1595, 985],
      [1655, 750],
      [1595, 515],
      [1440, 340],
      [1265, 250],
    ],
  },
];

export function findBlockAnchorByCode(
  blockCode: string
): CampusBlockAnchor | undefined {
  const normalized = blockCode.trim();
  return CAMPUS_BLOCK_ANCHORS.find(
    (anchor) => anchor.blockCode !== null && anchor.blockCode === normalized
  );
}
