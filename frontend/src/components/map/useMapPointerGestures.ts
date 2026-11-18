import { useEffect, type Dispatch, type MutableRefObject, type RefObject, type SetStateAction } from 'react';
import { MAP_CAMERA_CONFIG } from '../../constants/mapConfig';
import {
  assignCameraTransform,
  computeZoomAtPointTransform,
  type HoveredRoomInfo,
  type MapTransformState,
} from './mapCameraTypes';

interface UseMapPointerGesturesParams {
  containerRef: RefObject<HTMLDivElement | null>;
  viewportRef: RefObject<SVGGElement | null>;
  transformRef: MutableRefObject<MapTransformState>;
  pendingFocusRef: MutableRefObject<string | null>;
  lastTouchAtRef: MutableRefObject<number>;
  applyTransform: (smooth?: boolean) => void;
  zoomByFactor: (factor: number, clientX?: number, clientY?: number, smooth?: boolean) => void;
  setHoveredInfo: Dispatch<SetStateAction<HoveredRoomInfo | null>>;
}

function getTouchDistance(t1: Touch, t2: Touch): number {
  return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
}

function beginPointerDrag(
  state: MapTransformState,
  clientX: number,
  clientY: number,
  resetDragMoved: boolean
): void {
  state.isDragging = true;
  if (resetDragMoved) {
    state.dragMoved = false;
  }
  state.startX = clientX - state.translateX;
  state.startY = clientY - state.translateY;
}

function updatePointerDrag(state: MapTransformState, clientX: number, clientY: number): void {
  const nextX = clientX - state.startX;
  const nextY = clientY - state.startY;
  if (Math.abs(nextX - state.translateX) > 4 || Math.abs(nextY - state.translateY) > 4) {
    state.dragMoved = true;
  }
  state.translateX = nextX;
  state.translateY = nextY;
}

/** Binds mouse drag, wheel zoom, and touch pan/pinch DOM listeners to the map container. */
export function useMapPointerGestures({
  containerRef,
  viewportRef,
  transformRef,
  pendingFocusRef,
  lastTouchAtRef,
  applyTransform,
  zoomByFactor,
  setHoveredInfo,
}: UseMapPointerGesturesParams): void {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      pendingFocusRef.current = null;
      beginPointerDrag(transformRef.current, e.clientX, e.clientY, true);
      setHoveredInfo(null);
      viewportRef.current?.classList.remove('smooth-transition');
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!transformRef.current.isDragging) return;
      updatePointerDrag(transformRef.current, e.clientX, e.clientY);
      applyTransform(false);
    };

    const onMouseUp = () => {
      transformRef.current.isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setHoveredInfo(null);
      const factor =
        e.deltaY < 0
          ? MAP_CAMERA_CONFIG.wheelZoomInFactor
          : MAP_CAMERA_CONFIG.wheelZoomOutFactor;
      zoomByFactor(factor, e.clientX, e.clientY, false);
    };

    const onTouchStart = (e: TouchEvent) => {
      lastTouchAtRef.current = Date.now();
      setHoveredInfo(null);
      const transform = transformRef.current;
      if (e.touches.length === 1) {
        pendingFocusRef.current = null;
        beginPointerDrag(transform, e.touches[0].clientX, e.touches[0].clientY, true);
        viewportRef.current?.classList.remove('smooth-transition');
      } else if (e.touches.length === 2) {
        pendingFocusRef.current = null;
        transform.isDragging = false;
        transform.initialPinchDistance = getTouchDistance(e.touches[0], e.touches[1]);
        transform.initialScale = transform.scale;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const transform = transformRef.current;
      if (transform.isDragging && e.touches.length === 1) {
        updatePointerDrag(transform, e.touches[0].clientX, e.touches[0].clientY);
        applyTransform(false);
      } else if (e.touches.length === 2 && transform.initialPinchDistance) {
        const currentDistance = getTouchDistance(e.touches[0], e.touches[1]);
        const next = computeZoomAtPointTransform({
          current: transform,
          baseScale: transform.initialScale,
          factor: currentDistance / transform.initialPinchDistance,
          clientX: (e.touches[0].clientX + e.touches[1].clientX) / 2,
          clientY: (e.touches[0].clientY + e.touches[1].clientY) / 2,
          rect: container.getBoundingClientRect(),
        });
        assignCameraTransform(transform, next);
        applyTransform(false);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const transform = transformRef.current;
      if (e.touches.length === 0) {
        transform.isDragging = false;
        transform.initialPinchDistance = null;
      } else if (e.touches.length === 1) {
        beginPointerDrag(transform, e.touches[0].clientX, e.touches[0].clientY, false);
        transform.initialPinchDistance = null;
      }
    };

    container.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('touchstart', onTouchStart, { passive: true });
    container.addEventListener('touchmove', onTouchMove, { passive: true });
    container.addEventListener('touchend', onTouchEnd);

    return () => {
      container.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
    };
  }, [
    containerRef,
    viewportRef,
    transformRef,
    pendingFocusRef,
    lastTouchAtRef,
    applyTransform,
    zoomByFactor,
    setHoveredInfo,
  ]);
}
