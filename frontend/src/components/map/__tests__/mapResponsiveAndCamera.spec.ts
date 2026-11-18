import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAP_CAMERA_CONFIG } from '../../../constants/map/mapCameraAndUi';
import { buildSpatialNodes } from '../../../constants/spatial/buildSpatialNodes';
import { RAW_SPATIAL_DEFINITIONS } from '../../../constants/spatial/rawSpatialCatalog';
import type { EvaluatedEnvironmentDTO } from '../../../types/api';
import {
  computeRouteTransform,
  shouldRecenterOnViewportResize,
  VIEWPORT_WIDTH_RESIZE_THRESHOLD,
} from '../mapCameraTypes';
import {
  collectRoutePoints,
  computeRouteBoundingBox,
  getRouteSafeViewportPadding,
  shouldSuppressMapHover,
  TOUCH_HOVER_COOLDOWN_MS,
} from '../mapRouteAndTouchUtils';

function makeDynamicEnv714(): EvaluatedEnvironmentDTO {
  return {
    id: 'env-714',
    code: '714',
    name: 'Sala Nova 714 | Central 07',
    type: 'CLASSROOM',
    capacity: 45,
    isActive: true,
    block: { id: 'blk-7', code: '7', name: 'Bloco 7 - Central 07' },
    floor: { id: 'flr-7-1', level: 1, name: '1º Andar (Central 07)' },
    mapPosition: null,
    status: 'FREE',
    precedenceLevel: 6,
    currentOccupation: null,
    activeChange: null,
    activeImpediment: null,
    nextScheduledOccupation: null,
  };
}

function stubWindowMatchMedia(matchesByQuery: Record<string, boolean>): void {
  vi.stubGlobal('window', {
    matchMedia: vi.fn((query: string) => ({
      matches: Boolean(matchesByQuery[query]),
      media: query,
    })),
  });
}

