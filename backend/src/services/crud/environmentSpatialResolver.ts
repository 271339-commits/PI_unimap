import type { EnvironmentMapPositionDTO } from '../../types/occupancy.types';

export interface SafeLocalBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface SpatialBlockAnchor {
  blockCode: string;
  blockFilterKey: string;
  origin: [number, number, number];
  safeBounds: SafeLocalBounds;
  defaultWalkTime: string;
  defaultRouteWaypoints: Array<[number, number]>;
}

export interface ResolveEnvironmentMapPositionInput {
  code: string;
  blockCode: string;
  blockName?: string;
  floorName?: string;
  siblingPositions?: Array<{ code?: string; mapPosition: unknown }>;
}

const MIN_NODE_DISTANCE = 38;
const INTERIOR_GRID_STEP = 10;
const EXPANSION_RING_STEP = 44;
const EXPANSION_SCAN_STEP = 18;
const MAX_EXPANSION_RINGS = 20;
const UNMAPPED_SAFE_BOUNDS: SafeLocalBounds = { minX: 0, maxX: 160, minY: 0, maxY: 120 };

const CENTRAL_WAYPOINT_SPINE: Array<[number, number]> = [[1465, 1170], [1362, 1030], [1245, 875], [1150, 730]];
const SOUTH_RING_WAYPOINTS: Array<[number, number]> = [[1465, 1170], [1310, 1225], [1150, 1250], [970, 1215]];
const EAST_NORTH_RING_WAYPOINTS: Array<[number, number]> = [[1465, 1170], [1595, 985], [1655, 750], [1595, 515], [1440, 340]];

export const OFFICIAL_SPATIAL_BLOCK_ANCHORS: readonly SpatialBlockAnchor[] = [
  { blockCode: '1', blockFilterKey: 'Bloco 1', origin: [1435, 625, -32], safeBounds: { minX: -112, maxX: 112, minY: -20, maxY: 42 }, defaultWalkTime: '~2 min', defaultRouteWaypoints: [...CENTRAL_WAYPOINT_SPINE, [1315, 675]] },
  { blockCode: '2', blockFilterKey: 'Bloco 2', origin: [1240, 455, 12], safeBounds: { minX: -42, maxX: 42, minY: -82, maxY: 110 }, defaultWalkTime: '~3 min', defaultRouteWaypoints: [...CENTRAL_WAYPOINT_SPINE, [1205, 595]] },
  { blockCode: '3', blockFilterKey: 'Bloco 3', origin: [1005, 515, -35], safeBounds: { minX: -42, maxX: 42, minY: -78, maxY: 104 }, defaultWalkTime: '~3 min', defaultRouteWaypoints: [...CENTRAL_WAYPOINT_SPINE, [1070, 635]] },
  { blockCode: '4', blockFilterKey: 'Bloco 4', origin: [860, 725, 11], safeBounds: { minX: -102, maxX: 102, minY: -18, maxY: 38 }, defaultWalkTime: '~3 min', defaultRouteWaypoints: [...CENTRAL_WAYPOINT_SPINE, [1005, 740]] },
  { blockCode: '5', blockFilterKey: 'Bloco 5', origin: [895, 985, -33], safeBounds: { minX: -102, maxX: 102, minY: -18, maxY: 38 }, defaultWalkTime: '~3 min', defaultRouteWaypoints: [...CENTRAL_WAYPOINT_SPINE, [1005, 915]] },
  { blockCode: '6', blockFilterKey: 'Bloco 6', origin: [465, 1245, -35], safeBounds: { minX: -112, maxX: 112, minY: -18, maxY: 38 }, defaultWalkTime: '~6 min (via Av. Bloco 6)', defaultRouteWaypoints: [...SOUTH_RING_WAYPOINTS, [805, 1085], [580, 1240]] },
  { blockCode: '7', blockFilterKey: 'Bloco 7', origin: [1275, 125, 10], safeBounds: { minX: -165, maxX: 165, minY: -22, maxY: 56 }, defaultWalkTime: '~5 min (via Anel Leste/Norte)', defaultRouteWaypoints: [...EAST_NORTH_RING_WAYPOINTS, [1265, 250]] },
  { blockCode: 'CONVIVENCIA', blockFilterKey: 'Convivência', origin: [650, 995, -20], safeBounds: { minX: -34, maxX: 34, minY: -4, maxY: 22 }, defaultWalkTime: '~4 min (via Anel Sul)', defaultRouteWaypoints: [...SOUTH_RING_WAYPOINTS, [810, 1095], [690, 1015]] },
  { blockCode: 'LASP', blockFilterKey: 'LASP', origin: [830, 265, 0], safeBounds: { minX: -50, maxX: 50, minY: -4, maxY: 22 }, defaultWalkTime: '~5 min (via Anel Viário)', defaultRouteWaypoints: [...EAST_NORTH_RING_WAYPOINTS, [1220, 250], [1000, 270], [860, 315]] },
];

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Busca a âncora oficial SVG pelo código normalizado do bloco (`1`–`7`, `CONVIVENCIA`, `LASP`).
 */
export function findSpatialBlockAnchor(blockCode: string): SpatialBlockAnchor | undefined {
  const key = blockCode.trim().toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return OFFICIAL_SPATIAL_BLOCK_ANCHORS.find((anchor) => anchor.blockCode === key);
}

/**
 * Valida se um valor desconhecido segue o contrato completo de posicionamento SVG (`EnvironmentMapPositionDTO`).
 */
