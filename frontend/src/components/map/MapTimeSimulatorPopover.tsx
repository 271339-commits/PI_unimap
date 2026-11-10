import React, { useId } from 'react';
import { CalendarClock, Play, Radio, RotateCcw } from 'lucide-react';
import { SIMULATION_PRESETS } from '../../constants/mapConfig';

interface MapTimeSimulatorPopoverProps {
  evaluatedDayOfWeekLabel?: string;
  evaluatedFormattedBR?: string;
  isFetching: boolean;
  simulatedAt: string | undefined;
  simDate: string;
  simTime: string;
  onChangeSimDate: (nextDate: string) => void;
  onChangeSimTime: (nextTime: string) => void;
  onResetToRealtime: () => void;
  onApplyPresetTime: (hhmm: string) => void;
  onClose: () => void;
}

export const MapTimeSimulatorPopover: React.FC<
  MapTimeSimulatorPopoverProps
> = ({
  evaluatedDayOfWeekLabel,
  evaluatedFormattedBR,
  isFetching,
  simulatedAt,
  simDate,
  simTime,
  onChangeSimDate,
  onChangeSimTime,
  onResetToRealtime,
  onApplyPresetTime,
  onClose,
}) => {
  const simDateId = useId();
  const simTimeId = useId();

  return (
    <div className="mt-2.5 p-3 rounded-xl bg-slate-950/95 border border-slate-800 text-xs space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-slate-300 font-semibold flex items-center gap-1.5">
          <CalendarClock className="w-4 h-4 text-sky-400" aria-hidden="true" />
          Avaliado em:{' '}
          <strong className="text-white">
            {evaluatedDayOfWeekLabel ?? '...'}, {evaluatedFormattedBR ?? '...'}
          </strong>
          {isFetching && (
            <Radio
              className="w-3.5 h-3.5 text-sky-400 animate-spin"
              aria-hidden="true"
            />
          )}
        </span>

        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-white text-[11px] font-bold"
        >
          Fechar ✕
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={onResetToRealtime}
          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition ${
            !simulatedAt
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          Agora (Tempo Real)
        </button>

        {SIMULATION_PRESETS.map((preset) => (
          <button
            key={preset.time}
            type="button"
            onClick={() => onApplyPresetTime(preset.time)}
            className={`${
              preset.hasPlayIcon ? 'inline-flex items-center gap-1 ' : ''
            }px-2.5 py-1.5 rounded-lg font-bold transition ${
              simulatedAt && simTime === preset.time
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {preset.hasPlayIcon && (
              <Play className="w-3 h-3" aria-hidden="true" />
            )}
            {preset.label}
          </button>
        ))}

        <label htmlFor={simDateId} className="sr-only">
          Data da simulação
        </label>
        <input
          id={simDateId}
          type="date"
          value={simDate}
          onChange={(e) => onChangeSimDate(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
        />

        <label htmlFor={simTimeId} className="sr-only">
          Horário da simulação
        </label>
        <input
          id={simTimeId}
          type="time"
          value={simTime}
          onChange={(e) => onChangeSimTime(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
        />
      </div>
    </div>
  );
};

