import React from 'react';
import {
  BLOCO_4_ANNEXES,
  CAMPUS_BLOCKS_CONFIG,
  CampusBlockSvgConfig,
  NORTHWEST_ANNEXES,
  SpatialLandmarkInfo,
} from '../../constants/mapConfig';
import { MapRoomNode } from './MapRoomNode';

interface MapBlocksLayerProps {
  nodeByCode: Map<string, SpatialLandmarkInfo>;
  selectedRoomCode: string | null;
  studentTargetRoomCode?: string | null;
  hoveredCode: string | null;
  isNodeVisibleByFilter: (node: SpatialLandmarkInfo) => boolean;
  onRoomClick: (e: React.MouseEvent, code: string) => void;
  onRoomMouseEnter: (code: string) => void;
  onRoomMouseLeave: (code: string) => void;
}

function matchesBlockOrigin(
  a: readonly [number, number, number],
  b: readonly [number, number, number]
): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

function matchesConfiguredBlock(
  node: SpatialLandmarkInfo,
  block: CampusBlockSvgConfig
): boolean {
  return (
    node.blockFilterKey === block.blockFilterKey &&
    matchesBlockOrigin(node.blockOrigin, block.origin)
  );
}

export const MapBlocksLayer: React.FC<MapBlocksLayerProps> = ({
  nodeByCode,
  selectedRoomCode,
  studentTargetRoomCode,
  hoveredCode,
  isNodeVisibleByFilter,
  onRoomClick,
  onRoomMouseEnter,
  onRoomMouseLeave,
}) => {
  const allNodes = Array.from(nodeByCode.values());
  const dynamicBlockNodes = allNodes.filter(
    (node) =>
      !CAMPUS_BLOCKS_CONFIG.some((block) => matchesConfiguredBlock(node, block))
  );

  const renderNode = (node: SpatialLandmarkInfo) => (
    <MapRoomNode
      key={node.code}
      node={node}
      isSelected={
        selectedRoomCode === node.code || selectedRoomCode === node.id
      }
      isStudentTarget={studentTargetRoomCode === node.code}
      isHovered={hoveredCode === node.code}
      isVisible={isNodeVisibleByFilter(node)}
      onClick={onRoomClick}
      onMouseEnter={onRoomMouseEnter}
      onMouseLeave={onRoomMouseLeave}
    />
  );

  return (
    <>
      {/* Quadrados Auxiliares entre Bloco 2 e Bloco 3 */}
      <rect
        x="1112" y="472" width="32" height="32" rx="6"
        fill="#162235" stroke="#334155" strokeWidth="1.5"
        transform="rotate(-8 1128 488)"
      />
      <rect
        x="885" y="555" width="90" height="38" rx="8"
        fill="#162235" stroke="#334155" strokeWidth="1.5"
        transform="rotate(34 930 574)" filter="url(#building-shadow)"
      />

      {/* Três anexos menores abaixo do Bloco 4 */}
      <g fill="#162235" stroke="#334155" strokeWidth="1.5" opacity="0.9">
        {BLOCO_4_ANNEXES.map((annex, idx) => (
          <rect
            key={idx} x={annex.x} y={annex.y} width={annex.width}
            height={annex.height} rx={annex.rx} transform={annex.transform}
          />
        ))}
      </g>

      {/* Anexos Noroeste próximos ao LASP */}
      <g fill="#141e30" stroke="#26354d" strokeWidth="1.5" opacity="0.85">
        {NORTHWEST_ANNEXES.map((annex, idx) => (
          <rect
            key={idx} x={annex.x} y={annex.y} width={annex.width}
            height={annex.height} rx={annex.rx} transform={annex.transform}
          />
        ))}
      </g>

      {/* Blocos Principais do Campus (Blocos 1 a 7, Giovanelli e LASP) */}
      {CAMPUS_BLOCKS_CONFIG.map((block) => {
        const blockNodes = allNodes.filter((node) =>
          matchesConfiguredBlock(node, block)
        );
        return (
          <g
            key={block.id} id={block.id}
            transform={block.transform} filter="url(#building-shadow)"
          >
            {block.annex && (
              <rect
                x={block.annex.rect.x} y={block.annex.rect.y}
                width={block.annex.rect.width} height={block.annex.rect.height}
                rx={block.annex.rect.rx} fill={block.annex.rect.fill}
                stroke={block.annex.rect.stroke} strokeWidth={block.annex.rect.strokeWidth}
              />
            )}

            <rect
              x={block.rect.x} y={block.rect.y}
              width={block.rect.width} height={block.rect.height}
              rx={block.rect.rx} fill={block.rect.fill}
              stroke={block.rect.stroke} strokeWidth={block.rect.strokeWidth}
            />

            {block.corridorLine && (
              <line
                x1={block.corridorLine.x1} y1={block.corridorLine.y1}
                x2={block.corridorLine.x2} y2={block.corridorLine.y2}
                stroke="#334155" strokeWidth="1.2"
                strokeDasharray="4,4" opacity="0.6"
              />
            )}

            <text
              x={block.label.x} y={block.label.y} fill={block.label.fill}
              fontSize={block.label.fontSize} fontWeight="800"
              letterSpacing={block.label.letterSpacing} textAnchor="middle"
            >
              {block.label.text}
            </text>

            {blockNodes.map(renderNode)}
          </g>
        );
      })}

      {/* Blocos inéditos ou nós com blockOrigin customizado vindo da API */}
      {dynamicBlockNodes.length > 0 && (
        <g id="group-dynamic-blocks">
          {dynamicBlockNodes.map((node) => {
            const [bx, by, deg] = node.blockOrigin;
            return (
              <g
                key={node.code}
                transform={`translate(${bx}, ${by}) rotate(${deg})`}
              >
                {renderNode(node)}
              </g>
            );
          })}
        </g>
      )}
    </>
  );
};
