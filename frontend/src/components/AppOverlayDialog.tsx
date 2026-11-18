import React, { useRef } from 'react';
import {
  ArrowRightLeft,
  Calendar,
  History,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { FloatingOverlayTab } from '../pages/MapPage';
import { AgendaPage } from '../pages/AgendaPage';
import { OperationsAdminPage } from '../pages/OperationsAdminPage';
import { HistoryAndCrudPage } from '../pages/HistoryAndCrudPage';

type ActiveOverlayKey = Exclude<FloatingOverlayTab, null>;

interface OverlayTabMeta {
  key: ActiveOverlayKey;
  ariaLabel: string;
  title: string;
  subtitle: string;
  navLabel: string;
  Icon: LucideIcon;
}

const OVERLAY_META_BY_KEY: Record<ActiveOverlayKey, OverlayTabMeta> = {
  AGENDA: {
    key: 'AGENDA',
    ariaLabel: 'Minha Agenda Acadêmica',
    title: 'Minha Agenda Acadêmica (Professor / Turma)',
    subtitle:
      'Grade oficial semanal de Engenharia de Software (UNIFIO) com alertas de transferência',
    navLabel: 'Agenda',
    Icon: Calendar,
  },
  OPERATIONS: {
    key: 'OPERATIONS',
    ariaLabel: 'Registrar Alteração Operacional',
    title: 'Registrar Alteração Operacional (Impedimento & Transferência)',
    subtitle:
      'Motor de Ocupação Dinâmico (RN01 a RN16) • Liberação Antecipada e Realocação Sem Conflitos',
    navLabel: 'Operações',
    Icon: ArrowRightLeft,
  },
  HISTORY_CRUD: {
    key: 'HISTORY_CRUD',
    ariaLabel: 'Histórico Auditável e Cadastros',
    title: 'Histórico Auditável & Cadastros Administrativos',
    subtitle:
      'Trilha de auditoria imutável (AuditLog) e gerenciamento de Salas, Professores, Disciplinas e Horários',
    navLabel: 'Histórico & CRUD',
    Icon: History,
  },
};

const OVERLAY_TABS: OverlayTabMeta[] = [
  OVERLAY_META_BY_KEY.AGENDA,
  OVERLAY_META_BY_KEY.OPERATIONS,
  OVERLAY_META_BY_KEY.HISTORY_CRUD,
];

interface AppOverlayDialogProps {
  activeOverlay: FloatingOverlayTab;
  simulatedAt: string | undefined;
  preselectedOpEnvId: string | undefined;
  preselectedOpSchedId: string | undefined;
  onSelectOverlay: (overlay: FloatingOverlayTab) => void;
  onClose: () => void;
  onInspectRoomInMap: (roomCode: string) => void;
}

/**
 * Painel modal flutuante sobreposto ao mapa para exibir Agenda, Operações
 * Administrativas ou Histórico Auditável & Cadastros.
 */
export const AppOverlayDialog: React.FC<AppOverlayDialogProps> = ({
  activeOverlay,
  simulatedAt,
  preselectedOpEnvId,
  preselectedOpSchedId,
  onSelectOverlay,
  onClose,
  onInspectRoomInMap,
}) => {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  if (!activeOverlay) return null;

  const currentMeta = OVERLAY_META_BY_KEY[activeOverlay];
  const ActiveIcon = currentMeta.Icon;

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const keyMap: Record<string, number> = {
      ArrowRight: (idx + 1) % OVERLAY_TABS.length,
      ArrowLeft: (idx - 1 + OVERLAY_TABS.length) % OVERLAY_TABS.length,
      Home: 0,
      End: OVERLAY_TABS.length - 1,
    };
    const nextIdx = keyMap[e.key];
    if (nextIdx === undefined) return;
    e.preventDefault();
    onSelectOverlay(OVERLAY_TABS[nextIdx].key);
    tabRefs.current[nextIdx]?.focus();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={currentMeta.ariaLabel}
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
    >
      <div className="w-full max-w-6xl max-h-[92dvh] sm:max-h-[90dvh] flex flex-col rounded-3xl bg-slate-100 text-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        {/* Cabeçalho do Painel Flutuante */}
        <div className="bg-slate-900 text-white px-4 sm:px-5 py-3.5 flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <ActiveIcon className="w-5 h-5 text-sky-400 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold">
                {currentMeta.title}
              </h2>
              <p className="text-[11px] text-slate-400">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          {/* Navegação Rápida entre Overlays + Botão Voltar ao Mapa */}
          <div className="flex flex-wrap md:flex-nowrap items-center justify-end gap-2 w-full md:w-auto">
            <div
              role="tablist"
              aria-label="Alternar painel do sistema"
              className="flex items-center gap-1 bg-slate-800 p-1 rounded-xl w-full md:w-auto overflow-x-auto no-scrollbar"
            >
              {OVERLAY_TABS.map((tab, index) => {
                const isSelected = activeOverlay === tab.key;
                return (
                  <button
                    key={tab.key}
                    id={`overlay-tab-${tab.key}`}
                    ref={(el) => { tabRefs.current[index] = el; }}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => onSelectOverlay(tab.key)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                    className={`relative min-h-[44px] min-w-[44px] px-3 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 flex-1 md:flex-none text-center ${
                      isSelected
                        ? "bg-sky-500 text-slate-950 after:content-[''] after:absolute after:inset-x-2 after:bottom-1 after:border-b-2 after:border-current"
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.navLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 w-full sm:w-auto min-h-[44px] min-w-[44px] shrink-0 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-2 text-xs font-bold border border-slate-700 transition"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Voltar ao Mapa</span>
            </button>
          </div>
        </div>

        {/* Conteúdo Rolável do Painel */}
        <div
          role="tabpanel"
          aria-labelledby={`overlay-tab-${activeOverlay}`}
          className="p-4 sm:p-6 overflow-y-auto custom-scroll flex-1"
        >
          {activeOverlay === 'AGENDA' && (
            <AgendaPage
              simulatedAt={simulatedAt}
              onInspectRoomInMap={onInspectRoomInMap}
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
  );
};
