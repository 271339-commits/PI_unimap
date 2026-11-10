import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Navigation,
} from 'lucide-react';
import { StudentSmartGuideInfo } from './useMapSearchAndGuide';

interface MapStudentGuideCardProps {
  studentSmartGuide: StudentSmartGuideInfo;
  studentClassGroup: string;
  onFocusRoom: (code: string) => void;
  onTraceRouteToRoom: (code: string) => void;
}

export const MapStudentGuideCard: React.FC<MapStudentGuideCardProps> = ({
  studentSmartGuide,
  studentClassGroup,
  onFocusRoom,
  onTraceRouteToRoom,
}) => {
  const [isStudentToastMinimized, setIsStudentToastMinimized] =
    useState<boolean>(false);

  return (
    <aside
      aria-label="Aviso de Aula da Sua Turma"
      className="fixed top-28 right-4 md:right-6 z-30 w-80 max-w-[calc(100vw-2rem)] pointer-events-auto"
    >
      <div className="bg-slate-900/90 backdrop-blur-xl border border-sky-500/40 shadow-2xl rounded-2xl p-3.5 text-xs text-slate-200">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-ping" />
            <span className="font-extrabold text-sky-300 uppercase tracking-wider text-[10px]">
              {studentSmartGuide.mode === 'HAPPENING_NOW'
                ? `Aula Agora • ${studentClassGroup}`
                : `Próxima Aula • ${studentClassGroup}`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsStudentToastMinimized((prev) => !prev)}
            aria-label={
              isStudentToastMinimized
                ? 'Expandir aviso de aula'
                : 'Minimizar aviso de aula'
            }
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            {isStudentToastMinimized ? (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {!isStudentToastMinimized && (
          <div className="mt-2 space-y-2">
            <div>
              <div className="font-bold text-white text-sm leading-snug">
                {studentSmartGuide.subjectName}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {studentSmartGuide.professorName} •{' '}
                <span className="text-sky-300 font-semibold">
                  {studentSmartGuide.startTime} - {studentSmartGuide.endTime}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between bg-slate-950/70 border border-slate-800 rounded-xl px-2.5 py-2">
              <div>
                <span className="text-[10px] text-slate-400 block">
                  Localização confirmada:
                </span>
                <span className="font-extrabold text-emerald-300 text-xs">
                  {studentSmartGuide.environment.name} (
                  {studentSmartGuide.environment.block.name})
                </span>
              </div>
              <span className="text-[10px] font-bold text-slate-400">
                {studentSmartGuide.environment.floor.name}
              </span>
            </div>

            {studentSmartGuide.isTransferred && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-500/40 px-2.5 py-1.5 text-[11px] text-amber-200 font-semibold flex items-start gap-1.5">
                <AlertTriangle
                  className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Transferida da Sala {studentSmartGuide.originRoomCode} para a{' '}
                  <strong>Sala {studentSmartGuide.environment.code}</strong>!
                </span>
              </div>
            )}

            <div className="flex items-center gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => onFocusRoom(studentSmartGuide.environment.code)}
                className="flex-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold py-2 px-2.5 rounded-xl text-[11px] flex items-center justify-center gap-1.5 transition"
              >
                <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                Focar Sala {studentSmartGuide.environment.code}
              </button>
              <button
                type="button"
                onClick={() =>
                  onTraceRouteToRoom(studentSmartGuide.environment.code)
                }
                className="bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 font-bold py-2 px-2.5 rounded-xl text-[11px] flex items-center justify-center gap-1 transition"
              >
                <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                Rota
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

