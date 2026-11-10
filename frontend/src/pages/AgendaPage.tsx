import React, { useId, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  MapPin,
  Search,
  User,
  Users,
} from 'lucide-react';
import { fetchAcademicCatalog, fetchSchedulesAgenda } from '../services/api';
import { AgendaItemDTO } from '../types/api';

interface AgendaPageProps {
  simulatedAt: string | undefined;
  onInspectRoomInMap: (roomCode: string) => void;
}

const WEEKDAYS = [
  { value: 1, label: 'Segunda-feira' },
  { value: 2, label: 'Terça-feira' },
  { value: 3, label: 'Quarta-feira' },
  { value: 4, label: 'Quinta-feira' },
  { value: 5, label: 'Sexta-feira' },
];

export const AgendaPage: React.FC<AgendaPageProps> = ({
  simulatedAt,
  onInspectRoomInMap,
}) => {
  const searchId = useId();
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedClassGroupId, setSelectedClassGroupId] = useState<string>('');
  const [selectedProfessorId, setSelectedProfessorId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const { data: catalog } = useQuery({
    queryKey: ['academic-catalog'],
    queryFn: fetchAcademicCatalog,
  });

  const { data: agendaData, isLoading } = useQuery({
    queryKey: [
      'agenda',
      selectedDay,
      selectedClassGroupId,
      selectedProfessorId,
      searchTerm,
      simulatedAt,
    ],
    queryFn: () =>
      fetchSchedulesAgenda({
        dayOfWeek: selectedDay,
        classGroupId: selectedClassGroupId || undefined,
        professorId: selectedProfessorId || undefined,
        search: searchTerm.trim() || undefined,
        at: simulatedAt,
      }),
  });

  const groupedBySlot = useMemo(() => {
    const items = agendaData?.items ?? [];
    const map = new Map<string, AgendaItemDTO[]>();

    for (const item of items) {
      const slot = `${item.startTime} - ${item.endTime}`;
      const existing = map.get(slot) ?? [];
      existing.push(item);
      map.set(slot, existing);
    }

    return Array.from(map.entries());
  }, [agendaData]);

  return (
    <div className="space-y-6">
      {/* Cabeçalho e Seleção de Dia da Semana */}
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
          {WEEKDAYS.map((day) => (
            <button
              key={day.value}
              type="button"
              onClick={() => setSelectedDay(day.value)}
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

      {/* Banners de Avisos Operacionais no Topo (Protótipo UNIFIO) */}
      {agendaData && agendaData.activeAlerts.length > 0 && (
        <section
          aria-label="Avisos Operacionais de Transferência e Cancelamento"
          className="space-y-2.5"
        >
          {agendaData.activeAlerts.map((alert) => (
            <div
              key={alert.id}
              role="alert"
              className="rounded-2xl bg-amber-50 border-2 border-amber-400 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-amber-400/30 text-amber-900 shrink-0 mt-0.5">
                  <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-black text-amber-950">
                    {alert.title}
                  </h3>
                  <p className="text-xs text-amber-900 font-medium mt-0.5">
                    {alert.description} • Disciplina:{' '}
                    <strong>{alert.subjectName}</strong> ({alert.professorName})
                  </p>
                </div>
              </div>

              {alert.destinationEnvironmentCode && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectRoomInMap(alert.destinationEnvironmentCode!)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-950 shrink-0 self-start sm:self-center"
                >
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  Ver Sala {alert.destinationEnvironmentCode} no Mapa
                </button>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Filtros por Turma, Professor e Busca */}
      <search className="rounded-2xl bg-white p-4 shadow-sm border border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label
              htmlFor="agenda-classgroup-select"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Filtrar por Turma / Termo
            </label>
            <select
              id="agenda-classgroup-select"
              name="classGroupId"
              value={selectedClassGroupId}
              onChange={(e) => setSelectedClassGroupId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
            >
              <option value="">Todas as Turmas (2º, 4º e 6º Termo A)</option>
              {catalog?.classGroups.map((cg) => (
                <option key={cg.id} value={cg.id}>
                  {cg.name} ({cg.course.name})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="agenda-professor-select"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Filtrar por Professor(a)
            </label>
            <select
              id="agenda-professor-select"
              name="professorId"
              value={selectedProfessorId}
              onChange={(e) => setSelectedProfessorId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
            >
              <option value="">Todos os Docentes</option>
              {catalog?.professors.map((prof) => (
                <option key={prof.id} value={prof.id}>
                  {prof.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor={searchId}
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
            >
              Buscar Disciplina ou Docente
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id={searchId}
                type="search"
                name="search"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="Ex: Arquitetura, Requisitos, Mendes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </search>

      {/* Compromissos por Faixa de Horário (19:15 - 20:55 e 21:10 - 22:50) */}
      {isLoading ? (
        <div className="rounded-2xl bg-white p-12 text-center border border-slate-200 text-slate-500">
          Carregando agenda acadêmica...
        </div>
      ) : groupedBySlot.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center border border-slate-200 text-slate-600">
          Nenhuma aula encontrada para os filtros selecionados neste dia.
        </div>
      ) : (
        <div className="space-y-6">
          {groupedBySlot.map(([slotLabel, slotItems]) => (
            <section
              key={slotLabel}
              className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden"
            >
              <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-400" aria-hidden="true" />
                  <h3 className="text-sm font-extrabold">
                    Faixa de Horário Oficial UNIFIO: {slotLabel}
                  </h3>
                </div>
                <span className="text-xs text-slate-300">
                  {slotItems.length}{' '}
                  {slotItems.length === 1 ? 'turma alocada' : 'turmas alocadas'}
                </span>
              </div>

              <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                {slotItems.map((item) => {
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
          ))}
        </div>
      )}
    </div>
  );
};

