import { CAMPUS_BLOCK_ANCHORS } from './spatial/blockAnchors';

export {
  RAW_SPATIAL_DEFINITIONS,
  buildSpatialNodes,
  toWorldCoords,
} from './spatialDefinitions';
export type {
  RawSpatialRoomDef,
  SpatialLandmarkInfo,
} from './spatialDefinitions';

export interface CampusMap2DHandle {
  focusNode: (codeOrId: string) => void;
  recenterCampus: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  traceRouteToNode: (codeOrId: string) => void;
  clearRoute: () => void;
}

export interface FilterChipConfig {
  key: string;
  label: string;
  dotClass?: string;
}

export const FILTER_CHIPS: FilterChipConfig[] = [
  { key: 'all', label: 'Todos' },
  { key: 'OCCUPIED', label: 'Ocupadas', dotClass: 'bg-sky-400' },
  { key: 'FREE', label: 'Livres', dotClass: 'bg-emerald-400' },
  { key: 'BLOCKED', label: 'Impedidas', dotClass: 'bg-amber-400' },
  { key: 'Bloco 1', label: 'Bloco 1' },
  { key: 'Bloco 2', label: 'Bloco 2' },
  { key: 'Bloco 3', label: 'Bloco 3' },
  { key: 'Bloco 7', label: 'Bloco 7' },
  { key: 'Bloco 4', label: 'Bloco 4' },
  { key: 'Bloco 5', label: 'Bloco 5' },
  { key: 'Bloco 6', label: 'Bloco 6' },
];

export interface SimulationPresetConfig {
  time: string;
  label: string;
  hasPlayIcon: boolean;
}

export const SIMULATION_PRESETS: SimulationPresetConfig[] = [
  { time: '19:30', label: '1º Horário (19:30)', hasPlayIcon: true },
  { time: '21:00', label: 'Intervalo (21:00)', hasPlayIcon: false },
  { time: '21:30', label: '2º Horário (21:30)', hasPlayIcon: true },
  { time: '23:00', label: 'Pós-Aula (23:00)', hasPlayIcon: false },
];

export interface LegendItemConfig {
  dotClass: string;
  label: string;
}

export const MAP_LEGEND_ITEMS: LegendItemConfig[] = [
  { dotClass: 'bg-sky-400', label: 'Em Aula / Ocupado' },
  { dotClass: 'bg-emerald-400', label: 'Disponível / Livre' },
  { dotClass: 'bg-amber-400', label: 'Impedido / Transferido' },
  { dotClass: 'bg-red-500', label: 'Inutilizável' },
];

export const STATUS_RING_COLORS: Record<
  'FREE' | 'OCCUPIED' | 'BLOCKED' | 'UNUSABLE' | 'INACTIVE',
  string
> = {
  FREE: '#22c55e', // Verde (Livre)
  OCCUPIED: '#3b82f6', // Azul (Em Aula / Ocupado)
  BLOCKED: '#eab308', // Amarelo (Impedido)
  UNUSABLE: '#ef4444', // Vermelho (Inutilizável)
  INACTIVE: '#6b7280', // Cinza (Inativo)
};

export const MAP_CAMERA_CONFIG = {
  centerPoint: { x: 1140, y: 680 },
  mainEntrancePoint: { x: 1465, y: 1170 },
  minScale: 0.32,
  maxScale: 2.6,
  mobileBreakpoint: 768,
  defaultScale: { mobile: 0.46, desktop: 0.72 },
  focusScale: { mobile: 1.15, desktop: 1.38 },
  blockFilterScale: { mobile: 0.85, desktop: 1.08 },
  routeScale: { mobile: 0.5, desktop: 0.72 },
  zoomInFactor: 1.25,
  zoomOutFactor: 0.8,
  wheelZoomInFactor: 1.15,
  wheelZoomOutFactor: 0.85,
} as const;

export const CAMPUS_TREES: Array<{ cx: number; cy: number; r: number }> = [
  { cx: 1070, cy: 790, r: 16 },
  { cx: 1220, cy: 680, r: 14 },
  { cx: 1095, cy: 650, r: 18 },
  { cx: 1360, cy: 760, r: 20 },
  { cx: 1030, cy: 960, r: 22 },
  { cx: 1460, cy: 840, r: 18 },
  { cx: 720, cy: 620, r: 16 },
  { cx: 620, cy: 1120, r: 24 },
  { cx: 960, cy: 240, r: 20 },
  { cx: 1580, cy: 360, r: 22 },
];

export const RING_ROAD_ARROWS: Array<{ transform: string; symbol: string }> = [
  { transform: 'translate(1525, 415) rotate(-42)', symbol: '◀' },
  { transform: 'translate(1480, 445) rotate(-42)', symbol: '◀' },
  { transform: 'translate(1655, 790) rotate(-95)', symbol: '▶' },
  { transform: 'translate(1570, 960) rotate(115)', symbol: '▶' },
  { transform: 'translate(645, 750) rotate(90)', symbol: '▶' },
  { transform: 'translate(688, 720) rotate(-90)', symbol: '▶' },
  { transform: 'translate(915, 1145) rotate(-150)', symbol: '▶' },
  { transform: 'translate(880, 1185) rotate(30)', symbol: '▶' },
];

