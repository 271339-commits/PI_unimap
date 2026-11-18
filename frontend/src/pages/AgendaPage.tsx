import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchAcademicCatalog, fetchSchedulesAgenda } from '../services/api';
import {
  AgendaDayHeader,
  AgendaFilterBar,
  AgendaOperationalAlerts,
  AgendaTimeSlotSection,
  groupAgendaItemsBySlot,
} from '../components/agenda';

interface AgendaPageProps {
  simulatedAt: string | undefined;
  onInspectRoomInMap: (roomCode: string) => void;
}

export const AgendaPage: React.FC<AgendaPageProps> = ({
  simulatedAt,
  onInspectRoomInMap,
}) => {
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

  const groupedBySlot = useMemo(
    () => groupAgendaItemsBySlot(agendaData?.items ?? []),
    [agendaData]
  );

  return (
    <div className="space-y-6">
      {/* Cabeçalho e Seleção de Dia da Semana */}
      <AgendaDayHeader
        selectedDay={selectedDay}
        onSelectDay={setSelectedDay}
      />

      {/* Banners de Avisos Operacionais no Topo (Protótipo UNIFIO) */}
      <AgendaOperationalAlerts
        alerts={agendaData?.activeAlerts ?? []}
        onInspectRoomInMap={onInspectRoomInMap}
      />

      {/* Filtros por Turma, Professor e Busca */}
      <AgendaFilterBar
        catalog={catalog}
        selectedClassGroupId={selectedClassGroupId}
        selectedProfessorId={selectedProfessorId}
        searchTerm={searchTerm}
        onChangeClassGroupId={setSelectedClassGroupId}
        onChangeProfessorId={setSelectedProfessorId}
        onChangeSearchTerm={setSearchTerm}
      />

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
            <AgendaTimeSlotSection
              key={slotLabel}
              slotLabel={slotLabel}
              items={slotItems}
              onInspectRoomInMap={onInspectRoomInMap}
            />
          ))}
        </div>
      )}
    </div>
  );
};
