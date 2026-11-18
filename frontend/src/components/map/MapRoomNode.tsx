import React from 'react';
import {
  SpatialLandmarkInfo,
  STATUS_RING_COLORS,
} from '../../constants/mapConfig';

interface MapRoomNodeProps {
  node: SpatialLandmarkInfo;
  isSelected: boolean;
  isStudentTarget: boolean;
  isHovered: boolean;
  isVisible: boolean;
  onClick: (e: React.MouseEvent, code: string) => void;
  onMouseEnter: (code: string) => void;
  onMouseLeave: (code: string) => void;
}

export const MapRoomNode: React.FC<MapRoomNodeProps> = ({
  node,
  isSelected,
  isStudentTarget,
  isHovered,
  isVisible,
  onClick,
  onMouseEnter,
  onMouseLeave,
}) => {
  const [lx, ly] = node.localCenter;
  const [, , blockDeg] = node.blockOrigin;
  const hasTransfer = Boolean(node.evaluatedEnv?.activeChange);
  const ringColor = STATUS_RING_COLORS[node.status] ?? '#6b7280';

  return (
    <g
      id={`room-${node.code}`}
      transform={`translate(${lx}, ${ly})`}
      onClick={(e) => onClick(e, node.code)}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') onMouseEnter(node.code); }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') onMouseLeave(node.code); }}
      style={{
        opacity: isVisible ? 1 : 0.2,
        filter: isVisible ? 'none' : 'grayscale(85%)',
        transition: 'opacity 0.25s ease, filter 0.25s ease',
      }}
      className="room-element cursor-pointer group"
    >
      {/* Área de Toque/Clique ampliada invisível para facilitar uso mobile e mouse */}
      <circle cx={0} cy={0} r={28} fill="transparent" />

      {/* ONDINHAS (Ripples) saindo da bolinha quando está em foco ou é a sala da turma do aluno */}
      {(isSelected || isStudentTarget || isHovered) && (
        <>
          <circle
            cx={0}
            cy={0}
            r={18}
            fill="none"
            stroke={ringColor}
            strokeWidth={3}
            opacity={0.85}
          >
            <animate
              attributeName="r"
              from="16"
              to="36"
              dur="1.7s"
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              from="0.85"
              to="0"
              dur="1.7s"
              repeatCount="indefinite"
            />
          </circle>
          <circle
            cx={0}
            cy={0}
            r={18}
            fill="none"
            stroke={ringColor}
            strokeWidth={2}
            opacity={0.6}
          >
            <animate
              attributeName="r"
              from="16"
              to="36"
              dur="1.7s"
              begin="0.85s"
              repeatCount="indefinite"
            />
            <animate
              attributeName="opacity"
              from="0.65"
              to="0"
              dur="1.7s"
              begin="0.85s"
              repeatCount="indefinite"
            />
          </circle>
        </>
      )}

      {/* ANEL DA BOLINHA */}
      <circle
        cx={0}
        cy={0}
        r={isSelected || isHovered ? 18 : 16}
        fill="#f8fafc"
        stroke={ringColor}
        strokeWidth={isSelected || isHovered ? 6 : 5}
        style={{
          filter:
            isSelected || isHovered
              ? `drop-shadow(0 0 12px ${ringColor})`
              : 'drop-shadow(0 2px 4px rgba(0,0,0,0.45))',
          transition: 'all 0.2s ease',
        }}
      />

      {/* Rótulo do número da sala sempre na horizontal (contra-rotacionado em relação ao bloco) */}
      <g transform={`rotate(${-blockDeg})`} className="pointer-events-none">
        <text
          x={0}
          y={3.5}
          fill="#0f172a"
          fontSize="9.5"
          fontWeight="900"
          textAnchor="middle"
          letterSpacing="-0.3"
        >
          {node.shortLabel}
        </text>

        {/* Indicador de Transferência (⇄) no canto da bolinha */}
        {hasTransfer && (
          <g transform="translate(12, -13)">
            <circle
              cx={0}
              cy={0}
              r={6.5}
              fill="#f59e0b"
              stroke="#0f172a"
              strokeWidth={1.5}
            />
            <text
              x={0}
              y={3}
              fill="#0f172a"
              fontSize="8"
              fontWeight="900"
              textAnchor="middle"
            >
              ⇄
            </text>
          </g>
        )}

        {/* Etiqueta discreta "SUA AULA" sob a bolinha quando é a sala da turma do aluno */}
        {isStudentTarget && (
          <g transform="translate(0, 26)">
            <rect
              x={-28}
              y={-8}
              width={56}
              height={14}
              rx={7}
              fill="#0284c7"
              stroke="#38bdf8"
              strokeWidth={1}
            />
            <text
              x={0}
              y={1.5}
              fill="#ffffff"
              fontSize="7.5"
              fontWeight="900"
              textAnchor="middle"
            >
              SUA AULA
            </text>
          </g>
        )}
      </g>
    </g>
  );
};

