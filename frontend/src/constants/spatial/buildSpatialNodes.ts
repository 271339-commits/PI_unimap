import type { EnvironmentMapPosition, EvaluatedEnvironmentDTO } from '../../types/api';
import { getEnvironmentStatusPresentation, resolveLiveRoomPresentation } from '../../utils/occupancyPresentation';
import { findBlockAnchorByCode } from './blockAnchors';
import { buildDynamicSpatialLandmark } from './dynamicSpatialPlacement';
import { SpatialLandmarkInfo, toWorldCoords } from './spatialTypes';

export { resolveLiveRoomPresentation };

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Valida se o `mapPosition` retornado pela API segue o contrato espacial SVG completo. */
export function hasSvgMapPosition(value: unknown): value is EnvironmentMapPosition {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const c = value as Record<string, unknown>;
  if (![c.originX, c.originY, c.rotationDeg, c.localX, c.localY].every(isFiniteNumber)) return false;
  if (c.routeWaypoints === undefined) return true;
  return (
    Array.isArray(c.routeWaypoints) &&
    c.routeWaypoints.every((pt) => Array.isArray(pt) && pt.length === 2 && isFiniteNumber(pt[0]) && isFiniteNumber(pt[1]))
  );
}

function resolveBlockFilterKey(env: EvaluatedEnvironmentDTO, pos: EnvironmentMapPosition): string {
  const explicitKey = pos.blockFilterKey?.trim();
  if (explicitKey) return explicitKey;

  const code = env.block.code.trim();
  const anchor = findBlockAnchorByCode(code);
  if (anchor) return anchor.blockFilterKey;

  const normalized = code.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (normalized === 'CONVIVENCIA') return 'Convivência';
  if (normalized === 'LASP') return 'LASP';
  return /^bloco\b/i.test(code) ? code : `Bloco ${code}`;
}

/** Constrói um `SpatialLandmarkInfo` diretamente a partir do `mapPosition` SVG persistido na API. */
export function buildApiPositionedLandmark(
  env: EvaluatedEnvironmentDTO,
  pos: EnvironmentMapPosition,
  occupiedByBlock?: Map<string, Array<[number, number]>>
): SpatialLandmarkInfo {
  const statusStyle = getEnvironmentStatusPresentation(env.status);
  const presentation = resolveLiveRoomPresentation(env);
  const anchor = findBlockAnchorByCode(env.block.code);
  const blockFilterKey = resolveBlockFilterKey(env, pos);
  const blockOrigin: [number, number, number] = [pos.originX, pos.originY, pos.rotationDeg];
  const localCenter: [number, number] = [pos.localX, pos.localY];

  if (occupiedByBlock) {
    const occupied = occupiedByBlock.get(blockFilterKey) ?? [];
    occupied.push([localCenter[0], localCenter[1]]);
    occupiedByBlock.set(blockFilterKey, occupied);
  }

  const world = toWorldCoords(...blockOrigin, ...localCenter);
  const routeWaypoints: Array<[number, number]> =
    pos.routeWaypoints && pos.routeWaypoints.length > 0
      ? pos.routeWaypoints.map(([x, y]) => [x, y])
      : anchor
        ? anchor.defaultRouteWaypoints.map(([x, y]) => [x, y])
        : [[1465, 1170]];

  return {
    id: env.id,
    code: env.code,
    shortLabel: pos.shortLabel?.trim() || env.code,
    name: env.name,
    blockName: env.block.name,
    blockFilterKey,
    sector: pos.sector?.trim() || `${env.block.name} • ${env.floor.name}`,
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
    walkTime: pos.walkTime?.trim() || anchor?.defaultWalkTime || '~4 min',
    routeWaypoints,
    blockOrigin,
    localCenter,
    targetX: world.x,
    targetY: world.y,
    evaluatedEnv: env,
  };
}

/** Converte exclusivamente os ambientes retornados pela API em nós espaciais do mapa SVG. */
export function buildSpatialNodes(environments: EvaluatedEnvironmentDTO[]): SpatialLandmarkInfo[] {
  const envByCode = new Map<string, EvaluatedEnvironmentDTO>();
  for (const env of environments) {
    envByCode.set(env.code, env);
  }

  const sortedEnvs = Array.from(envByCode.values()).sort((a, b) =>
    a.code.localeCompare(b.code, 'pt-BR', { numeric: true })
  );
  const occupiedByBlock = new Map<string, Array<[number, number]>>();
  const positionedNodes: SpatialLandmarkInfo[] = [];
  const unpositionedEnvs: EvaluatedEnvironmentDTO[] = [];

  for (const env of sortedEnvs) {
    if (hasSvgMapPosition(env.mapPosition)) {
      positionedNodes.push(buildApiPositionedLandmark(env, env.mapPosition, occupiedByBlock));
    } else {
      unpositionedEnvs.push(env);
    }
  }

  const dynamicNodes = unpositionedEnvs.map((env) =>
    buildDynamicSpatialLandmark(env, resolveLiveRoomPresentation(env), occupiedByBlock)
  );

  return [...positionedNodes, ...dynamicNodes];
}
