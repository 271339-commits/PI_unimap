import React from 'react';
import {
  CAMPUS_TREES,
  PEDESTRIAN_WALKWAYS,
  RING_ROAD_ARROWS,
  SECONDARY_ROADS,
} from '../../constants/mapConfig';

export const MapBaseTerrainLayer: React.FC = () => {
  return (
    <>
      {/* Fundo infinito */}
      <rect x="-4000" y="-4000" width="10000" height="10000" fill="url(#grid-pattern)" />

      {/* ÁREAS VERDES E TOPOGRAFIA DO CAMPUS UNIFIO */}
      <circle cx="1150" cy="750" r="445" fill="#072218" fillOpacity="0.45" />
      <circle
        cx="1150"
        cy="730"
        r="105"
        fill="#0b2b20"
        fillOpacity="0.65"
        stroke="#14532d"
        strokeWidth="2"
        strokeDasharray="5,5"
      />

      {/* Árvores estilizadas pelo campus */}
      <g fill="#14532d" opacity="0.55">
        {CAMPUS_TREES.map((tree, idx) => (
          <circle key={idx} cx={tree.cx} cy={tree.cy} r={tree.r} />
        ))}
      </g>

      {/* SISTEMA VIÁRIO: BR-153, ANEL CIRCULAR E ROTATÓRIAS */}
      <g>
        <path d="M 1450 1510 L 2100 1055" stroke="#064e3b" strokeWidth="54" strokeLinecap="round" />
        <path
          d="M 1450 1510 L 2100 1055"
          stroke="#10b981"
          strokeWidth="38"
          strokeLinecap="round"
          opacity="0.75"
        />
        <path d="M 1450 1510 L 2100 1055" stroke="#042f2e" strokeWidth="4" />
        <text
          transform="translate(1780, 1290) rotate(-35)"
          fill="#ecfdf5"
          fontSize="13"
          fontWeight="800"
          letterSpacing="2"
          textAnchor="middle"
        >
          RODOVIA BR-153
        </text>
      </g>

      {/* Vias Secundárias e Caminhos Externos */}
      <g stroke="#1e293b" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {SECONDARY_ROADS.map((road, idx) => (
          <path key={idx} d={road.d} strokeWidth={road.strokeWidth} />
        ))}
      </g>

      {/* ANEL VIÁRIO CIRCULAR PRINCIPAL */}
      <circle cx="1150" cy="750" r="505" fill="none" stroke="#1e293b" strokeWidth="24" />
      <circle
        cx="1150"
        cy="750"
        r="505"
        fill="none"
        stroke="#334155"
        strokeWidth="1.5"
        strokeDasharray="8,8"
      />
      <circle cx="1150" cy="750" r="462" fill="none" stroke="#1e293b" strokeWidth="24" />
      <circle
        cx="1150"
        cy="750"
        r="462"
        fill="none"
        stroke="#334155"
        strokeWidth="1.5"
        strokeDasharray="8,8"
      />

      {/* Setas Indicativas de Fluxo do Anel Viário */}
      <g fill="#64748b" fontSize="13" fontWeight="bold" textAnchor="middle">
        {RING_ROAD_ARROWS.map((arrow, idx) => (
          <text key={idx} transform={arrow.transform}>
            {arrow.symbol}
          </text>
        ))}
      </g>

      {/* ROTATÓRIA INTERNA E VIAS CONECTORAS */}
      <g>
        <path d="M 1340 1045 L 1435 1170" stroke="#1e293b" strokeWidth="20" strokeLinecap="round" />
        <path d="M 1385 1015 L 1480 1135" stroke="#1e293b" strokeWidth="20" strokeLinecap="round" />
        <circle cx="1310" cy="945" r="92" fill="#070b14" stroke="#1e293b" strokeWidth="24" />
        <circle
          cx="1310"
          cy="945"
          r="92"
          fill="#072218"
          fillOpacity="0.5"
          stroke="#334155"
          strokeWidth="1.5"
          strokeDasharray="6,6"
        />
        <circle cx="1465" cy="1170" r="42" fill="#070b14" stroke="#1e293b" strokeWidth="22" />
        <circle
          cx="1465"
          cy="1170"
          r="42"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.5"
          strokeDasharray="5,5"
        />
      </g>

      {/* Passarelas Internas de Pedestres */}
      <g stroke="#1e293b" strokeWidth="12" strokeDasharray="4,4" fill="none" opacity="0.85">
        {PEDESTRIAN_WALKWAYS.map((d, idx) => (
          <path key={idx} d={d} />
        ))}
      </g>

      {/* MARCADOR CENTRAL UNIFIO E PORTARIA PRINCIPAL */}
      <g id="central-pin" className="pointer-events-none">
        <circle cx="1150" cy="730" r="24" fill="#ef4444" fillOpacity="0.2" />
        <path
          d="M1150 700 C1138 700 1128 710 1128 722 C1128 738 1150 758 1150 758 C1150 758 1172 738 1172 722 C1172 710 1162 700 1150 700 Z"
          fill="#dc2626"
          stroke="#fca5a5"
          strokeWidth="1.5"
        />
        <circle cx="1150" cy="721" r="6" fill="#7f1d1d" />
        <text x="1182" y="720" fill="#f8fafc" fontSize="13" fontWeight="800" letterSpacing="0.5">
          UNIFIO - CENTRO
        </text>
        <text x="1182" y="737" fill="#cbd5e1" fontSize="12" fontWeight="700">
          UNIVERSITÁRIO DE OURINHOS
        </text>
      </g>

      {/* Portaria Principal (Sul/Sudeste - Acesso BR-153) */}
      <g id="main-entrance">
        <rect
          x="1520"
          y="1148"
          width="215"
          height="42"
          rx="8"
          fill="#0f172a"
          stroke="#38bdf8"
          strokeWidth="1.8"
          filter="url(#building-shadow)"
        />
        <text x="1627" y="1174" fill="#e2e8f0" fontSize="12" fontWeight="700" textAnchor="middle">
          🚪 Portaria Principal (BR-153)
        </text>
      </g>
    </>
  );
};
