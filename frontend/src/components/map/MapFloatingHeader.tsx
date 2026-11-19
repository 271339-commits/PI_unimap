import React, { useEffect, useId, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { SimulationPresetConfig, SpatialLandmarkInfo } from '../../constants/mapConfig';
import { FloatingOverlayTab, getTodayDateStringSP } from './useMapSearchAndGuide';
import { resolveSimulatorFieldsSP } from '../../utils/timezone';
import { MapHeaderQuickActions } from './MapHeaderQuickActions';
import { MapTimeSimulatorPopover } from './MapTimeSimulatorPopover';
import { MapFilterBar } from './MapFilterBar';
import { MapSearchDropdown } from './MapSearchDropdown';

interface MapFloatingHeaderProps {
  socketConnected: boolean;
  searchTerm: string;
  onChangeSearchTerm: (term: string) => void;
  searchDropdownResults: SpatialLandmarkInfo[];
  activeFilter: string;
  onSelectFilter: (filterKey: string) => void;
  onResetAndRecenter: () => void;
  onSelectRoomAndFocus: (code: string) => void;
  onSelectStudentTerm: (term: string) => void;
  simulatedAt: string | undefined;
  setSimulatedAt: (isoOrUndefined: string | undefined) => void;
  evaluatedDayOfWeekLabel?: string;
  evaluatedFormattedBR?: string;
  isFetching: boolean;
  activeOverlay: FloatingOverlayTab;
  setActiveOverlay: (overlay: FloatingOverlayTab) => void;
  simulationPresets?: SimulationPresetConfig[];
  dynamicBlockFilterKeys?: string[];
}

export const MapFloatingHeader: React.FC<MapFloatingHeaderProps> = ({
  socketConnected, searchTerm, onChangeSearchTerm, searchDropdownResults,
  activeFilter, onSelectFilter, onResetAndRecenter, onSelectRoomAndFocus,
  onSelectStudentTerm, simulatedAt, setSimulatedAt, evaluatedDayOfWeekLabel,
  evaluatedFormattedBR, isFetching, activeOverlay, setActiveOverlay,
  simulationPresets, dynamicBlockFilterKeys,
}) => {
  const { studentClassGroup } = useAuth();
  const headerRef = useRef<HTMLElement | null>(null);
  const searchInputId = useId();

  const [isSearchDropdownOpen, setIsSearchDropdownOpen] = useState(false);
  const [showSimPopover, setShowSimPopover] = useState(false);
  const [simDate, setSimDate] = useState(() => resolveSimulatorFieldsSP(simulatedAt)?.simDate ?? getTodayDateStringSP());
  const [simTime, setSimTime] = useState(() => resolveSimulatorFieldsSP(simulatedAt)?.simTime ?? simulationPresets?.[0]?.time ?? '19:30');

  useEffect(() => {
    const resolved = resolveSimulatorFieldsSP(simulatedAt);
    if (!resolved) return;
    setSimDate(resolved.simDate);
    setSimTime(resolved.simTime);
  }, [simulatedAt]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setIsSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const applyPresetTime = (hhmm: string) => {
    setSimTime(hhmm);
    setSimulatedAt(`${simDate}T${hhmm}:00-03:00`);
    setShowSimPopover(false);
  };

  return (
    <header
      ref={headerRef}
      className="fixed top-2.5 sm:top-3.5 inset-x-0 mx-auto max-w-3xl w-[calc(100%-1rem)] sm:w-[calc(100%-1.5rem)] z-40 pointer-events-none"
    >
      <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-xl border border-slate-700/75 shadow-2xl rounded-2xl p-2.5 transition-all duration-300">
        <search className="relative flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onResetAndRecenter}
            title="Centralizar Mapa UNIFIO"
            aria-label="Centralizar Mapa UNIFIO"
            className="flex items-center justify-center gap-1.5 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-400 min-h-[44px] min-w-[44px] px-2.5 sm:px-3 py-2 rounded-xl text-xs font-extrabold tracking-wide shrink-0 transition"
          >
            <span aria-hidden="true">📍</span>
            <span className="hidden sm:inline"> UNIFIO</span>
            <span
              aria-hidden="true"
              title={socketConnected ? 'Sincronizado em Tempo Real (Socket.IO)' : 'Modo Local'}
              className={`w-2 h-2 rounded-full ${
                socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
              }`}
            />
          </button>

          <div className="relative flex-1 min-w-0 flex items-center">
            <label htmlFor={searchInputId} className="sr-only">
              Buscar sala, bloco, professor, disciplina ou turma
            </label>
            <div className="absolute left-3.5 text-slate-400 pointer-events-none">
              <Search className="w-4 h-4" aria-hidden="true" />
            </div>

            <input
              id={searchInputId}
              type="search"
              name="search"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              value={searchTerm}
              onFocus={() => setIsSearchDropdownOpen(true)}
              onChange={(e) => {
                onChangeSearchTerm(e.target.value);
                setIsSearchDropdownOpen(true);
              }}
              placeholder="Buscar sala (102, 208, 210, 709...), professor, aula ou turma..."
              className="w-full min-h-[44px] bg-slate-950/80 text-slate-100 placeholder-slate-400 text-xs sm:text-sm font-medium pl-10 pr-11 py-2.5 rounded-xl border border-slate-700/60 focus:outline-none focus:ring-2 focus:ring-sky-500/80 focus:border-sky-500 transition-all"
            />

            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  onChangeSearchTerm('');
                  setIsSearchDropdownOpen(false);
                }}
                aria-label="Limpar busca"
                className="absolute right-0.5 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <MapHeaderQuickActions
            simulatedAt={simulatedAt}
            simTime={simTime}
            onToggleSimPopover={() => setShowSimPopover((prev) => !prev)}
            activeOverlay={activeOverlay}
            setActiveOverlay={setActiveOverlay}
          />
        </search>

        {showSimPopover && (
          <MapTimeSimulatorPopover
            evaluatedDayOfWeekLabel={evaluatedDayOfWeekLabel}
            evaluatedFormattedBR={evaluatedFormattedBR}
            isFetching={isFetching}
            simulatedAt={simulatedAt}
            simDate={simDate}
            simTime={simTime}
            simulationPresets={simulationPresets}
            onChangeSimDate={(nextDate) => {
              setSimDate(nextDate);
              if (nextDate && simTime) setSimulatedAt(`${nextDate}T${simTime}:00-03:00`);
            }}
            onChangeSimTime={(nextTime) => {
              setSimTime(nextTime);
              if (simDate && nextTime) setSimulatedAt(`${simDate}T${nextTime}:00-03:00`);
            }}
            onResetToRealtime={() => {
              setSimulatedAt(undefined);
              setShowSimPopover(false);
            }}
            onApplyPresetTime={applyPresetTime}
            onClose={() => setShowSimPopover(false)}
          />
        )}

        <MapFilterBar
          studentClassGroup={studentClassGroup}
          onSelectStudentTerm={onSelectStudentTerm}
          activeFilter={activeFilter}
          onSelectFilter={onSelectFilter}
          dynamicBlockFilterKeys={dynamicBlockFilterKeys}
        />

        {isSearchDropdownOpen && searchTerm.trim().length > 0 && (
          <MapSearchDropdown
            searchTerm={searchTerm}
            results={searchDropdownResults}
            onSelectResult={(code) => {
              setIsSearchDropdownOpen(false);
              onSelectRoomAndFocus(code);
            }}
          />
        )}
      </div>
    </header>
  );
};
