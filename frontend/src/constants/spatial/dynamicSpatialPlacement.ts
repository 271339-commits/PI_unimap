import { EvaluatedEnvironmentDTO } from '../../types/api';
import { getEnvironmentStatusPresentation } from '../../utils/occupancyPresentation';
import { findBlockAnchorByCode, SafeLocalBounds } from './blockAnchors';
import { SpatialLandmarkInfo, toWorldCoords } from './spatialTypes';

export interface DynamicRoomPresentation {
  subjectName: string;
  professorName: string;
  classGroupName: string;
  scheduleLabel: string;
}

const MIN_NODE_DISTANCE = 38;
const INTERIOR_GRID_STEP = 10;
const EXPANSION_RING_STEP = 44;
const EXPANSION_SCAN_STEP = 18;
const MAX_EXPANSION_RINGS = 20;

const UNMAPPED_BLOCK_SAFE_BOUNDS: SafeLocalBounds = {
  minX: 0,
  maxX: 160,
  minY: 0,
  maxY: 120,
};

function buildAxisCandidates(min: number, max: number, step: number): number[] {
  const values: number[] = [];
  for (let current = min; current <= max; current += step) {
    values.push(current);
  }
  if (values.length === 0 || values[values.length - 1] < max) {
    values.push(max);
  }
  return values;
}

function isPositionFree(
  x: number,
  y: number,
  occupied: ReadonlyArray<[number, number]>
): boolean {
  const minDistSq = MIN_NODE_DISTANCE * MIN_NODE_DISTANCE;
  for (const [ox, oy] of occupied) {
    const dx = x - ox;
    const dy = y - oy;
    if (dx * dx + dy * dy < minDistSq) return false;
  }
  return true;
}

function findFreeLocalCenter(
  bounds: SafeLocalBounds,
  occupied: ReadonlyArray<[number, number]>
): [number, number] {
  const xCandidates = buildAxisCandidates(bounds.minX, bounds.maxX, INTERIOR_GRID_STEP);
  const yCandidates = buildAxisCandidates(bounds.minY, bounds.maxY, INTERIOR_GRID_STEP);

  for (const y of yCandidates) {
    for (const x of xCandidates) {
      if (isPositionFree(x, y, occupied)) return [x, y];
    }
  }

  for (let ring = 1; ring <= MAX_EXPANSION_RINGS; ring += 1) {
    const pad = ring * EXPANSION_RING_STEP;
    const extXs = buildAxisCandidates(bounds.minX - pad, bounds.maxX + pad, EXPANSION_SCAN_STEP);
    const extYs = buildAxisCandidates(bounds.minY - pad, bounds.maxY + pad, EXPANSION_SCAN_STEP);
    // Prioriza expansão abaixo e nas laterais antes de subir sobre o rótulo do bloco
    const prioritizedYs = [
      bounds.maxY + pad,
      ...extYs.filter((y) => y > bounds.minY - pad && y < bounds.maxY + pad),
      bounds.minY - pad,
    ];
    for (const y of prioritizedYs) {
      for (const x of extXs) {
        if (isPositionFree(x, y, occupied)) return [x, y];
      }
    }
  }

  return [bounds.minX, bounds.maxY + (MAX_EXPANSION_RINGS + 1) * EXPANSION_RING_STEP];
}

function resolveUnmappedBlockOrigin(blockCode: string): [number, number, number] {
  const numeric = /^\d+$/.test(blockCode) ? Number(blockCode) : null;
  let slot: number;
  if (numeric !== null && numeric >= 8) {
    slot = numeric - 8;
  } else {
    let hash = 0;
    for (let i = 0; i < blockCode.length; i += 1) {
      hash = (hash * 31 + blockCode.charCodeAt(i)) % 1000;
    }
    slot = 10 + (hash % 20);
  }
  const col = slot % 3;
  const row = Math.floor(slot / 3);
  return [1780 + col * 260, 440 + row * 220, 0];
}

function ensureOccupiedList(
  occupiedByBlock: Map<string, Array<[number, number]>>,
  blockFilterKey: string
): Array<[number, number]> {
  let list = occupiedByBlock.get(blockFilterKey);
  if (!list) {
    list = [];
    occupiedByBlock.set(blockFilterKey, list);
  }
  return list;
}

/**
 * Gera um SpatialLandmarkInfo determinístico e sem colisão para uma sala cadastrada via CRUD.
 * Mantém o grafo acíclico ao receber `presentation` calculado pelo chamador.
 */
export function buildDynamicSpatialLandmark(
  env: EvaluatedEnvironmentDTO,
  presentation: DynamicRoomPresentation,
  occupiedByBlock: Map<string, Array<[number, number]>> = new Map()
): SpatialLandmarkInfo {
  const normalizedBlockCode = env.block.code.trim();
  const anchor = findBlockAnchorByCode(normalizedBlockCode);

  const blockFilterKey = anchor
    ? anchor.blockFilterKey
    : `Bloco ${normalizedBlockCode}`;
  const blockOrigin: [number, number, number] = anchor
    ? [anchor.origin[0], anchor.origin[1], anchor.origin[2]]
    : resolveUnmappedBlockOrigin(normalizedBlockCode);

  const bounds = anchor ? anchor.safeBounds : UNMAPPED_BLOCK_SAFE_BOUNDS;
  const occupied = ensureOccupiedList(occupiedByBlock, blockFilterKey);
  const localCenter = findFreeLocalCenter(bounds, occupied);
  occupied.push(localCenter);

  const world = toWorldCoords(...blockOrigin, ...localCenter);

  const routeWaypoints: Array<[number, number]> = anchor
    ? anchor.defaultRouteWaypoints.map(([x, y]) => [x, y])
    : [
        [1465, 1170],
        [1595, 985],
        [1655, 750],
        [1595, 515],
        [1680, blockOrigin[1]],
      ];

  const statusStyle = getEnvironmentStatusPresentation(env.status);

  return {
    id: env.id,
    code: env.code,
    shortLabel: env.code,
    name: env.name,
    blockName: env.block.name,
    blockFilterKey,
    sector: `${env.block.name} • ${env.floor.name}`,
    floorName: env.floor.name,
    isAcademicBackendRoom: true,
    status: env.status,
    statusLabel: statusStyle.statusLabel,
    hexColor: statusStyle.hexColor,
    subjectName: presentation.subjectName,
    professorName: presentation.professorName,
    classGroupName: presentation.classGroupName,
    scheduleLabel: presentation.scheduleLabel,
    capacityLabel: `${env.capacity ?? 40} lugares`,
    walkTime: anchor ? anchor.defaultWalkTime : '~6 min (área de expansão)',
    routeWaypoints,
    blockOrigin,
    localCenter,
    targetX: world.x,
    targetY: world.y,
    evaluatedEnv: env,
  };
}
