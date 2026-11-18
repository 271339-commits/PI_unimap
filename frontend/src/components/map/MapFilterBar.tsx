import React, { useId } from 'react';
import { GraduationCap } from 'lucide-react';
import { OFFICIAL_CLASS_GROUPS } from '../../context/AuthContext';
import { FILTER_CHIPS } from '../../constants/mapConfig';

interface MapFilterBarProps {
  studentClassGroup: string;
  onSelectStudentTerm: (term: string) => void;
  activeFilter: string;
  onSelectFilter: (filterKey: string) => void;
}

export const MapFilterBar: React.FC<MapFilterBarProps> = ({
  studentClassGroup,
  onSelectStudentTerm,
  activeFilter,
  onSelectFilter,
}) => {
  const studentTurmaSelectId = useId();

  return (
    <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto no-scrollbar pb-0.5 text-xs">
      {/* Seletor Rápido de Turma integrado aos Chips */}
      <div className="inline-flex items-center gap-1.5 bg-sky-500/15 border border-sky-500/35 rounded-lg px-2.5 min-h-[44px] shrink-0">
        <GraduationCap
          className="w-3.5 h-3.5 text-sky-400 shrink-0"
          aria-hidden="true"
        />
        <label htmlFor={studentTurmaSelectId} className="sr-only">
          Selecionar Minha Turma de Engenharia de Software
        </label>
        <select
          id={studentTurmaSelectId}
          value={studentClassGroup}
          onChange={(e) => onSelectStudentTerm(e.target.value)}
          className="bg-transparent text-sky-300 font-bold text-xs min-h-[44px] focus:outline-none cursor-pointer"
        >
          {OFFICIAL_CLASS_GROUPS.map((turma) => (
            <option
              key={turma}
              value={turma}
              className="bg-slate-900 text-slate-100"
            >
              {turma}
            </option>
          ))}
        </select>
      </div>

      {FILTER_CHIPS.map((chip) => {
        const isActive = activeFilter === chip.key;
        return (
          <button
            key={chip.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelectFilter(chip.key)}
            className={`min-h-[44px] px-3 py-2 rounded-lg font-medium transition whitespace-nowrap flex items-center gap-1.5 shrink-0 ${
              isActive
                ? 'bg-sky-500 text-slate-950 font-bold shadow-sm'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700/70 border border-slate-700/50'
            }`}
          >
            {chip.dotClass && (
              <span
                className={`w-2 h-2 rounded-full ${chip.dotClass}`}
                aria-hidden="true"
              />
            )}
            {chip.label}
          </button>
        );
      })}
    </div>
  );
};

