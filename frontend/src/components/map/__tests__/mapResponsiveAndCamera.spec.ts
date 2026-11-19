import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAP_CAMERA_CONFIG } from '../../../constants/map/mapCameraAndUi';
import { buildSpatialNodes } from '../../../constants/spatial/buildSpatialNodes';
import type { EnvironmentMapPosition, EvaluatedEnvironmentDTO } from '../../../types/api';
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

function makeApiEnv(
  code: string, name: string, blockCode: string, blockName: string,
  mapPosition: EnvironmentMapPosition | null
): EvaluatedEnvironmentDTO {
  return {
    id: `env-${code}`, code, name, type: 'CLASSROOM', capacity: 45, isActive: true,
    block: { id: `blk-${blockCode}`, code: blockCode, name: blockName },
    floor: { id: `flr-${blockCode}-0`, level: 0, name: 'Térreo' },
    mapPosition, status: 'FREE', precedenceLevel: 6,
    currentOccupation: null, activeChange: null, activeImpediment: null, nextScheduledOccupation: null,
  };
}

function makeApiCampusTargets(): EvaluatedEnvironmentDTO[] {
  return [
    makeApiEnv('210', 'Sala de Aula 210', '2', 'Bloco 2 - Central 02', {
      originX: 1240, originY: 455, rotationDeg: 12, localX: 28, localY: 36,
      routeWaypoints: [[1465, 1170], [1362, 1030], [1245, 875], [1150, 730], [1205, 595]],
      shortLabel: '210', blockFilterKey: 'Bloco 2', walkTime: '~3 min', sector: 'Central 02 • Térreo',
    }),
    makeApiEnv('b6-odonto', 'Clínica Odontológica & Saúde', '6', 'Bloco 6 - Saúde & Odonto', {
      originX: 465, originY: 1245, rotationDeg: -35, localX: -64, localY: -8,
      routeWaypoints: [[1465, 1170], [1310, 1225], [1150, 1250], [970, 1215], [805, 1085], [535, 1275]],
      shortLabel: '601', blockFilterKey: 'Bloco 6', walkTime: '~6 min (via Av. Bloco 6)', sector: 'Setor Sudoeste Externo • Saúde',
    }),
    makeApiEnv('lasp', 'LASP • Laboratório de Solos', 'LASP', 'LASP - Laboratório de Solos', {
      originX: 830, originY: 265, rotationDeg: 0, localX: 0, localY: 8,
      routeWaypoints: [[1465, 1170], [1595, 985], [1655, 750], [1595, 515], [1440, 340], [1220, 250], [1000, 270], [860, 315]],
      shortLabel: 'LASP', blockFilterKey: 'LASP', walkTime: '~5 min (via Anel Viário)', sector: 'Anel Viário Noroeste',
    }),
    makeApiEnv('714', 'Sala Nova 714 | Central 07', '7', 'Bloco 7 - Central 07', null),
  ];
}

function stubWindowMatchMedia(matchesByQuery: Record<string, boolean>): void {
  vi.stubGlobal('window', {
    matchMedia: vi.fn((query: string) => ({ matches: Boolean(matchesByQuery[query]), media: query })),
  });
}

describe('mapResponsiveAndCamera — Câmera, Touch Hover e Bounding Box com mapPosition da API (CA-06)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shouldRecenterOnViewportResize ignora variação vertical de teclado virtual e reage à rotação/desktop', () => {
    expect(shouldRecenterOnViewportResize(360, 360)).toBe(false);
    expect(shouldRecenterOnViewportResize(360, 360 + VIEWPORT_WIDTH_RESIZE_THRESHOLD - 1)).toBe(false);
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
    expect(getRouteSafeViewportPadding(360)).toEqual({ top: 196, right: 24, bottom: 240, left: 24 });
    expect(getRouteSafeViewportPadding(1366)).toEqual({ top: 152, right: 60, bottom: 80, left: 420 });
  });

  it('computeRouteBoundingBox e computeRouteTransform mantêm 210, b6-odonto, lasp e 714 da API na área útil em 360x800 e 1366x768', () => {
    const spatialNodes = buildSpatialNodes(makeApiCampusTargets());
    expect(spatialNodes).toHaveLength(4);
    expect(spatialNodes.find((n) => n.code === 'b6-odonto')?.shortLabel).toBe('601');
    expect(spatialNodes.find((n) => n.code === 'lasp')?.shortLabel).toBe('LASP');

    const targets = (['210', 'b6-odonto', 'lasp', '714'] as const).map((code) => {
      const found = spatialNodes.find((node) => node.code === code);
      expect(found).toBeDefined();
      return found!;
    });

    const viewports = [
      { label: 'mobile 360x800', width: 360, height: 800, safeX: [24, 336] as const, safeY: [196, 560] as const, headerBottom: 182, bottomObstacleTop: 576 },
      { label: 'desktop 1366x768', width: 1366, height: 768, safeX: [420, 1306] as const, safeY: [152, 688] as const, headerBottom: 136, bottomObstacleTop: 768 },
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

  it('alteração dinâmica de mapPosition em b6-odonto e fallback de routeWaypoints vazio funcionam sem hardcode', () => {
    const shiftedOdonto = makeApiEnv('b6-odonto', 'Clínica Odonto', '6', 'Bloco 6', {
      originX: 520, originY: 1180, rotationDeg: 0, localX: 10, localY: 20,
      routeWaypoints: [[1465, 1170], [1000, 1200], [530, 1200]],
      shortLabel: 'ODT', blockFilterKey: 'Bloco 6', walkTime: '~4 min', sector: 'Ala Saúde Atualizada',
    });
    const [node] = buildSpatialNodes([shiftedOdonto]);
    expect(node.targetX).toBe(530);
    expect(node.targetY).toBe(1200);
    expect(collectRoutePoints(node)).toEqual([[1465, 1170], [1000, 1200], [530, 1200], [530, 1200]]);

    const emptyWaypointsTarget = { targetX: 1120, targetY: 540, routeWaypoints: [] };
    const points = collectRoutePoints(emptyWaypointsTarget);
    expect(points).toEqual([[MAP_CAMERA_CONFIG.mainEntrancePoint.x, MAP_CAMERA_CONFIG.mainEntrancePoint.y], [1120, 540]]);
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
