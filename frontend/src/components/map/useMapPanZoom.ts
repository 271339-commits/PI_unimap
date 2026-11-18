import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type Dispatch,
  type ForwardedRef,
  type SetStateAction,
} from 'react';
import {
  MAP_CAMERA_CONFIG,
  type CampusMap2DHandle,
  type SpatialLandmarkInfo,
} from '../../constants/mapConfig';
import {
  assignCameraTransform,
  computeBlockFilterTransform,
  computeCampusCenterTransform,
  computeNodeFocusTransform,
  computeRouteTransform,
  computeZoomAtPointTransform,
  createInitialMapTransformState,
  shouldRecenterOnViewportResize,
  type CameraViewportTransform,
  type HoveredRoomInfo,
  type MapTransformState,
} from './mapCameraTypes';
import { useMapPointerGestures } from './useMapPointerGestures';

export type { HoveredRoomInfo } from './mapCameraTypes';

interface UseMapPanZoomParams {
  ref: ForwardedRef<CampusMap2DHandle>;
  spatialNodes: SpatialLandmarkInfo[];
  nodeByCode: Map<string, SpatialLandmarkInfo>;
  activeFilter: string;
  setHoveredInfo: Dispatch<SetStateAction<HoveredRoomInfo | null>>;
}

/** Manages imperative SVG pan/zoom camera state, node focus, and route framing. */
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
  const lastViewportWidthRef = useRef<number | null>(null);
  const lastTouchAtRef = useRef<number>(0);
  const transformRef = useRef<MapTransformState>(createInitialMapTransformState());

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

  const commitTransform = useCallback(
    (next: CameraViewportTransform, smooth = true) => {
      assignCameraTransform(transformRef.current, next);
      applyTransform(smooth);
    },
    [applyTransform]
  );

  const recenterCampus = useCallback(() => {
    commitTransform(computeCampusCenterTransform(window.innerWidth, window.innerHeight));
  }, [commitTransform]);

  const resolveNode = useCallback(
    (codeOrId: string): SpatialLandmarkInfo | undefined =>
      nodeByCode.get(codeOrId) ?? spatialNodes.find((n) => n.id === codeOrId),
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
      commitTransform(computeNodeFocusTransform(node, window.innerWidth, window.innerHeight));
    },
    [resolveNode, commitTransform]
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
      const current = transformRef.current;
      const next = computeZoomAtPointTransform({
        current,
        factor,
        clientX,
        clientY,
        rect: container.getBoundingClientRect(),
      });
      if (next.scale === current.scale) return;
      commitTransform(next, smooth);
    },
    [commitTransform]
  );

  const traceRouteToNode = useCallback(
    (codeOrId: string) => {
      const node = resolveNode(codeOrId);
      if (!node) return;
      pendingFocusRef.current = null;
      commitTransform(computeRouteTransform(node, window.innerWidth, window.innerHeight));
    },
    [resolveNode, commitTransform]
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
    lastViewportWidthRef.current = window.innerWidth;
    recenterCampus();
    const handleResize = () => {
      const nextWidth = window.innerWidth;
      if (!shouldRecenterOnViewportResize(lastViewportWidthRef.current ?? nextWidth, nextWidth)) return;
      lastViewportWidthRef.current = nextWidth;
      recenterCampus();
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [recenterCampus]);

  useEffect(() => {
    if (pendingFocusRef.current) return;
    if (activeFilter.startsWith('Bloco ')) {
      const firstInBlock = spatialNodes.find((n) => n.blockFilterKey === activeFilter);
      if (firstInBlock) {
        commitTransform(
          computeBlockFilterTransform(firstInBlock, window.innerWidth, window.innerHeight)
        );
      }
    } else if (activeFilter === 'all') {
      recenterCampus();
    }
  }, [activeFilter, spatialNodes, commitTransform, recenterCampus]);

  useEffect(() => {
    const pendingCodeOrId = pendingFocusRef.current;
    if (!pendingCodeOrId) return;
    if (resolveNode(pendingCodeOrId)) {
      focusNode(pendingCodeOrId);
    }
  }, [spatialNodes, resolveNode, focusNode]);

  useMapPointerGestures({
    containerRef,
    viewportRef,
    transformRef,
    pendingFocusRef,
    lastTouchAtRef,
    applyTransform,
    zoomByFactor,
    setHoveredInfo,
  });

  return { containerRef, viewportRef, transformRef, lastTouchAtRef, focusNode };
}
