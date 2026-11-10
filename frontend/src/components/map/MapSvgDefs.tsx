import React from 'react';

export const MapSvgDefs: React.FC = () => {
  return (
    <defs>
      {/* Grade Arquitetônica */}
      <pattern
        id="grid-pattern"
        width="60"
        height="60"
        patternUnits="userSpaceOnUse"
      >
        <circle cx="30" cy="30" r="1.2" fill="#1e293b" opacity="0.55" />
        <path
          d="M 60 0 L 0 0 0 60"
          fill="none"
          stroke="#111c2d"
          strokeWidth="0.7"
          opacity="0.45"
        />
      </pattern>

      {/* Gradientes dos Retângulos dos Blocos */}
      <linearGradient id="grad-block-main" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#162235" />
        <stop offset="100%" stopColor="#0d1524" />
      </linearGradient>

      <linearGradient id="grad-block-tech" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#14253b" />
        <stop offset="100%" stopColor="#0b1626" />
      </linearGradient>

      <linearGradient
        id="grad-block-annex"
        x1="0%"
        y1="0%"
        x2="100%"
        y2="100%"
      >
        <stop offset="0%" stopColor="#2b2318" />
        <stop offset="100%" stopColor="#1c160f" />
      </linearGradient>

      <filter
        id="building-shadow"
        x="-15%"
        y="-15%"
        width="135%"
        height="135%"
      >
        <feDropShadow
          dx="0"
          dy="10"
          stdDeviation="12"
          floodColor="#000000"
          floodOpacity="0.65"
        />
      </filter>
    </defs>
  );
};

