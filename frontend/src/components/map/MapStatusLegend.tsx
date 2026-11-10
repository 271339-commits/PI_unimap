import React from 'react';
import { MAP_LEGEND_ITEMS } from '../../constants/mapConfig';

export const MapStatusLegend: React.FC = () => {
  return (
    <div className="fixed bottom-4 right-20 hidden lg:flex items-center gap-4 bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-[11px] text-slate-300 pointer-events-none z-20">
      {MAP_LEGEND_ITEMS.map((item) => (
        <div key={item.label} className="flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-full ${item.dotClass}`} />
          <span>{item.label}</span>
        </div>
      ))}
    </div>
  );
};

