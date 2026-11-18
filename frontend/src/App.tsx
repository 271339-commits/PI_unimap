import React, { useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { useOccupancyRealtimeSync } from './hooks/useOccupancyRealtimeSync';
import { AppOverlayDialog } from './components/AppOverlayDialog';
import { FloatingOverlayTab, MapPage } from './pages/MapPage';

const AppShell: React.FC = () => {
  const [activeOverlay, setActiveOverlay] = useState<FloatingOverlayTab>(null);
  const [simulatedAt, setSimulatedAt] = useState<string | undefined>(undefined);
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

  const { socketConnected, lastRealtimeNotice } = useOccupancyRealtimeSync();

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
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#070b14] text-slate-100">
      {/* Notificação Flutuante em Tempo Real via WebSocket (Socket.IO) */}
      {lastRealtimeNotice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-4 inset-x-3 sm:inset-x-0 mx-auto max-w-md z-50 bg-sky-500 text-slate-950 px-4 py-2.5 rounded-2xl text-xs font-extrabold text-center shadow-2xl border border-sky-300 pointer-events-none"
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
      <AppOverlayDialog
        activeOverlay={activeOverlay}
        simulatedAt={simulatedAt}
        preselectedOpEnvId={preselectedOpEnvId}
        preselectedOpSchedId={preselectedOpSchedId}
        onSelectOverlay={setActiveOverlay}
        onClose={() => setActiveOverlay(null)}
        onInspectRoomInMap={handleInspectRoomInMap}
      />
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
