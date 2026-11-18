import React, { useCallback, useMemo, useState } from 'react';
import { EvaluatedEnvironmentDTO } from '../types/api';
import {
  buildSpatialNodes,
  CampusMap2DHandle,
  RAW_SPATIAL_DEFINITIONS,
  SpatialLandmarkInfo,
  toWorldCoords,
} from '../constants/mapConfig';
import { shouldSuppressMapHover } from './map/mapRouteAndTouchUtils';
import { HoveredRoomInfo, useMapPanZoom } from './map/useMapPanZoom';
import { MapSvgDefs } from './map/MapSvgDefs';
import { MapBaseTerrainLayer } from './map/MapBaseTerrainLayer';
import { MapBlocksLayer } from './map/MapBlocksLayer';
import { MapHoverTooltip } from './map/MapHoverTooltip';

export { buildSpatialNodes, RAW_SPATIAL_DEFINITIONS, toWorldCoords };
export type { CampusMap2DHandle, SpatialLandmarkInfo };

interface CampusMap2DProps {
  environments: EvaluatedEnvironmentDTO[];
  selectedRoomCode: string | null;
  onSelectRoom: (codeOrId: string, node: SpatialLandmarkInfo) => void;
  studentTargetRoomCode?: string | null;
  activeFilter: string;
  highlightedSearchCodes?: Set<string>;
  activeRouteTargetCode: string | null;
}

export const CampusMap2D = React.forwardRef<CampusMap2DHandle, CampusMap2DProps>(
  (
    {
      environments, selectedRoomCode, onSelectRoom,
      studentTargetRoomCode, activeFilter, highlightedSearchCodes, activeRouteTargetCode,
    },
    ref
  ) => {
    const [hoveredInfo, setHoveredInfo] = useState<HoveredRoomInfo | null>(null);

    const spatialNodes = useMemo(() => buildSpatialNodes(environments), [environments]);

    const nodeByCode = useMemo(() => {
      const m = new Map<string, SpatialLandmarkInfo>();
      for (const n of spatialNodes) {
        m.set(n.code, n);
      }
      return m;
    }, [spatialNodes]);

    const { containerRef, viewportRef, transformRef, lastTouchAtRef, focusNode } =
      useMapPanZoom({
        ref,
        spatialNodes,
        nodeByCode,
        activeFilter,
        setHoveredInfo,
      });

    const isNodeVisibleByFilter = useCallback(
      (node: SpatialLandmarkInfo): boolean => {
        if (
          highlightedSearchCodes &&
          highlightedSearchCodes.size > 0 &&
          !highlightedSearchCodes.has(node.code)
        ) {
          return false;
        }
        if (activeFilter === 'all') return true;
        if (activeFilter === 'OCCUPIED') return node.status === 'OCCUPIED';
        if (activeFilter === 'FREE') return node.status === 'FREE';
        if (activeFilter === 'BLOCKED')
          return node.status === 'BLOCKED' || node.status === 'UNUSABLE';
        return node.blockFilterKey === activeFilter;
      },
      [activeFilter, highlightedSearchCodes]
    );

    const handleRoomClick = useCallback(
      (e: React.MouseEvent, code: string) => {
        e.stopPropagation();
        if (transformRef.current.dragMoved) return;
        const node = nodeByCode.get(code);
        if (!node) return;
        setHoveredInfo(null);
        focusNode(code);
        onSelectRoom(code, node);
      },
      [focusNode, nodeByCode, onSelectRoom, transformRef]
    );

    const handleBolinhaMouseEnter = useCallback(
      (code: string) => {
        if (shouldSuppressMapHover(lastTouchAtRef.current)) {
          setHoveredInfo(null);
          return;
        }
        const node = nodeByCode.get(code);
        if (!node) return;
        const { translateX, translateY, scale } = transformRef.current;
        const screenX = translateX + node.targetX * scale;
        const screenY = translateY + node.targetY * scale;
        setHoveredInfo({ code, screenX, screenY });
      },
      [lastTouchAtRef, nodeByCode, transformRef]
    );

    const handleBolinhaMouseLeave = useCallback((code: string) => {
      setHoveredInfo((prev) => (prev?.code === code ? null : prev));
    }, []);

    const routeTargetNode = activeRouteTargetCode
      ? nodeByCode.get(activeRouteTargetCode) ??
        spatialNodes.find((n) => n.id === activeRouteTargetCode) ??
        null
      : null;

    const routePathD = useMemo(() => {
      if (!routeTargetNode) return '';
      const pts: Array<[number, number]> = [
        ...routeTargetNode.routeWaypoints,
        [routeTargetNode.targetX, routeTargetNode.targetY],
      ];
      return pts
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt[0]} ${pt[1]}`)
        .join(' ');
    }, [routeTargetNode]);

    const hoveredNode = hoveredInfo
      ? nodeByCode.get(hoveredInfo.code) ?? null
      : null;

    return (
      <div
        id="map-container"
        ref={containerRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing overflow-hidden touch-none select-none bg-[#070b14]"
      >
        <svg
          id="campus-svg"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <MapSvgDefs />

          {/* Grupo principal com Pan & Zoom */}
          <g id="map-viewport" ref={viewportRef}>
            <MapBaseTerrainLayer />

            <MapBlocksLayer
              nodeByCode={nodeByCode}
              selectedRoomCode={selectedRoomCode}
              studentTargetRoomCode={studentTargetRoomCode}
              hoveredCode={hoveredInfo?.code ?? null}
              isNodeVisibleByFilter={isNodeVisibleByFilter}
              onRoomClick={handleRoomClick}
              onRoomMouseEnter={handleBolinhaMouseEnter}
              onRoomMouseLeave={handleBolinhaMouseLeave}
            />

            {/* CAMINHO DA ROTA ANIMADA (DINÂMICO PELO ANEL E ROTATÓRIAS) */}
            <path
              id="svg-route-path"
              d={routePathD}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="route-animated pointer-events-none"
              opacity={routeTargetNode ? 1 : 0}
              filter="drop-shadow(0 0 10px rgba(56, 189, 248, 0.95))"
            />
          </g>
        </svg>

        {hoveredNode && hoveredInfo && (
          <MapHoverTooltip
            hoveredNode={hoveredNode}
            hoveredInfo={hoveredInfo}
            studentTargetRoomCode={studentTargetRoomCode}
          />
        )}
      </div>
    );
  }
);

CampusMap2D.displayName = 'CampusMap2D';