export const PEDESTRIAN_WALKWAYS: string[] = [
  'M 1245 875 L 1150 730',
  'M 1150 730 L 1315 675',
  'M 1150 730 L 1205 595',
  'M 1150 730 L 1070 635',
  'M 1150 730 L 1005 740',
  'M 1150 730 L 1005 915',
];

export const SECONDARY_ROADS: Array<{ d: string; strokeWidth?: string }> = [
  { d: 'M 805 1085 L 330 1420' },
  { d: 'M 650 820 L 420 980 L 270 1180 L 330 1350', strokeWidth: '14' },
  { d: 'M 420 980 L 520 880 L 580 760', strokeWidth: '12' },
  { d: 'M 670 800 L 820 815 L 855 940 L 735 1030', strokeWidth: '14' },
  { d: 'M 1435 885 L 1645 915', strokeWidth: '14' },
  { d: 'M 665 690 L 710 695', strokeWidth: '16' },
  { d: 'M 790 1095 L 825 1065', strokeWidth: '16' },
  { d: 'M 1110 1210 L 1105 1255', strokeWidth: '16' },
  { d: 'M 1310 1295 L 1420 1190', strokeWidth: '20' },
  { d: 'M 1355 1330 L 1465 1210', strokeWidth: '20' },
];

export interface SvgBlockRectConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  rx: number;
  fill: string;
  stroke: string;
  strokeWidth: number;
}

