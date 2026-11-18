import React from 'react';
import { SpatialLandmarkInfo } from '../../constants/mapConfig';

interface MapSearchDropdownProps {
  searchTerm: string;
  results: SpatialLandmarkInfo[];
  onSelectResult: (code: string) => void;
}

export const MapSearchDropdown: React.FC<MapSearchDropdownProps> = ({
  searchTerm,
  results,
  onSelectResult,
}) => {
  return (
    <div
      id="search-results-dropdown"
      className="mt-2 pt-2 border-t border-slate-800 max-h-[40dvh] sm:max-h-72 overflow-y-auto custom-scroll space-y-1"
    >
      {results.length === 0 ? (
        <div className="p-3 text-xs text-slate-400 text-center">
          Nenhum ambiente, professor ou turma encontrado para &ldquo;
          <strong className="text-white">{searchTerm}</strong>&rdquo;
        </div>
      ) : (
        results.map((node) => {
          const isBusy = node.status === 'OCCUPIED';
          const isBlocked =
            node.status === 'BLOCKED' || node.status === 'UNUSABLE';
          return (
            <button
              key={node.code}
              type="button"
              onClick={() => onSelectResult(node.code)}
              className="w-full min-h-[44px] text-left p-2.5 rounded-xl hover:bg-slate-800/90 cursor-pointer flex items-center justify-between gap-2 transition"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  style={{ backgroundColor: node.hexColor }}
                  className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                />
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span>{node.name}</span>
                    <span className="text-[10px] font-semibold text-sky-400">
                      ({node.sector})
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 font-medium line-clamp-1">
                    {node.subjectName}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {node.professorName} • {node.classGroupName}
                  </div>
                </div>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                    isBlocked
                      ? 'bg-amber-500/15 text-amber-300'
                      : isBusy
                        ? 'bg-sky-500/15 text-sky-300'
                        : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {node.statusLabel}
                </span>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
};

