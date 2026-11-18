import React from 'react';
import { ArrowRightLeft, Unlock } from 'lucide-react';
import { EvaluatedEnvironmentDTO } from '../../types/api';
import { formatOperationalChangeNotice } from '../../utils/occupancyPresentation';

interface MapRoomChangesAccordionProps {
  selectedEnv: EvaluatedEnvironmentDTO;
  isAdmin: boolean;
  releasingId: string | null;
  onFocusRoom: (code: string) => void;
  onReleaseImpediment: (impedimentId: string, revertTransfers: boolean) => void;
}

export const MapRoomChangesAccordion: React.FC<
  MapRoomChangesAccordionProps
> = ({
  selectedEnv,
  isAdmin,
  releasingId,
  onFocusRoom,
  onReleaseImpediment,
}) => {
  return (
    <details
      open
      className="rounded-xl bg-amber-500/10 border border-amber-500/35 p-3 text-amber-100"
    >
      <summary className="cursor-pointer font-extrabold text-amber-300 flex items-center justify-between gap-2 min-h-[44px] text-xs select-none">
        <span className="inline-flex items-center gap-1.5">
          <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
          Alterações ↓
        </span>
        <span className="text-[10px] uppercase tracking-wider bg-amber-500/20 px-2 py-0.5 rounded-full">
          Ativa
        </span>
      </summary>

      <div className="mt-2.5 pt-2 border-t border-amber-500/20 space-y-2 text-[11px]">
        {selectedEnv.activeImpediment && (
          <div>
            <span className="text-amber-300 font-bold block">
              Motivo do Impedimento:
            </span>
            <span>{selectedEnv.activeImpediment.reason}</span>
          </div>
        )}

        {selectedEnv.activeChange && (
          <div className="space-y-1.5">
            <p className="font-semibold text-amber-100 leading-relaxed">
              {formatOperationalChangeNotice(selectedEnv.activeChange)}
            </p>
            <div className="flex items-center gap-2 pt-1">
              {selectedEnv.code ===
                selectedEnv.activeChange.originEnvironmentCode &&
              selectedEnv.activeChange.destinationEnvironmentCode ? (
                <button
                  type="button"
                  onClick={() =>
                    onFocusRoom(
                      selectedEnv.activeChange!.destinationEnvironmentCode!
                    )
                  }
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 py-2 rounded-lg bg-amber-400 text-slate-950 font-bold text-[11px] hover:bg-amber-300 transition"
                >
                  Ir para Sala de Destino (
                  {selectedEnv.activeChange.destinationEnvironmentCode}) →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    onFocusRoom(selectedEnv.activeChange!.originEnvironmentCode)
                  }
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 py-2 rounded-lg bg-slate-800 text-amber-300 border border-amber-500/40 font-bold text-[11px] hover:bg-slate-700 transition"
                >
                  ← Ver Sala de Origem (
                  {selectedEnv.activeChange.originEnvironmentCode})
                </button>
              )}
            </div>
          </div>
        )}

        {isAdmin && selectedEnv.activeImpediment && (
          <div className="pt-2 border-t border-amber-500/20 flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={releasingId === selectedEnv.activeImpediment.id}
              onClick={() =>
                onReleaseImpediment(selectedEnv.activeImpediment!.id, true)
              }
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-2 text-[11px] transition disabled:opacity-50"
            >
              <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
              Liberar e Reverter Aula
            </button>
          </div>
        )}
      </div>
    </details>
  );
};

