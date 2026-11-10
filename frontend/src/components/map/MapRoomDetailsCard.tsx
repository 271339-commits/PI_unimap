import React from 'react';
import { ArrowRightLeft, Navigation, Sparkles, User, Users, X } from 'lucide-react';
import { SpatialLandmarkInfo } from '../../constants/mapConfig';
import { MapRoomChangesAccordion } from './MapRoomChangesAccordion';

interface MapRoomDetailsCardProps {
  selectedNode: SpatialLandmarkInfo | null;
  activeRouteTargetCode: string | null;
  isAdmin: boolean;
  releasingId: string | null;
  releaseFeedback: string | null;
  onClose: () => void;
  onFocusRoom: (code: string) => void;
  onTraceRoute: (code: string) => void;
  onClearRoute: (code: string) => void;
  onNavigateToOperation: (environmentId: string, scheduleId?: string) => void;
  onReleaseImpediment: (impedimentId: string, revertTransfers: boolean) => void;
}

export const MapRoomDetailsCard: React.FC<MapRoomDetailsCardProps> = ({
  selectedNode,
  activeRouteTargetCode,
  isAdmin,
  releasingId,
  releaseFeedback,
  onClose,
  onFocusRoom,
  onTraceRoute,
  onClearRoute,
  onNavigateToOperation,
  onReleaseImpediment,
}) => {
  const selectedEnv = selectedNode?.evaluatedEnv ?? null;

  return (
    <section
      id="room-card"
      aria-label="Detalhes do Ambiente Selecionado"
      className={`fixed bottom-4 md:bottom-6 left-4 md:left-6 w-[calc(100%-2rem)] md:w-96 z-40 transform transition-all duration-300 ease-out ${
        selectedNode
          ? 'translate-y-0 opacity-100 pointer-events-auto'
          : 'translate-y-32 opacity-0 pointer-events-none'
      }`}
    >
      {selectedNode && (
        <div className="bg-slate-900/95 backdrop-blur-2xl border border-slate-700/80 shadow-2xl rounded-2xl p-5 text-slate-200 max-h-[78vh] overflow-y-auto custom-scroll">
          <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="card-room-title" className="text-lg font-bold text-white tracking-tight">
                  {selectedNode.name}
                </h2>
                <span
                  id="card-room-badge"
                  style={{
                    borderColor: `${selectedNode.hexColor}66`,
                    backgroundColor: `${selectedNode.hexColor}22`,
                    color: selectedNode.hexColor,
                  }}
                  className="px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase border"
                >
                  {selectedNode.statusLabel}
                </span>
              </div>
              <p id="card-room-subtitle" className="text-xs text-slate-400 font-medium mt-0.5">
                {selectedNode.sector}
              </p>
            </div>

            <button
              id="card-close-btn"
              type="button"
              onClick={onClose}
              aria-label="Fechar detalhes da sala"
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-3 py-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <div className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Atividade / Disciplina:</span>
                <span id="card-subject" className="font-semibold text-slate-100 text-sm">
                  {selectedNode.subjectName}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0 mt-0.5">
                <User className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <span className="text-slate-400 block text-[11px]">Docente / Turma:</span>
                <span id="card-teacher" className="font-medium text-slate-200 block">
                  {selectedNode.professorName}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-sky-300 font-bold mt-0.5">
                  <Users className="w-3 h-3" aria-hidden="true" />
                  {selectedNode.classGroupName}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Horário</span>
                <span id="card-schedule" className="font-semibold text-slate-100 text-xs">
                  {selectedNode.scheduleLabel}
                </span>
              </div>
              <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400 block text-[10px]">Capacidade</span>
                <span id="card-capacity" className="font-semibold text-slate-100 text-xs">
                  {selectedNode.capacityLabel}
                </span>
              </div>
            </div>

            {selectedEnv && (selectedEnv.activeChange || selectedEnv.activeImpediment) && (
              <MapRoomChangesAccordion
                selectedEnv={selectedEnv}
                isAdmin={isAdmin}
                releasingId={releasingId}
                onFocusRoom={onFocusRoom}
                onReleaseImpediment={onReleaseImpediment}
              />
            )}

            {releaseFeedback && (
              <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                {releaseFeedback}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            {activeRouteTargetCode !== selectedNode.code ? (
              <button
                id="btn-route"
                type="button"
                onClick={() => onTraceRoute(selectedNode.code)}
                className="flex-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition active:scale-95"
              >
                <Navigation className="w-4 h-4" aria-hidden="true" />
                <span>Como Chegar (Desde a Portaria)</span>
              </button>
            ) : (
              <button
                id="btn-clear-route"
                type="button"
                onClick={() => onClearRoute(selectedNode.code)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-3 rounded-xl text-xs transition border border-slate-700"
              >
                Limpar Rota no Mapa
              </button>
            )}

            {selectedEnv && (
              <button
                type="button"
                onClick={() =>
                  onNavigateToOperation(selectedEnv.id, selectedEnv.currentOccupation?.scheduleId)
                }
                title="Registrar Impedimento ou Transferência para esta sala"
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-3 rounded-xl text-xs transition border border-slate-700 shrink-0"
              >
                <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {activeRouteTargetCode === selectedNode.code && (
            <div
              id="route-info-box"
              className="mt-2.5 p-2 bg-sky-950/50 border border-sky-800/40 rounded-lg text-[11px] text-sky-200 flex items-center justify-between"
            >
              <span id="route-desc-text">📍 Trajeto via Rotatória Interna / Anel Viário</span>
              <span id="route-time-text" className="font-bold text-sky-400">
                {selectedNode.walkTime}
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
