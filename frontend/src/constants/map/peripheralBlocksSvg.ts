import { CENTRAL_BLOCKS_SVG } from './centralBlocksSvg';
import {
  CampusBlockSvgConfig,
  getBlockAnchorMeta,
} from './mapBlockSvgTypes';

export const PERIPHERAL_BLOCKS_SVG: CampusBlockSvgConfig[] = [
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

export const CAMPUS_BLOCKS_CONFIG: CampusBlockSvgConfig[] = [
  ...CENTRAL_BLOCKS_SVG,
  ...PERIPHERAL_BLOCKS_SVG,
];