export interface SvgCorridorLineConfig {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface SvgBlockLabelConfig {
  x: number;
  y: number;
  fill: string;
  fontSize: string;
  letterSpacing?: string;
  text: string;
}

export interface CampusBlockSvgConfig {
  id: string;
  blockCode: string | null;
  blockFilterKey: string;
  transform: string;
  rect: SvgBlockRectConfig;
  corridorLine?: SvgCorridorLineConfig;
  label: SvgBlockLabelConfig;
  roomCodes: string[];
  annex?: {
    rect: SvgBlockRectConfig;
    roomCodes: string[];
  };
}

const BLOCK_ANCHOR_BY_ID = new Map(
  CAMPUS_BLOCK_ANCHORS.map((anchor) => [anchor.id, anchor])
);

function getBlockAnchorMeta(id: string): {
  blockCode: string | null;
  blockFilterKey: string;
} {
  const anchor = BLOCK_ANCHOR_BY_ID.get(id);
  if (!anchor) {
    throw new Error(`Âncora não encontrada para o bloco ${id}`);
  }
  return {
    blockCode: anchor.blockCode,
    blockFilterKey: anchor.blockFilterKey,
  };
}

export const CAMPUS_BLOCKS_CONFIG: CampusBlockSvgConfig[] = [
  {
    id: 'group-bloco-1',
    ...getBlockAnchorMeta('group-bloco-1'),
    transform: 'translate(1435, 625) rotate(-32)',
    rect: {
      x: -138,
      y: -64,
      width: 276,
      height: 128,
      rx: 38,
      fill: 'url(#grad-block-main)',
      stroke: '#2dd4bf',
      strokeWidth: 2.5,
    },
    corridorLine: { x1: -100, y1: 5, x2: 100, y2: 5 },
    label: {
      x: 0,
      y: -40,
      fill: '#facc15',
      fontSize: '11',
      letterSpacing: '1',
      text: 'BLOCO 1 • CENTRAL 01',
    },
    roomCodes: ['102', '104', 'b1-sec'],
  },
  {
    id: 'group-bloco-2',
    ...getBlockAnchorMeta('group-bloco-2'),
    transform: 'translate(1240, 455) rotate(12)',
    rect: {
      x: -68,
      y: -138,
      width: 136,
      height: 276,
      rx: 40,
      fill: 'url(#grad-block-tech)',
      stroke: '#38bdf8',
      strokeWidth: 2.5,
    },
    corridorLine: { x1: 0, y1: -90, x2: 0, y2: 105 },
    label: {
      x: 0,
      y: -110,
      fill: '#facc15',
      fontSize: '11',
      letterSpacing: '0.8',
      text: 'BLOCO 2',
    },
    roomCodes: ['208', '210'],
  },
  {
    id: 'group-bloco-3',
    ...getBlockAnchorMeta('group-bloco-3'),
    transform: 'translate(1005, 515) rotate(-35)',
    annex: {
      rect: {
        x: -75,
        y: -205,
        width: 150,
        height: 62,
        rx: 24,
        fill: 'url(#grad-block-annex)',
        stroke: '#f59e0b',
        strokeWidth: 2,
      },
      roomCodes: ['b3-anfiteatro'],
    },
    rect: {
      x: -68,
      y: -132,
      width: 136,
      height: 264,
      rx: 40,
      fill: 'url(#grad-block-main)',
      stroke: '#64748b',
      strokeWidth: 2.5,
    },
    corridorLine: { x1: 0, y1: -85, x2: 0, y2: 95 },
    label: {
      x: 0,
      y: -104,
      fill: '#facc15',
      fontSize: '11',
      letterSpacing: '0.8',
      text: 'BLOCO 3',
    },
    roomCodes: ['305', 'b3-apoio'],
  },
  {
    id: 'group-bloco-4',
    ...getBlockAnchorMeta('group-bloco-4'),
    transform: 'translate(860, 725) rotate(11)',
    rect: {
      x: -128,
      y: -60,
      width: 256,
      height: 120,
      rx: 36,
      fill: 'url(#grad-block-main)',
      stroke: '#818cf8',
      strokeWidth: 2.5,
    },
    label: {
      x: 0,
      y: -36,
      fill: '#facc15',
      fontSize: '11',
      letterSpacing: '0.8',
      text: 'BLOCO 4 • BIBLIOTECA',
    },
    roomCodes: ['b4-biblio', 'b4-402'],
  },
  {
    id: 'group-bloco-5',
    ...getBlockAnchorMeta('group-bloco-5'),
    transform: 'translate(895, 985) rotate(-33)',
    rect: {
      x: -128,
      y: -60,
      width: 256,
      height: 120,
      rx: 36,
      fill: 'url(#grad-block-main)',
      stroke: '#a78bfa',
      strokeWidth: 2.5,
    },
    label: {
      x: 0,
      y: -36,
      fill: '#facc15',
      fontSize: '11',
      letterSpacing: '0.8',
      text: 'BLOCO 5 • ENGENHARIAS',
    },
    roomCodes: ['b5-lab', 'b5-502'],
  },
  {
    id: 'group-giovanelli',
    ...getBlockAnchorMeta('group-giovanelli'),
    transform: 'translate(650, 995) rotate(-20)',
    rect: {
      x: -58,
      y: -42,
      width: 116,
      height: 84,
      rx: 28,
      fill: '#2b1912',
      stroke: '#f97316',
      strokeWidth: 2.2,
    },
    label: {
      x: 0,
      y: -22,
      fill: '#fdba74',
      fontSize: '9.5',
      text: 'GIOVANELLI',
    },
    roomCodes: ['giovanelli'],
  },
  {
    id: 'group-bloco-6',
    ...getBlockAnchorMeta('group-bloco-6'),
    transform: 'translate(465, 1245) rotate(-35)',
    rect: {
      x: -138,
      y: -60,
      width: 276,
      height: 120,
      rx: 36,
      fill: 'url(#grad-block-main)',
      stroke: '#38bdf8',
      strokeWidth: 2.5,
    },
    label: {
      x: 0,
      y: -36,
      fill: '#facc15',
      fontSize: '11',
      letterSpacing: '0.8',
      text: 'BLOCO 6 • SAÚDE & ODONTO',
    },
    roomCodes: ['b6-odonto', 'b6-602'],
  },
  {
    id: 'group-lasp',
    ...getBlockAnchorMeta('group-lasp'),
    transform: 'translate(830, 265)',
    rect: {
      x: -75,
      y: -42,
      width: 150,
      height: 84,
      rx: 28,
      fill: '#132426',
      stroke: '#14b8a6',
      strokeWidth: 2.2,
    },
    label: {
      x: 0,
      y: -22,
      fill: '#5eead4',
      fontSize: '9.5',
      text: 'LASP • SOLOS',
    },
    roomCodes: ['lasp'],
  },
  {
    id: 'group-bloco-7',
    ...getBlockAnchorMeta('group-bloco-7'),
    transform: 'translate(1275, 125) rotate(10)',
    rect: {
      x: -195,
      y: -78,
      width: 390,
      height: 168,
      rx: 44,
      fill: 'url(#grad-block-main)',
      stroke: '#22c55e',
      strokeWidth: 2.5,
    },
    corridorLine: { x1: -155, y1: 12, x2: 155, y2: 12 },
    label: {
      x: 0,
      y: -52,
      fill: '#facc15',
      fontSize: '11.5',
      letterSpacing: '0.9',
      text: 'BLOCO 7 (CENTRAL 07) • ENG. DE SOFTWARE',
    },
    roomCodes: ['705', '709', '711', '712', '713', '725', '730'],
  },
];

export const BLOCO_4_ANNEXES = [
  { x: 855, y: 815, width: 58, height: 28, rx: 6, transform: 'rotate(-8 884 829)' },
  { x: 862, y: 855, width: 58, height: 28, rx: 6, transform: 'rotate(-8 891 869)' },
  { x: 932, y: 822, width: 45, height: 32, rx: 6, transform: 'rotate(-8 954 838)' },
];

export const NORTHWEST_ANNEXES = [
  { x: 690, y: 120, width: 65, height: 42, rx: 6, transform: 'rotate(32 722 141)' },
  { x: 670, y: 152, width: 65, height: 42, rx: 6, transform: 'rotate(32 702 173)' },
  { x: 440, y: 455, width: 52, height: 110, rx: 6, transform: 'rotate(-18 466 510)' },
  { x: 505, y: 425, width: 44, height: 75, rx: 6, transform: 'rotate(-18 527 462)' },
];
