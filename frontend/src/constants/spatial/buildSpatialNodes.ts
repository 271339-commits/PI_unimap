import { EvaluatedEnvironmentDTO } from '../../types/api';
import {
  getEnvironmentStatusPresentation,
  resolveFallbackRoomPresentation,
  resolveLiveRoomPresentation,
} from '../../utils/occupancyPresentation';
import { buildDynamicSpatialLandmark } from './dynamicSpatialPlacement';
import { RAW_SPATIAL_DEFINITIONS } from './rawSpatialCatalog';
import {
  RawSpatialRoomDef,
  SpatialLandmarkInfo,
  toWorldCoords,
} from './spatialTypes';

export { resolveLiveRoomPresentation };

function buildLiveSpatialLandmark(
  def: RawSpatialRoomDef,
  liveEnv: EvaluatedEnvironmentDTO,
  world: { x: number; y: number }
): SpatialLandmarkInfo {
  const statusStyle = getEnvironmentStatusPresentation(liveEnv.status);
  const presentation = resolveLiveRoomPresentation(liveEnv);

  return {
    id: liveEnv.id,
    code: def.code,
    shortLabel: def.shortLabel,
    name: liveEnv.name,
    blockName: liveEnv.block.name,
    blockFilterKey: def.blockFilterKey,
    sector: `${liveEnv.block.name} • ${liveEnv.floor.name}`,
    floorName: liveEnv.floor.name,
    isAcademicBackendRoom: true,
    status: liveEnv.status,
    statusLabel: statusStyle.statusLabel,
    hexColor: statusStyle.hexColor,
    subjectName: presentation.subjectName,
    professorName: presentation.professorName,
    classGroupName: presentation.classGroupName,
    scheduleLabel: presentation.scheduleLabel,
    capacityLabel: `${liveEnv.capacity ?? 40} lugares`,
    walkTime: def.walkTime,
    routeWaypoints: def.routeWaypoints,
    blockOrigin: def.blockOrigin,
    localCenter: def.localCenter,
    targetX: world.x,
    targetY: world.y,
    evaluatedEnv: liveEnv,
  };
}

function buildFallbackSpatialLandmark(
  def: RawSpatialRoomDef,
  world: { x: number; y: number }
): SpatialLandmarkInfo {
  const presentation = resolveFallbackRoomPresentation(def);

  return {
    id: def.code,
    code: def.code,
    shortLabel: def.shortLabel,
    name: def.fallbackName,
    blockName: def.blockName,
    blockFilterKey: def.blockFilterKey,
    sector: def.sector,
    floorName: def.fallbackFloor,
    isAcademicBackendRoom: def.isAcademicBackendRoom,
    status: def.fallbackStatus,
    statusLabel: presentation.statusLabel,
    hexColor: presentation.hexColor,
    subjectName: presentation.subjectName,
    professorName: presentation.professorName,
    classGroupName: presentation.classGroupName,
    scheduleLabel: presentation.scheduleLabel,
    capacityLabel: def.fallbackCapacity,
    walkTime: def.walkTime,
    routeWaypoints: def.routeWaypoints,
    blockOrigin: def.blockOrigin,
    localCenter: def.localCenter,
    targetX: world.x,
    targetY: world.y,
  };
}

export function buildSpatialNodes(
  environments: EvaluatedEnvironmentDTO[]
): SpatialLandmarkInfo[] {
  const envByCode = new Map<string, EvaluatedEnvironmentDTO>();
  for (const env of environments) {
    envByCode.set(env.code, env);
  }

  const handledCodes = new Set<string>();
  const occupiedByBlock = new Map<string, Array<[number, number]>>();

  const staticNodes = RAW_SPATIAL_DEFINITIONS.map((def) => {
    handledCodes.add(def.code);
    const occupied = occupiedByBlock.get(def.blockFilterKey) ?? [];
    occupied.push([def.localCenter[0], def.localCenter[1]]);
    occupiedByBlock.set(def.blockFilterKey, occupied);

    const [bx, by, deg] = def.blockOrigin;
    const [lx, ly] = def.localCenter;
    const world = toWorldCoords(bx, by, deg, lx, ly);

    const liveEnv = envByCode.get(def.code);
    if (liveEnv) {
      return buildLiveSpatialLandmark(def, liveEnv, world);
    }

    return buildFallbackSpatialLandmark(def, world);
  });

  const dynamicEnvironments = Array.from(envByCode.values())
    .filter((env) => !handledCodes.has(env.code))
    .sort((a, b) => a.code.localeCompare(b.code, 'pt-BR', { numeric: true }));

  const dynamicNodes = dynamicEnvironments.map((env) => {
    const presentation = resolveLiveRoomPresentation(env);
    return buildDynamicSpatialLandmark(env, presentation, occupiedByBlock);
  });

  return [...staticNodes, ...dynamicNodes];
}

