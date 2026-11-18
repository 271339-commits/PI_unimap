import React from 'react';

interface MapZoomControlsProps {
  hasSelectedRoom?: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
}

export const MapZoomControls: React.FC<MapZoomControlsProps> = ({
  hasSelectedRoom = false,
  onZoomIn,
  onZoomOut,
  onRecenter,
}) => {
  return (
    <aside
      aria-label="Controles de Zoom do Mapa"
      className={`fixed right-3 md:right-6 bottom-4 md:bottom-8 ${
        hasSelectedRoom ? 'hidden md:flex' : 'flex'
      } flex-col gap-2 z-30 pointer-events-auto`}
    >
      <button
        id="btn-zoom-in"
        type="button"
        onClick={onZoomIn}
        title="Aproximar Zoom"
        aria-label="Aproximar Zoom"
        className="w-11 h-11 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 text-slate-200 hover:text-white hover:bg-slate-800 shadow-xl flex items-center justify-center transition active:scale-95"
      >
        <svg
          aria-hidden="true"
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
            d="M12 6v12m6-6H6"
          />
        </svg>
      </button>

      <button
        id="btn-zoom-out"
        type="button"
        onClick={onZoomOut}
        title="Afastar Zoom"
        aria-label="Afastar Zoom"
        className="w-11 h-11 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 text-slate-200 hover:text-white hover:bg-slate-800 shadow-xl flex items-center justify-center transition active:scale-95"
      >
        <svg
          aria-hidden="true"
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.2"
            d="M18 12H6"
          />
        </svg>
      </button>

      <button
        id="btn-recenter"
        type="button"
        onClick={onRecenter}
        title="Centralizar Campus UNIFIO"
        aria-label="Centralizar Campus UNIFIO"
        className="w-11 h-11 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 text-sky-400 hover:text-sky-300 hover:bg-slate-800 shadow-xl flex items-center justify-center transition active:scale-95"
      >
        <svg
          aria-hidden="true"
          className="w-5 h-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      </button>
    </aside>
  );
};

