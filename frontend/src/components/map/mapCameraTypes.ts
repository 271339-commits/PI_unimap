import { MAP_CAMERA_CONFIG, type SpatialLandmarkInfo } from '../../constants/mapConfig';

export interface HoveredRoomInfo {
  code: string;
  screenX: number;
  screenY: number;
}

export interface CameraViewportTransform {
  scale: number;
  translateX: number;
  translateY: number;
}

export interface MapTransformState extends CameraViewportTransform {
  isDragging: boolean;
  dragMoved: boolean;
  startX: number;
  startY: number;
  initialPinchDistance: number | null;
  initialScale: number;
}

export interface ZoomAtPointInput {
  current: CameraViewportTransform;
  factor: number;
  clientX: number;
  clientY: number;
  rect: Pick<DOMRect, 'left' | 'top'>;
  baseScale?: number;
}

/** Creates the initial mutable pan/zoom state used by `useMapPanZoom`. */
export function createInitialMapTransformState(): MapTransformState {
  return {
    scale: MAP_CAMERA_CONFIG.defaultScale.desktop,
    translateX: 0,
    translateY: 0,
    isDragging: false,
    dragMoved: false,
    startX: 0,
    startY: 0,
    initialPinchDistance: null,
    initialScale: MAP_CAMERA_CONFIG.defaultScale.desktop,
  };
}

/** Copies calculated viewport transform values onto the mutable map state. */
export function assignCameraTransform(
  state: MapTransformState,
  next: CameraViewportTransform
): void {
  state.scale = next.scale;
  state.translateX = next.translateX;
  state.translateY = next.translateY;
}

function centerWorldPointOnScreen(
  worldX: number,
  worldY: number,
  scale: number,
  screenW: number,
  screenH: number,
  verticalOffset = 0
): CameraViewportTransform {
  return {
    scale,
    translateX: screenW / 2 - worldX * scale,
    translateY: screenH / 2 - worldY * scale - verticalOffset,
  };
}

/** Computes the default campus framing transform for the given viewport size. */
export function computeCampusCenterTransform(
  screenW: number,
  screenH: number
): CameraViewportTransform {
  const scale =
    screenW < MAP_CAMERA_CONFIG.mobileBreakpoint
      ? MAP_CAMERA_CONFIG.defaultScale.mobile
      : MAP_CAMERA_CONFIG.defaultScale.desktop;
  return centerWorldPointOnScreen(
    MAP_CAMERA_CONFIG.centerPoint.x,
    MAP_CAMERA_CONFIG.centerPoint.y,
    scale,
    screenW,
    screenH
  );
}

/** Computes the camera transform that centers a target room node on screen. */
export function computeNodeFocusTransform(
  node: Pick<SpatialLandmarkInfo, 'targetX' | 'targetY'>,
  screenW: number,
  screenH: number
): CameraViewportTransform {
  const isMobile = screenW < MAP_CAMERA_CONFIG.mobileBreakpoint;
  const scale = isMobile
    ? MAP_CAMERA_CONFIG.focusScale.mobile
    : MAP_CAMERA_CONFIG.focusScale.desktop;
  const verticalOffset = isMobile ? screenH * 0.14 : 0;
  return centerWorldPointOnScreen(node.targetX, node.targetY, scale, screenW, screenH, verticalOffset);
}

/** Computes the camera transform when filtering the map to a campus block. */
export function computeBlockFilterTransform(
  node: Pick<SpatialLandmarkInfo, 'targetX' | 'targetY'>,
  screenW: number,
  screenH: number
): CameraViewportTransform {
  const scale =
    screenW < MAP_CAMERA_CONFIG.mobileBreakpoint
      ? MAP_CAMERA_CONFIG.blockFilterScale.mobile
      : MAP_CAMERA_CONFIG.blockFilterScale.desktop;
  return centerWorldPointOnScreen(node.targetX, node.targetY, scale, screenW, screenH);
}

/** Computes a clamped zoom transform anchored around a pointer coordinate. */
export function computeZoomAtPointTransform({
  current,
  factor,
  clientX,
  clientY,
  rect,
  baseScale = current.scale,
}: ZoomAtPointInput): CameraViewportTransform {
  const nextScale = Math.min(
    Math.max(baseScale * factor, MAP_CAMERA_CONFIG.minScale),
    MAP_CAMERA_CONFIG.maxScale
  );
  if (nextScale === current.scale) {
    return { scale: current.scale, translateX: current.translateX, translateY: current.translateY };
  }

  const pointX = clientX - rect.left;
  const pointY = clientY - rect.top;
  const scaleRatio = nextScale / current.scale;

  return {
    scale: nextScale,
    translateX: pointX - (pointX - current.translateX) * scaleRatio,
    translateY: pointY - (pointY - current.translateY) * scaleRatio,
  };
}

export const VIEWPORT_WIDTH_RESIZE_THRESHOLD = 48;

/** Determines if horizontal viewport change warrants recentering the campus camera. */
export function shouldRecenterOnViewportResize(
  previousWidth: number,
  nextWidth: number,
  threshold: number = VIEWPORT_WIDTH_RESIZE_THRESHOLD
): boolean {
  return Math.abs(nextWidth - previousWidth) >= threshold;
}

/** Computes the camera transform framing the midpoint between entrance and node. */
export function computeRouteTransform(
  node: Pick<SpatialLandmarkInfo, 'targetX' | 'targetY'>,
  screenW: number,
  screenH: number
): CameraViewportTransform {
  const scale =
    screenW < MAP_CAMERA_CONFIG.mobileBreakpoint
      ? MAP_CAMERA_CONFIG.routeScale.mobile
      : MAP_CAMERA_CONFIG.routeScale.desktop;
  const midX = (MAP_CAMERA_CONFIG.mainEntrancePoint.x + node.targetX) / 2;
  const midY = (MAP_CAMERA_CONFIG.mainEntrancePoint.y + node.targetY) / 2;
  return centerWorldPointOnScreen(midX, midY, scale, screenW, screenH);
}
