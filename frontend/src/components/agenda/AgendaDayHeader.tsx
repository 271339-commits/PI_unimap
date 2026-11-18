import React from 'react';
import { Calendar } from 'lucide-react';
import { AGENDA_WEEKDAYS } from './agendaConstants';

interface AgendaDayHeaderProps {
  selectedDay: number;
  onSelectDay: (dayValue: number) => void;
}

export const AgendaDayHeader: React.FC<AgendaDayHeaderProps> = ({
  selectedDay,
  onSelectDay,
}) => {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div>
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-600" aria-hidden="true" />
          Minha Agenda Acadêmica — Engenharia de Software
        </h2>
        <p className="text-xs text-slate-600 mt-0.5">
          Consulte aulas por turma ou professor com sinalização automática de
          transferências e cancelamentos vigentes.
        </p>
      </div>

      <div
        role="group"
        aria-label="Selecionar dia da semana"
        className="flex flex-wrap gap-1.5 bg-slate-100 p-1.5 rounded-xl"
      >
        {AGENDA_WEEKDAYS.map((day) => (
          <button
            key={day.value}
            type="button"
            onClick={() => onSelectDay(day.value)}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${
              selectedDay === day.value
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            {day.label}
          </button>
        ))}
      </div>
    </div>
  );
};
