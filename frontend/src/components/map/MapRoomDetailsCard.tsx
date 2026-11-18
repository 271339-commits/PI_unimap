import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { SpatialLandmarkInfo } from '../../constants/mapConfig';
import { MapRoomDetailsContent } from './MapRoomDetailsContent';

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
  selectedNode, activeRouteTargetCode, isAdmin, releasingId, releaseFeedback,
  onClose, onFocusRoom, onTraceRoute, onClearRoute, onNavigateToOperation, onReleaseImpediment,
}) => {
  const [isMobileExpanded, setIsMobileExpanded] = useState(false);
  const hasActiveRoute = Boolean(selectedNode && activeRouteTargetCode === selectedNode.code);

  useEffect(() => {
    setIsMobileExpanded(false);
  }, [selectedNode?.code, activeRouteTargetCode]);

  const mobileMaxHeightClass = isMobileExpanded
    ? 'max-h-[76dvh]'
    : hasActiveRoute
      ? 'max-h-[28dvh]'
      : 'max-h-[46dvh]';

  return (
    <section
      id="room-card"
      aria-label="Detalhes do Ambiente Selecionado"
      aria-hidden={!selectedNode}
      className={`fixed inset-x-0 bottom-0 w-full md:inset-x-auto md:bottom-6 md:left-6 md:w-96 z-40 transform transition-all duration-300 ease-out ${
        selectedNode ? 'translate-y-0 opacity-100 pointer-events-auto' : 'translate-y-32 opacity-0 pointer-events-none'
      }`}
    >
      {selectedNode && (
        <div
          className={`bg-slate-900/95 backdrop-blur-2xl border border-slate-700/80 shadow-2xl rounded-t-3xl md:rounded-2xl text-slate-200 flex flex-col overflow-hidden ${mobileMaxHeightClass} md:max-h-[78dvh] transition-[max-height] duration-300 ease-out`}
        >
          <div className="flex justify-center pt-2.5 pb-1 md:hidden shrink-0" aria-hidden="true">
            <span className="w-10 h-1 rounded-full bg-slate-600/80" />
          </div>

          <div className="flex items-start justify-between gap-2 px-4 pt-1 pb-3 md:px-5 md:pt-5 md:pb-3.5 border-b border-slate-800 shrink-0">
            <div className="min-w-0">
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

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setIsMobileExpanded((prev) => !prev)}
                aria-expanded={isMobileExpanded}
                aria-label={isMobileExpanded ? 'Recolher detalhes da sala' : 'Expandir detalhes da sala'}
                className="md:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-slate-300 hover:text-white rounded-xl hover:bg-slate-800 transition"
              >
                {isMobileExpanded ? <ChevronDown className="w-5 h-5" aria-hidden="true" /> : <ChevronUp className="w-5 h-5" aria-hidden="true" />}
              </button>

              <button
                id="card-close-btn"
                type="button"
                onClick={onClose}
                aria-label="Fechar detalhes da sala"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scroll px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-5 md:pb-5">
            <MapRoomDetailsContent
              selectedNode={selectedNode} activeRouteTargetCode={activeRouteTargetCode}
              isAdmin={isAdmin} releasingId={releasingId} releaseFeedback={releaseFeedback}
              onFocusRoom={onFocusRoom} onTraceRoute={onTraceRoute} onClearRoute={onClearRoute}
              onNavigateToOperation={onNavigateToOperation} onReleaseImpediment={onReleaseImpediment}
            />
          </div>
        </div>
      )}
    </section>
  );
};
