import React from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Clock,
  GraduationCap,
  Layers,
  User,
  Users,
} from 'lucide-react';
import { SpatialLandmarkInfo } from '../../constants/mapConfig';
import { formatOperationalChangeNotice } from '../../utils/occupancyPresentation';
import { HoveredRoomInfo } from './useMapPanZoom';

interface MapHoverTooltipProps {
  hoveredNode: SpatialLandmarkInfo;
  hoveredInfo: HoveredRoomInfo;
  studentTargetRoomCode?: string | null;
}

export const MapHoverTooltip: React.FC<MapHoverTooltipProps> = ({
  hoveredNode,
  hoveredInfo,
  studentTargetRoomCode,
}) => {
  return (
    <div
      role="tooltip"
      style={{
        left: `${Math.min(
          Math.max(hoveredInfo.screenX, 150),
          window.innerWidth - 150
        )}px`,
        top: `${Math.max(hoveredInfo.screenY - 22, 80)}px`,
      }}
      className="map-hover-tooltip fixed -translate-x-1/2 -translate-y-full z-50 w-72 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-700/90 p-3.5 shadow-2xl text-xs text-slate-200 pointer-events-none transition-all duration-150"
    >
      <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
        <div>
          <div className="font-extrabold text-white text-sm leading-tight">
            {hoveredNode.name}
          </div>
          <div className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-0.5">
            <Layers className="w-3 h-3 text-sky-400" aria-hidden="true" />
            <span>{hoveredNode.sector}</span>
          </div>
        </div>

        <span
          style={{
            backgroundColor: `${hoveredNode.hexColor}25`,
            borderColor: `${hoveredNode.hexColor}66`,
            color: hoveredNode.hexColor,
          }}
          className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border shrink-0"
        >
          {hoveredNode.statusLabel}
        </span>
      </div>

      <div className="pt-2 space-y-1.5">
        <div className="font-bold text-sky-300 leading-snug">
          {hoveredNode.subjectName}
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1 font-semibold">
            <Users className="w-3 h-3 text-slate-400" aria-hidden="true" />
            {hoveredNode.classGroupName}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-emerald-300 font-bold">
            <Clock className="w-3 h-3" aria-hidden="true" />
            {hoveredNode.scheduleLabel}
          </span>
        </div>

        <div className="text-[11px] text-slate-400 flex items-center gap-1">
          <User className="w-3 h-3 text-slate-500" aria-hidden="true" />
          <span>{hoveredNode.professorName}</span>
        </div>

        {hoveredNode.evaluatedEnv?.activeChange && (
          <div className="mt-1 rounded-xl bg-amber-500/15 border border-amber-500/40 p-2 text-[10px] text-amber-200 font-semibold flex items-start gap-1.5">
            <ArrowRightLeft
              className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>
              {formatOperationalChangeNotice(
                hoveredNode.evaluatedEnv.activeChange
              )}
            </span>
          </div>
        )}

        {hoveredNode.evaluatedEnv?.activeImpediment &&
          !hoveredNode.evaluatedEnv?.activeChange && (
            <div className="mt-1 rounded-xl bg-amber-500/15 border border-amber-500/40 p-2 text-[10px] text-amber-200 font-semibold flex items-start gap-1.5">
              <AlertTriangle
                className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Impedido: {hoveredNode.evaluatedEnv.activeImpediment.reason}
              </span>
            </div>
          )}

        {studentTargetRoomCode === hoveredNode.code && (
          <div className="pt-1 flex items-center gap-1 text-[10px] font-extrabold text-sky-400">
            <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Esta é a sala da sua turma agora!</span>
          </div>
        )}

        <div className="pt-1 text-[10px] text-slate-500 text-right font-semibold">
          Clique na bolinha para fixar detalhes →
        </div>
      </div>
    </div>
  );
};

