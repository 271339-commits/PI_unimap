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
