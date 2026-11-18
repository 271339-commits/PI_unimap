import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  MapPin,
  User,
  Users,
} from 'lucide-react';
import type { AgendaItemDTO } from '../../types/api';

interface AgendaTimeSlotSectionProps {
  slotLabel: string;
  items: AgendaItemDTO[];
  onInspectRoomInMap: (roomCode: string) => void;
}

export const AgendaTimeSlotSection: React.FC<AgendaTimeSlotSectionProps> = ({
  slotLabel,
  items,
  onInspectRoomInMap,
}) => {
  return (
    <section className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-blue-400" aria-hidden="true" />
          <h3 className="text-sm font-extrabold">
            Faixa de Horário Oficial UNIFIO: {slotLabel}
          </h3>
        </div>
        <span className="text-xs text-slate-300">
          {items.length}{' '}
          {items.length === 1 ? 'turma alocada' : 'turmas alocadas'}
        </span>
      </div>

      <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        {items.map((item) => {
          const isTransferred = item.operationalStatus === 'TRANSFERRED';
          const isCancelled = item.operationalStatus === 'CANCELLED';

          return (
            <article
              key={item.id}
              className={`rounded-xl p-4 border-2 flex flex-col justify-between transition-all ${
                isTransferred
                  ? 'bg-blue-50/60 border-amber-400 shadow-sm'
                  : isCancelled
                    ? 'bg-red-50/50 border-red-300'
                    : 'bg-slate-50/70 border-slate-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900 text-white px-2.5 py-1 text-xs font-bold">
                    <Users className="w-3.5 h-3.5" aria-hidden="true" />
                    {item.lesson.classGroup.name}
                  </span>

                  {isTransferred ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 px-2.5 py-0.5 text-[11px] font-extrabold">
                      Sala Transferida
                    </span>
                  ) : isCancelled ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-600 text-white px-2.5 py-0.5 text-[11px] font-extrabold">
                      Aula Cancelada
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[11px] font-bold">
                      Grade Normal
                    </span>
                  )}
                </div>

                <div>
                  <div className="text-[11px] font-bold text-slate-500 uppercase">
                    {item.lesson.subject.code}
                  </div>
                  <h4 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                    <BookOpen
                      className="w-4 h-4 text-blue-600 shrink-0"
                      aria-hidden="true"
                    />
                    {item.lesson.subject.name}
                  </h4>
                  <p className="text-xs text-slate-700 font-medium flex items-center gap-1.5 mt-1">
                    <User
                      className="w-3.5 h-3.5 text-slate-400"
                      aria-hidden="true"
                    />
                    {item.lesson.professor.name}
                  </p>
                </div>

                {/* Indicação de Sala Planejada vs Sala Efetiva */}
                <div className="rounded-xl bg-white p-3 border border-slate-200 text-xs space-y-1.5">
                  {isTransferred ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500 line-through">
                          Origem: Sala {item.plannedEnvironment.code}
                        </span>
                        <ArrowRight
                          className="w-3.5 h-3.5 text-amber-600"
                          aria-hidden="true"
                        />
                        <span className="font-black text-blue-700 text-sm">
                          Destino: Sala {item.effectiveEnvironment.code}
                        </span>
                      </div>
                      {item.activeChange && (
                        <p className="text-[11px] font-semibold text-amber-900 bg-amber-50 px-2 py-1 rounded border border-amber-200">
                          Motivo: {item.activeChange.reason}
                        </p>
                      )}
                    </>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 font-medium">
                        Ambiente Alocado:
                      </span>
                      <span className="font-black text-slate-900 text-sm">
                        {item.effectiveEnvironment.name}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-2.5 border-t border-slate-200/80 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    onInspectRoomInMap(item.effectiveEnvironment.code)
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-900"
                >
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  Localizar Sala {item.effectiveEnvironment.code} no Mapa
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