export function isValidSvgMapPosition(value: unknown): value is EnvironmentMapPositionDTO {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const c = value as Record<string, unknown>;
  if (![c.originX, c.originY, c.rotationDeg, c.localX, c.localY].every(isFiniteNumber)) return false;
  if (c.routeWaypoints === undefined) return true;
  return (
    Array.isArray(c.routeWaypoints) &&
    c.routeWaypoints.every((pt) => Array.isArray(pt) && pt.length === 2 && isFiniteNumber(pt[0]) && isFiniteNumber(pt[1]))
  );
}

function resolveUnmappedBlockOrigin(blockCode: string): [number, number, number] {
  const trimmed = blockCode.trim();
  const numeric = /^\d+$/.test(trimmed) ? Number(trimmed) : null;
  let slot = numeric !== null && numeric >= 8 ? numeric - 8 : 10;
  if (numeric === null || numeric < 8) {
    let hash = 0;
    for (let i = 0; i < trimmed.length; i += 1) hash = (hash * 31 + trimmed.charCodeAt(i)) % 1000;
    slot = 10 + (hash % 20);
  }
  return [1780 + (slot % 3) * 260, 440 + Math.floor(slot / 3) * 220, 0];
}

function buildAxisCandidates(min: number, max: number, step: number): number[] {
  const values: number[] = [];
  for (let current = min; current <= max; current += step) values.push(current);
  if (values.length === 0 || values[values.length - 1] < max) values.push(max);
  return values;
}

function isPositionFree(x: number, y: number, occupied: ReadonlyArray<[number, number]>): boolean {
  const minDistSq = MIN_NODE_DISTANCE * MIN_NODE_DISTANCE;
  return occupied.every(([ox, oy]) => (x - ox) ** 2 + (y - oy) ** 2 >= minDistSq);
}

function findFirstFreeInGrid(
  xs: readonly number[],
  ys: readonly number[],
  occupied: ReadonlyArray<[number, number]>
): [number, number] | null {
  for (const y of ys) {
    for (const x of xs) {
      if (isPositionFree(x, y, occupied)) return [x, y];
    }
  }
  return null;
}

function findFreeLocalCenter(bounds: SafeLocalBounds, occupied: ReadonlyArray<[number, number]>): [number, number] {
  const interior = findFirstFreeInGrid(
    buildAxisCandidates(bounds.minX, bounds.maxX, INTERIOR_GRID_STEP),
    buildAxisCandidates(bounds.minY, bounds.maxY, INTERIOR_GRID_STEP),
    occupied
  );
  if (interior) return interior;

  for (let ring = 1; ring <= MAX_EXPANSION_RINGS; ring += 1) {
    const pad = ring * EXPANSION_RING_STEP;
    const extXs = buildAxisCandidates(bounds.minX - pad, bounds.maxX + pad, EXPANSION_SCAN_STEP);
    const extYs = buildAxisCandidates(bounds.minY - pad, bounds.maxY + pad, EXPANSION_SCAN_STEP);
    const prioritizedYs = [bounds.maxY + pad, ...extYs.filter((y) => y > bounds.minY - pad && y < bounds.maxY + pad), bounds.minY - pad];
    const match = findFirstFreeInGrid(extXs, prioritizedYs, occupied);
    if (match) return match;
  }
  return [bounds.minX, bounds.maxY + (MAX_EXPANSION_RINGS + 1) * EXPANSION_RING_STEP];
}

/**
 * Calcula coordenada SVG local livre de colisão (>= 38px) e waypoints de rota quando `mapPosition` for omitido no CRUD.
 */
export function resolveEnvironmentMapPosition(input: ResolveEnvironmentMapPositionInput): EnvironmentMapPositionDTO {
  const trimmedCode = input.code.trim();
  const trimmedBlockCode = input.blockCode.trim();
  const anchor = findSpatialBlockAnchor(trimmedBlockCode);

  const origin = anchor ? anchor.origin : resolveUnmappedBlockOrigin(trimmedBlockCode);
  const bounds = anchor ? anchor.safeBounds : UNMAPPED_SAFE_BOUNDS;
  const blockFilterKey = anchor
    ? anchor.blockFilterKey
    : (/^bloco\b/i.test(trimmedBlockCode) ? trimmedBlockCode : `Bloco ${trimmedBlockCode}`);
  const walkTime = anchor ? anchor.defaultWalkTime : '~6 min (área de expansão)';
  const routeWaypoints: Array<[number, number]> = anchor
    ? anchor.defaultRouteWaypoints.map(([x, y]) => [x, y])
    : [[1465, 1170], [1595, 985], [1655, 750], [1595, 515], [1680, origin[1]]];

  const occupied: Array<[number, number]> = [];
  for (const sibling of input.siblingPositions ?? []) {
    if (sibling.code !== trimmedCode && isValidSvgMapPosition(sibling.mapPosition)) {
      occupied.push([sibling.mapPosition.localX, sibling.mapPosition.localY]);
    }
  }

  const [localX, localY] = findFreeLocalCenter(bounds, occupied);
  const sector = input.blockName && input.floorName ? `${input.blockName} • ${input.floorName}` : undefined;

  return {
    originX: origin[0],
    originY: origin[1],
    rotationDeg: origin[2],
    localX,
    localY,
    routeWaypoints,
    shortLabel: trimmedCode,
    blockFilterKey,
    walkTime,
    ...(sector ? { sector } : {}),
  };
}
