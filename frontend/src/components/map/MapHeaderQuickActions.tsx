import React from 'react';
import {
  ArrowRightLeft,
  Calendar,
  Clock,
  History,
  LogIn,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { FloatingOverlayTab } from './useMapSearchAndGuide';

interface MapHeaderQuickActionsProps {
  simulatedAt: string | undefined;
  simTime: string;
  onToggleSimPopover: () => void;
  activeOverlay: FloatingOverlayTab;
  setActiveOverlay: (overlay: FloatingOverlayTab) => void;
}

export const MapHeaderQuickActions: React.FC<MapHeaderQuickActionsProps> = ({
  simulatedAt,
  simTime,
  onToggleSimPopover,
  activeOverlay,
  setActiveOverlay,
}) => {
  const { user, openLoginModal, logout } = useAuth();

  return (
    <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto justify-between sm:justify-start">
      {/* Gatilho do Simulador Temporal */}
      <button
        type="button"
        onClick={onToggleSimPopover}
        title="Horário Avaliado / Simulador de Turnos"
        aria-label={`Simulador de Turnos — ${simulatedAt ? simTime : 'Agora'}`}
        className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 py-2 rounded-xl text-xs font-bold border transition ${
          simulatedAt
            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
            : 'bg-slate-800/90 text-slate-200 border-slate-700/70 hover:bg-slate-800'
        }`}
      >
        <Clock className="w-4 h-4 text-sky-400" aria-hidden="true" />
        <span className="hidden md:inline">
          {simulatedAt ? simTime : 'Agora'}
        </span>
      </button>

      {/* Minha Agenda */}
      <button
        type="button"
        onClick={() =>
          setActiveOverlay(activeOverlay === 'AGENDA' ? null : 'AGENDA')
        }
        title="Minha Agenda (Professor / Turma)"
        aria-label="Minha Agenda (Professor / Turma)"
        aria-pressed={activeOverlay === 'AGENDA'}
        className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 py-2 rounded-xl text-xs font-bold border transition ${
          activeOverlay === 'AGENDA'
            ? 'bg-sky-500 text-slate-950 border-sky-400'
            : 'bg-slate-800/90 text-slate-200 border-slate-700/70 hover:bg-slate-800'
        }`}
      >
        <Calendar className="w-4 h-4" aria-hidden="true" />
        <span className="hidden lg:inline">Agenda</span>
      </button>

      {/* Alteração Operacional (Admin) */}
      <button
        type="button"
        onClick={() =>
          setActiveOverlay(activeOverlay === 'OPERATIONS' ? null : 'OPERATIONS')
        }
        title="Registrar Alteração Operacional (Impedimento / Transferência)"
        aria-label="Operações — Registrar Alteração Operacional"
        aria-pressed={activeOverlay === 'OPERATIONS'}
        className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 py-2 rounded-xl text-xs font-bold border transition ${
          activeOverlay === 'OPERATIONS'
            ? 'bg-sky-500 text-slate-950 border-sky-400'
            : 'bg-slate-800/90 text-slate-200 border-slate-700/70 hover:bg-slate-800'
        }`}
      >
        <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
        <span className="hidden xl:inline">Operações</span>
      </button>

      {/* Histórico & Cadastros */}
      <button
        type="button"
        onClick={() =>
          setActiveOverlay(
            activeOverlay === 'HISTORY_CRUD' ? null : 'HISTORY_CRUD'
          )
        }
        title="Histórico Auditável & Cadastros"
        aria-label="Histórico & Cadastros"
        aria-pressed={activeOverlay === 'HISTORY_CRUD'}
        className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 py-2 rounded-xl text-xs font-bold border transition ${
          activeOverlay === 'HISTORY_CRUD'
            ? 'bg-sky-500 text-slate-950 border-sky-400'
            : 'bg-slate-800/90 text-slate-200 border-slate-700/70 hover:bg-slate-800'
        }`}
      >
        <History className="w-4 h-4" aria-hidden="true" />
      </button>

      {/* Login / Perfil */}
      {user ? (
        <button
          type="button"
          onClick={logout}
          title={`Conectado como ${user.name} (${user.role}) — Clique para sair`}
          aria-label={`Sair da conta (${user.name})`}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-2.5 py-2 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition"
        >
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={openLoginModal}
          title="Entrar (Aluno / Professor / Admin)"
          aria-label="Entrar (Aluno / Professor / Admin)"
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] min-w-[44px] px-3 py-2 rounded-xl text-xs font-extrabold bg-sky-500 hover:bg-sky-400 text-slate-950 transition shadow-sm"
        >
          <LogIn className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Entrar</span>
        </button>
      )}
    </div>
  );
};

