import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowRightLeft,
  Calendar,
  History,
  X,
} from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import {
  getSocketClient,
  OccupancySocketEventPayload,
} from './services/socket';
import { FloatingOverlayTab, MapPage } from './pages/MapPage';
import { AgendaPage } from './pages/AgendaPage';
import { OperationsAdminPage } from './pages/OperationsAdminPage';
import { HistoryAndCrudPage } from './pages/HistoryAndCrudPage';

function getDefaultInitialTimestamp(): string | undefined {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts = fmt.formatToParts(now);
  const map: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }
  const hhmm = `${map.hour}:${map.minute}`;
  // Se estiver dentro do turno noturno (19:15 a 22:50), usa "Agora" (undefined);
  // caso contrário, inicia no simulador às 19:30 de hoje para demonstrar imediatamente o cenário ativo da UNIFIO
  if (hhmm >= '19:15' && hhmm <= '22:50') {
    return undefined;
  }
  return `${map.year}-${map.month}-${map.day}T19:30:00-03:00`;
}

const AppShell: React.FC = () => {
  const queryClient = useQueryClient();

  const [activeOverlay, setActiveOverlay] = useState<FloatingOverlayTab>(null);
  const [simulatedAt, setSimulatedAt] = useState<string | undefined>(
    getDefaultInitialTimestamp
  );
  const [selectedRoomCode, setSelectedRoomCode] = useState<string | null>(null);
  const [focusRequest, setFocusRequest] = useState<{
    code: string;
    nonce: number;
  } | null>(null);
  const [preselectedOpEnvId, setPreselectedOpEnvId] = useState<
    string | undefined
  >(undefined);
  const [preselectedOpSchedId, setPreselectedOpSchedId] = useState<
    string | undefined
  >(undefined);

  const [socketConnected, setSocketConnected] = useState<boolean>(false);
  const [lastRealtimeNotice, setLastRealtimeNotice] = useState<string | null>(
    null
  );

  useEffect(() => {
    const socket = getSocketClient();

    const handleConnect = () => setSocketConnected(true);
    const handleDisconnect = () => setSocketConnected(false);

    const handleOccupancyUpdated = (payload: OccupancySocketEventPayload) => {
      setLastRealtimeNotice(payload.reason);
      queryClient.invalidateQueries({ queryKey: ['occupancy'] });
      queryClient.invalidateQueries({ queryKey: ['agenda'] });
      queryClient.invalidateQueries({ queryKey: ['active-operations'] });
      queryClient.invalidateQueries({ queryKey: ['audit-history'] });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('occupancy:updated', handleOccupancyUpdated);

    if (socket.connected) {
      setSocketConnected(true);
    }

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('occupancy:updated', handleOccupancyUpdated);
    };
  }, [queryClient]);

  useEffect(() => {
    if (!lastRealtimeNotice) return;
    const timer = setTimeout(() => setLastRealtimeNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [lastRealtimeNotice]);

  const handleInspectRoomInMap = (roomCode: string) => {
    setSelectedRoomCode(roomCode);
    setFocusRequest((prev) => ({
      code: roomCode,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    setActiveOverlay(null);
  };

  const handleNavigateToOperation = (
    environmentId: string,
    scheduleId?: string
  ) => {
    setPreselectedOpEnvId(environmentId);
    setPreselectedOpSchedId(scheduleId);
    setActiveOverlay('OPERATIONS');
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070b14] text-slate-100">
      {/* Notificação Flutuante em Tempo Real via WebSocket (Socket.IO) */}
      {lastRealtimeNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 inset-x-0 mx-auto max-w-md z-50 bg-sky-500 text-slate-950 px-4 py-2.5 rounded-2xl text-xs font-extrabold text-center shadow-2xl border border-sky-300 pointer-events-none"
        >
          ⚡ Atualização em Tempo Real (Socket.IO): {lastRealtimeNotice}
        </div>
      )}

      {/* Tela Principal: Mapa Vetorial Full-Screen + Menu e Cards Flutuantes */}
      <MapPage
        simulatedAt={simulatedAt}
        setSimulatedAt={setSimulatedAt}
        selectedRoomCode={selectedRoomCode}
        setSelectedRoomCode={setSelectedRoomCode}
        focusRequest={focusRequest}
        onNavigateToOperation={handleNavigateToOperation}
        activeOverlay={activeOverlay}
        setActiveOverlay={setActiveOverlay}
        socketConnected={socketConnected}
      />

      {/* Painéis Flutuantes Sobrepostos ao Mapa (Agenda, Alteração Operacional, Histórico & Cadastros) */}
      {activeOverlay && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            activeOverlay === 'AGENDA'
              ? 'Minha Agenda Acadêmica'
              : activeOverlay === 'OPERATIONS'
                ? 'Registrar Alteração Operacional'
                : 'Histórico Auditável e Cadastros'
          }
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        >
          <div className="w-full max-w-6xl max-h-[90vh] flex flex-col rounded-3xl bg-slate-100 text-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
            {/* Cabeçalho do Painel Flutuante */}
            <div className="bg-slate-900 text-white px-5 py-3.5 flex items-center justify-between border-b border-slate-800 shrink-0">
              <div className="flex items-center gap-2.5">
                {activeOverlay === 'AGENDA' && (
                  <>
                    <Calendar
                      className="w-5 h-5 text-sky-400"
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold">
                        Minha Agenda Acadêmica (Professor / Turma)
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Grade oficial semanal de Engenharia de Software (UNIFIO)
                        com alertas de transferência
                      </p>
                    </div>
                  </>
                )}

                {activeOverlay === 'OPERATIONS' && (
                  <>
                    <ArrowRightLeft
                      className="w-5 h-5 text-sky-400"
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold">
                        Registrar Alteração Operacional (Impedimento &
                        Transferência)
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Motor de Ocupação Dinâmico (RN01 a RN16) • Liberação
                        Antecipada e Realocação Sem Conflitos
                      </p>
                    </div>
                  </>
                )}

                {activeOverlay === 'HISTORY_CRUD' && (
                  <>
                    <History
                      className="w-5 h-5 text-sky-400"
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="text-sm sm:text-base font-extrabold">
                        Histórico Auditável & Cadastros Administrativos
                      </h2>
                      <p className="text-[11px] text-slate-400">
                        Trilha de auditoria imutável (AuditLog) e gerenciamento
                        de Salas, Professores, Disciplinas e Horários
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Navegação Rápida entre Overlays + Botão Voltar ao Mapa */}
              <div className="flex items-center gap-2">
                <div className="hidden md:flex items-center gap-1 bg-slate-800 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActiveOverlay('AGENDA')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      activeOverlay === 'AGENDA'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Agenda
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveOverlay('OPERATIONS')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      activeOverlay === 'OPERATIONS'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Operações
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveOverlay('HISTORY_CRUD')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                      activeOverlay === 'HISTORY_CRUD'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Histórico & CRUD
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveOverlay(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 text-xs font-bold border border-slate-700 transition"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Voltar ao Mapa</span>
                </button>
              </div>
            </div>

            {/* Conteúdo Rolável do Painel */}
            <div className="p-4 sm:p-6 overflow-y-auto custom-scroll flex-1">
              {activeOverlay === 'AGENDA' && (
                <AgendaPage
                  simulatedAt={simulatedAt}
                  onInspectRoomInMap={handleInspectRoomInMap}
                />
              )}

              {activeOverlay === 'OPERATIONS' && (
                <OperationsAdminPage
                  preselectedEnvironmentId={preselectedOpEnvId}
                  preselectedScheduleId={preselectedOpSchedId}
                  simulatedAt={simulatedAt}
                />
              )}

              {activeOverlay === 'HISTORY_CRUD' && <HistoryAndCrudPage />}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
};

export default App;
