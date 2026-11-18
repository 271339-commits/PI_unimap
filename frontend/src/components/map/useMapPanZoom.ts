import { useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import {
  CampusMap2DHandle,
  MAP_CAMERA_CONFIG,
  SpatialLandmarkInfo,
} from '../../constants/mapConfig';

export interface HoveredRoomInfo {
  code: string;
  screenX: number;
  screenY: number;
}

interface UseMapPanZoomParams {
  ref: React.ForwardedRef<CampusMap2DHandle>;
  spatialNodes: SpatialLandmarkInfo[];
  nodeByCode: Map<string, SpatialLandmarkInfo>;
  activeFilter: string;
  setHoveredInfo: React.Dispatch<React.SetStateAction<HoveredRoomInfo | null>>;
}

export function useMapPanZoom({
  ref,
  spatialNodes,
  nodeByCode,
  activeFilter,
  setHoveredInfo,
}: UseMapPanZoomParams) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<SVGGElement | null>(null);
  const pendingFocusRef = useRef<string | null>(null);

  const transformRef = useRef({
    scale: MAP_CAMERA_CONFIG.defaultScale.desktop as number,
    translateX: 0,
    translateY: 0,
    isDragging: false,
    dragMoved: false,
    startX: 0,
    startY: 0,
    initialPinchDistance: null as number | null,
    initialScale: MAP_CAMERA_CONFIG.defaultScale.desktop as number,
  });

  const applyTransform = useCallback((smooth = false) => {
    const vp = viewportRef.current;
    if (!vp) return;
    if (smooth) {
      vp.classList.add('smooth-transition');
    } else {
      vp.classList.remove('smooth-transition');
    }
    const { translateX, translateY, scale } = transformRef.current;
    vp.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
  }, []);

  const recenterCampus = useCallback(() => {
    const screenW = window.innerWidth;
    const screenH = window.innerHeight;
    const scale =
      screenW < MAP_CAMERA_CONFIG.mobileBreakpoint
        ? MAP_CAMERA_CONFIG.defaultScale.mobile
        : MAP_CAMERA_CONFIG.defaultScale.desktop;
    transformRef.current.scale = scale;
    transformRef.current.translateX =
      screenW / 2 - MAP_CAMERA_CONFIG.centerPoint.x * scale;
    transformRef.current.translateY =
      screenH / 2 - MAP_CAMERA_CONFIG.centerPoint.y * scale;
    applyTransform(true);
  }, [applyTransform]);

  const resolveNode = useCallback(
    (codeOrId: string): SpatialLandmarkInfo | undefined =>
      nodeByCode.get(codeOrId) ??
      spatialNodes.find((n) => n.id === codeOrId),
    [nodeByCode, spatialNodes]
  );

  const focusNode = useCallback(
    (codeOrId: string) => {
      const node = resolveNode(codeOrId);
      if (!node) {
        pendingFocusRef.current = codeOrId;
        return;
      }
      pendingFocusRef.current = null;
      const screenW = window.innerWidth;
      const screenH = window.innerHeight;
      const isMobile = screenW < MAP_CAMERA_CONFIG.mobileBreakpoint;
      const scale = isMobile
        ? MAP_CAMERA_CONFIG.focusScale.mobile
        : MAP_CAMERA_CONFIG.focusScale.desktop;
      const verticalOffset = isMobile ? screenH * 0.14 : 0;

      transformRef.current.scale = scale;
      transformRef.current.translateX = screenW / 2 - node.targetX * scale;
      transformRef.current.translateY =
        screenH / 2 - node.targetY * scale - verticalOffset;
      applyTransform(true);
    },
    [resolveNode, applyTransform]
  );

  const zoomByFactor = useCallback(
    (
      factor: number,
      clientX = window.innerWidth / 2,
      clientY = window.innerHeight / 2,
      smooth = true
    ) => {
      const container = containerRef.current;
      if (!container) return;
      const currentScale = transformRef.current.scale;
      const newScale = Math.min(
        Math.max(currentScale * factor, MAP_CAMERA_CONFIG.minScale),
        MAP_CAMERA_CONFIG.maxScale
      );
      if (newScale === currentScale) return;

      const rect = container.getBoundingClientRect();
      const mouseX = clientX - rect.left;
      const mouseY = clientY - rect.top;

      transformRef.current.translateX =
        mouseX -
        (mouseX - transformRef.current.translateX) * (newScale / currentScale);
      transformRef.current.translateY =
        mouseY -
        (mouseY - transformRef.current.translateY) * (newScale / currentScale);
      transformRef.current.scale = newScale;
      applyTransform(smooth);
    },
    [applyTransform]
  );

  const traceRouteToNode = useCallback(
    (codeOrId: string) => {
      const node = resolveNode(codeOrId);
      if (!node) return;
      pendingFocusRef.current = null;
      const screenW = window.innerWidth;
      const screenH = window.innerHeight;
      const scale =
        screenW < MAP_CAMERA_CONFIG.mobileBreakpoint
          ? MAP_CAMERA_CONFIG.routeScale.mobile
          : MAP_CAMERA_CONFIG.routeScale.desktop;
      const midX = (MAP_CAMERA_CONFIG.mainEntrancePoint.x + node.targetX) / 2;
      const midY = (MAP_CAMERA_CONFIG.mainEntrancePoint.y + node.targetY) / 2;
      transformRef.current.scale = scale;
      transformRef.current.translateX = screenW / 2 - midX * scale;
      transformRef.current.translateY = screenH / 2 - midY * scale;
      applyTransform(true);
    },
    [resolveNode, applyTransform]
  );

  useImperativeHandle(
    ref,
    () => ({
      focusNode,
      recenterCampus: () => {
        pendingFocusRef.current = null;
        recenterCampus();
      },
      zoomIn: () => zoomByFactor(MAP_CAMERA_CONFIG.zoomInFactor),
      zoomOut: () => zoomByFactor(MAP_CAMERA_CONFIG.zoomOutFactor),
      traceRouteToNode,
      clearRoute: () => {},
    }),
    [focusNode, recenterCampus, zoomByFactor, traceRouteToNode]
  );

  useEffect(() => {
    recenterCampus();
    const handleResize = () => recenterCampus();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [recenterCampus]);

  useEffect(() => {
    if (pendingFocusRef.current) return;
    if (activeFilter.startsWith('Bloco ')) {
      const firstInBlock = spatialNodes.find(
        (n) => n.blockFilterKey === activeFilter
      );
      if (firstInBlock) {
        const screenW = window.innerWidth;
        const screenH = window.innerHeight;
        const scale =
          screenW < MAP_CAMERA_CONFIG.mobileBreakpoint
            ? MAP_CAMERA_CONFIG.blockFilterScale.mobile
            : MAP_CAMERA_CONFIG.blockFilterScale.desktop;
        transformRef.current.scale = scale;
        transformRef.current.translateX =
          screenW / 2 - firstInBlock.targetX * scale;
        transformRef.current.translateY =
          screenH / 2 - firstInBlock.targetY * scale;
        applyTransform(true);
      }
    } else if (activeFilter === 'all') {
      recenterCampus();
    }
  }, [activeFilter, spatialNodes, applyTransform, recenterCampus]);

  useEffect(() => {
    const pendingCodeOrId = pendingFocusRef.current;
    if (!pendingCodeOrId) return;
    if (resolveNode(pendingCodeOrId)) {
      focusNode(pendingCodeOrId);
    }
  }, [spatialNodes, resolveNode, focusNode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const getDistance = (t1: Touch, t2: Touch) =>
      Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      pendingFocusRef.current = null;
      transformRef.current.isDragging = true;
      transformRef.current.dragMoved = false;
      transformRef.current.startX = e.clientX - transformRef.current.translateX;
      transformRef.current.startY = e.clientY - transformRef.current.translateY;
      setHoveredInfo(null);
      viewportRef.current?.classList.remove('smooth-transition');
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!transformRef.current.isDragging) return;
      const nextX = e.clientX - transformRef.current.startX;
      const nextY = e.clientY - transformRef.current.startY;
      if (
        Math.abs(nextX - transformRef.current.translateX) > 4 ||
        Math.abs(nextY - transformRef.current.translateY) > 4
      ) {
        transformRef.current.dragMoved = true;
      }
      transformRef.current.translateX = nextX;
      transformRef.current.translateY = nextY;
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
      setHoveredInfo(null);
      if (e.touches.length === 1) {
        pendingFocusRef.current = null;
        transformRef.current.isDragging = true;
        transformRef.current.dragMoved = false;
        transformRef.current.startX =
          e.touches[0].clientX - transformRef.current.translateX;
        transformRef.current.startY =
          e.touches[0].clientY - transformRef.current.translateY;
        viewportRef.current?.classList.remove('smooth-transition');
      } else if (e.touches.length === 2) {
        pendingFocusRef.current = null;
        transformRef.current.isDragging = false;
        transformRef.current.initialPinchDistance = getDistance(
          e.touches[0],
          e.touches[1]
        );
        transformRef.current.initialScale = transformRef.current.scale;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (transformRef.current.isDragging && e.touches.length === 1) {
        const nextX = e.touches[0].clientX - transformRef.current.startX;
        const nextY = e.touches[0].clientY - transformRef.current.startY;
        if (
          Math.abs(nextX - transformRef.current.translateX) > 4 ||
          Math.abs(nextY - transformRef.current.translateY) > 4
        ) {
          transformRef.current.dragMoved = true;
        }
        transformRef.current.translateX = nextX;
        transformRef.current.translateY = nextY;
        applyTransform(false);
      } else if (
        e.touches.length === 2 &&
        transformRef.current.initialPinchDistance
      ) {
        const currentDistance = getDistance(e.touches[0], e.touches[1]);
        const centerX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const centerY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const factor =
          currentDistance / transformRef.current.initialPinchDistance;
        const targetScale = Math.min(
          Math.max(
            transformRef.current.initialScale * factor,
            MAP_CAMERA_CONFIG.minScale
          ),
          MAP_CAMERA_CONFIG.maxScale
        );

        const rect = container.getBoundingClientRect();
        const mouseX = centerX - rect.left;
        const mouseY = centerY - rect.top;
        const prevScale = transformRef.current.scale;

        transformRef.current.translateX =
          mouseX -
          (mouseX - transformRef.current.translateX) *
            (targetScale / prevScale);
        transformRef.current.translateY =
          mouseY -
          (mouseY - transformRef.current.translateY) *
            (targetScale / prevScale);
        transformRef.current.scale = targetScale;
        applyTransform(false);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        transformRef.current.isDragging = false;
        transformRef.current.initialPinchDistance = null;
      } else if (e.touches.length === 1) {
        transformRef.current.isDragging = true;
        transformRef.current.startX =
          e.touches[0].clientX - transformRef.current.translateX;
        transformRef.current.startY =
          e.touches[0].clientY - transformRef.current.translateY;
        transformRef.current.initialPinchDistance = null;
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
  }, [applyTransform, zoomByFactor, setHoveredInfo]);

  return {
    containerRef,
    viewportRef,
    transformRef,
    focusNode,
  };
}