describe('mapResponsiveAndCamera — Câmera, Touch Hover e Bounding Box de Rotas (CA-02, CA-03, CA-04)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shouldRecenterOnViewportResize ignora variação vertical de teclado virtual e reage à rotação/desktop', () => {
    // Simulação 360x800 -> 360x460 -> 360x800 (largura permanece 360)
    expect(shouldRecenterOnViewportResize(360, 360)).toBe(false);
    expect(shouldRecenterOnViewportResize(360, 360 + VIEWPORT_WIDTH_RESIZE_THRESHOLD - 1)).toBe(false);

    // Rotação e redimensionamento real de viewport
    expect(shouldRecenterOnViewportResize(360, 800)).toBe(true);
    expect(shouldRecenterOnViewportResize(800, 360)).toBe(true);
    expect(shouldRecenterOnViewportResize(1366, 360)).toBe(true);
    expect(shouldRecenterOnViewportResize(360, 1366)).toBe(true);
    expect(shouldRecenterOnViewportResize(360, 360 + VIEWPORT_WIDTH_RESIZE_THRESHOLD)).toBe(true);
  });

  it('shouldSuppressMapHover bloqueia em pointer coarse, hover none e cooldown pós-toque (< 1200ms)', () => {
    stubWindowMatchMedia({ '(pointer: coarse)': true, '(hover: none)': false });
    expect(shouldSuppressMapHover(0, 10_000)).toBe(true);

    stubWindowMatchMedia({ '(pointer: coarse)': false, '(hover: none)': true });
    expect(shouldSuppressMapHover(0, 10_000)).toBe(true);

    stubWindowMatchMedia({ '(pointer: coarse)': false, '(hover: none)': false });
    expect(shouldSuppressMapHover(0, 10_000)).toBe(false);
    expect(shouldSuppressMapHover(10_000, 10_500)).toBe(true);
    expect(shouldSuppressMapHover(10_000, 10_000 + TOUCH_HOVER_COOLDOWN_MS - 1)).toBe(true);
    expect(shouldSuppressMapHover(10_000, 10_000 + TOUCH_HOVER_COOLDOWN_MS)).toBe(false);
  });

  it('getRouteSafeViewportPadding devolve margens seguras para 360x800 e 1366x768', () => {
    expect(getRouteSafeViewportPadding(360)).toEqual({
      top: 196,
      right: 24,
      bottom: 240,
      left: 24,
    });
    expect(getRouteSafeViewportPadding(1366)).toEqual({
      top: 152,
      right: 60,
      bottom: 80,
      left: 420,
    });
  });

  it('computeRouteBoundingBox e computeRouteTransform mantêm 210, b6-odonto, lasp e 714 na área útil em 360x800 e 1366x768', () => {
    for (const staticCode of ['210', 'b6-odonto', 'lasp']) {
      expect(RAW_SPATIAL_DEFINITIONS.some((item) => item.code === staticCode)).toBe(true);
    }

    const spatialNodes = buildSpatialNodes([makeDynamicEnv714()]);
    const targetCodes = ['210', 'b6-odonto', 'lasp', '714'] as const;
    const targets = targetCodes.map((code) => {
      const found = spatialNodes.find((node) => node.code === code);
      expect(found).toBeDefined();
      return found!;
    });

    const viewports = [
      {
        label: 'mobile 360x800',
        width: 360,
        height: 800,
        safeX: [24, 336] as const,
        safeY: [196, 560] as const,
        headerBottom: 182,
        bottomObstacleTop: 576, // 800 - 28dvh (224px)
      },
      {
        label: 'desktop 1366x768',
        width: 1366,
        height: 768,
        safeX: [420, 1306] as const,
        safeY: [152, 688] as const,
        headerBottom: 136,
        bottomObstacleTop: 768,
      },
    ];

    const eps = 1e-6;
    for (const vp of viewports) {
      for (const node of targets) {
        const points = collectRoutePoints(node);
        expect(points.length).toBeGreaterThanOrEqual(2);
        const bbox = computeRouteBoundingBox(points);
        expect(bbox.minX).toBeLessThanOrEqual(node.targetX);
        expect(bbox.maxX).toBeGreaterThanOrEqual(node.targetX);
        expect(bbox.minY).toBeLessThanOrEqual(node.targetY);
        expect(bbox.maxY).toBeGreaterThanOrEqual(node.targetY);

        const transform = computeRouteTransform(node, vp.width, vp.height);
        expect(transform.scale).toBeGreaterThanOrEqual(MAP_CAMERA_CONFIG.minScale);
        expect(transform.scale).toBeLessThanOrEqual(MAP_CAMERA_CONFIG.maxRouteScale);

        for (const [wx, wy] of points) {
          const sx = transform.translateX + wx * transform.scale;
          const sy = transform.translateY + wy * transform.scale;
          expect(sx).toBeGreaterThanOrEqual(vp.safeX[0] - eps);
          expect(sx).toBeLessThanOrEqual(vp.safeX[1] + eps);
          expect(sy).toBeGreaterThanOrEqual(vp.safeY[0] - eps);
          expect(sy).toBeLessThanOrEqual(vp.safeY[1] + eps);
          expect(sy).toBeGreaterThan(vp.headerBottom);
          expect(sy).toBeLessThan(vp.bottomObstacleTop);
        }
      }
    }
  });

  it('collectRoutePoints usa Portaria como fallback quando routeWaypoints estiver vazio', () => {
    const emptyWaypointsTarget = { targetX: 1120, targetY: 540, routeWaypoints: [] };
    const points = collectRoutePoints(emptyWaypointsTarget);
    expect(points).toEqual([
      [MAP_CAMERA_CONFIG.mainEntrancePoint.x, MAP_CAMERA_CONFIG.mainEntrancePoint.y],
      [1120, 540],
    ]);

    const transform = computeRouteTransform(emptyWaypointsTarget, 360, 800);
    for (const [wx, wy] of points) {
      const sx = transform.translateX + wx * transform.scale;
      const sy = transform.translateY + wy * transform.scale;
      expect(sx).toBeGreaterThanOrEqual(24 - 1e-6);
      expect(sx).toBeLessThanOrEqual(336 + 1e-6);
      expect(sy).toBeGreaterThanOrEqual(196 - 1e-6);
      expect(sy).toBeLessThanOrEqual(560 + 1e-6);
    }
  });
});
