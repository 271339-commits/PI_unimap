import React, { useEffect, useId, useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import { MAP_LEGEND_ITEMS } from '../../constants/mapConfig';

interface MapStatusLegendProps {
  hasSelectedRoom?: boolean;
}

export const MapStatusLegend: React.FC<MapStatusLegendProps> = ({
  hasSelectedRoom = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const popoverId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <div className="fixed bottom-4 right-20 hidden lg:flex items-center gap-4 bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-[11px] text-slate-300 pointer-events-none z-20">
        {MAP_LEGEND_ITEMS.map((item) => (
          <div key={item.label} className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${item.dotClass}`} aria-hidden="true" />
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      <div
        ref={containerRef}
        className={`fixed bottom-4 left-3 md:left-auto md:right-20 md:bottom-8 z-30 pointer-events-auto ${
          hasSelectedRoom ? 'hidden md:block lg:hidden' : 'lg:hidden'
        }`}
      >
        {isOpen && (
          <div
            id={popoverId}
            role="region"
            aria-label="Legenda de status do mapa"
            className="absolute left-0 md:left-auto md:right-0 bottom-full mb-2 w-64 max-w-[calc(100vw-5.5rem)] bg-slate-900/95 backdrop-blur-xl border border-slate-700/80 shadow-2xl rounded-2xl p-3 text-slate-200"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 mb-2 border-b border-slate-800">
              <span className="text-xs font-extrabold text-white tracking-tight">Legenda do Mapa</span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Fechar legenda de status"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <ul role="list" className="space-y-2 text-xs text-slate-200">
              {MAP_LEGEND_ITEMS.map((item) => (
                <li key={item.label} className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.dotClass}`} aria-hidden="true" />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-controls={popoverId}
          aria-label={isOpen ? 'Ocultar legenda de status' : 'Mostrar legenda de status'}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl bg-slate-900/90 backdrop-blur-md border border-slate-700/80 text-slate-200 hover:text-white hover:bg-slate-800 shadow-xl text-xs font-bold transition active:scale-95"
        >
          <Info className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
          <span>Legenda</span>
        </button>
      </div>
    </>
  );
};

