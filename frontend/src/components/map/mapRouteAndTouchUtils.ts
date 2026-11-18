import { MAP_CAMERA_CONFIG, type SpatialLandmarkInfo } from '../../constants/mapConfig';
import type { CameraViewportTransform } from './mapCameraTypes';

export type RoutePoint = [number, number];
export type RouteTargetInput = Pick<SpatialLandmarkInfo, 'targetX' | 'targetY' | 'routeWaypoints'>;

export interface RouteBoundingBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

export interface RouteViewportPadding {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const TOUCH_HOVER_COOLDOWN_MS = 1200;

/**
 * Collects all route points (`routeWaypoints` with entrance fallback when empty)
 * followed by the destination `[node.targetX, node.targetY]`.
 */
export function collectRoutePoints(node: RouteTargetInput): RoutePoint[] {
  const waypoints: RoutePoint[] =
    node.routeWaypoints && node.routeWaypoints.length > 0
      ? node.routeWaypoints.map(([x, y]) => [x, y])
      : [[MAP_CAMERA_CONFIG.mainEntrancePoint.x, MAP_CAMERA_CONFIG.mainEntrancePoint.y]];
  return [...waypoints, [node.targetX, node.targetY]];
}

/** Computes the axis-aligned world-space bounding box and center of route points. */
export function computeRouteBoundingBox(
  points: ReadonlyArray<readonly [number, number]>
): RouteBoundingBox {
  if (points.length === 0) {
    const { x, y } = MAP_CAMERA_CONFIG.mainEntrancePoint;
    return { minX: x, maxX: x, minY: y, maxY: y, width: 0, height: 0, centerX: x, centerY: y };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY,
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

/** Returns safe viewport margins avoiding floating HUD cards on mobile and desktop. */
export function getRouteSafeViewportPadding(screenW: number): RouteViewportPadding {
  if (screenW < MAP_CAMERA_CONFIG.mobileBreakpoint) {
    return { top: 196, right: 24, bottom: 240, left: 24 };
  }
  return { top: 152, right: 60, bottom: 80, left: 420 };
}

/**
 * Computes a clamped camera scale and translation that fits the entire route
 * bounding box within the safe viewport region.
 */
export function computeDynamicRouteTransform(
  node: RouteTargetInput,
  screenW: number,
  screenH: number
): CameraViewportTransform {
  const bbox = computeRouteBoundingBox(collectRoutePoints(node));
  const pad = getRouteSafeViewportPadding(screenW);
  const usableW = Math.max(screenW - pad.left - pad.right, 1);
  const usableH = Math.max(screenH - pad.top - pad.bottom, 1);

  const idealScale = Math.min(
    usableW / Math.max(bbox.width, 1),
    usableH / Math.max(bbox.height, 1)
  );
  const scale = Math.min(
    Math.max(idealScale, MAP_CAMERA_CONFIG.minScale),
    MAP_CAMERA_CONFIG.maxRouteScale
  );

  const safeCenterX = pad.left + usableW / 2;
  const safeCenterY = pad.top + usableH / 2;

  return {
    scale,
    translateX: safeCenterX - bbox.centerX * scale,
    translateY: safeCenterY - bbox.centerY * scale,
  };
}

/** Detects touch-primary or hover-incapable pointers with safe SSR guards. */
export function isCoarseOrNoHoverPointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return Boolean(
    window.matchMedia('(pointer: coarse)')?.matches ||
      window.matchMedia('(hover: none)')?.matches
  );
}

/** Suppresses map hover tooltips on coarse pointers or during post-touch cooldown. */
export function shouldSuppressMapHover(lastTouchAt: number, now: number = Date.now()): boolean {
  if (isCoarseOrNoHoverPointer()) return true;
  if (lastTouchAt <= 0) return false;
  const elapsed = now - lastTouchAt;
  return elapsed >= 0 && elapsed < TOUCH_HOVER_COOLDOWN_MS;
}
