import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Clock,
  Crosshair,
  GraduationCap,
  History,
  LogIn,
  LogOut,
  Navigation,
  Play,
  Radio,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Unlock,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  extractApiErrorMessage,
  fetchEnvironmentsOccupancy,
  releaseImpedimentRequest,
} from '../services/api';
import { EvaluatedEnvironmentDTO } from '../types/api';
import { OFFICIAL_CLASS_GROUPS, useAuth } from '../context/AuthContext';
import {
  buildSpatialNodes,
  CampusMap2D,
  CampusMap2DHandle,
  SpatialLandmarkInfo,
} from '../components/CampusMap2D';

export type FloatingOverlayTab = 'AGENDA' | 'OPERATIONS' | 'HISTORY_CRUD' | null;

interface MapPageProps {
  simulatedAt: string | undefined;
  setSimulatedAt: (isoOrUndefined: string | undefined) => void;
  selectedRoomCode: string | null;
  setSelectedRoomCode: (code: string | null) => void;
  onNavigateToOperation: (environmentId: string, scheduleId?: string) => void;
  activeOverlay: FloatingOverlayTab;
  setActiveOverlay: (overlay: FloatingOverlayTab) => void;
  socketConnected: boolean;
}

function getTodayDateStringSP(): string {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(now);
}

export const MapPage: React.FC<MapPageProps> = ({
  simulatedAt,
  setSimulatedAt,
  selectedRoomCode,
  setSelectedRoomCode,
  onNavigateToOperation,
  activeOverlay,
  setActiveOverlay,
  socketConnected,
}) => {
  const {
    user,
    isAdmin,
    studentClassGroup,
    setStudentClassGroup,
    openLoginModal,
    logout,
  } = useAuth();
  const queryClient = useQueryClient();
  const mapRef = useRef<CampusMap2DHandle | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  const searchInputId = useId();
  const simDateId = useId();
  const simTimeId = useId();
  const studentTurmaSelectId = useId();

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isSearchDropdownOpen, setIsSearchDropdownOpen] =
    useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [activeRouteTargetCode, setActiveRouteTargetCode] = useState<
    string | null
  >(null);

  const [showSimPopover, setShowSimPopover] = useState<boolean>(false);
  const [simDate, setSimDate] = useState<string>(getTodayDateStringSP());
  const [simTime, setSimTime] = useState<string>('19:30');

  const [isStudentToastMinimized, setIsStudentToastMinimized] =
    useState<boolean>(false);
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [releaseFeedback, setReleaseFeedback] = useState<string | null>(null);

  // Busca todos os ambientes avaliados pelo Motor de Ocupação Dinâmico (RN12)
  const { data: occupancyData, isFetching } = useQuery({
    queryKey: ['occupancy', simulatedAt],
    queryFn: () =>
      fetchEnvironmentsOccupancy({
        at: simulatedAt,
      }),
    refetchInterval: simulatedAt ? false : 30_000,
  });

  const allEvaluatedEnvironments: EvaluatedEnvironmentDTO[] =
    occupancyData?.environments ?? [];

  const spatialNodes = useMemo(
    () => buildSpatialNodes(allEvaluatedEnvironments),
    [allEvaluatedEnvironments]
  );

  // Fecha o dropdown de busca ao clicar fora do header flutuante
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(e.target as Node)
      ) {
        setIsSearchDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Resultados filtrados para o dropdown instantâneo da barra de pesquisa
  const searchDropdownResults = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return [];

    return spatialNodes.filter((node) => {
      const matchBasic =
        node.code.toLowerCase().includes(term) ||
        node.name.toLowerCase().includes(term) ||
        node.blockName.toLowerCase().includes(term) ||
        node.sector.toLowerCase().includes(term) ||
        node.subjectName.toLowerCase().includes(term) ||
        node.professorName.toLowerCase().includes(term) ||
        node.classGroupName.toLowerCase().includes(term);

      if (matchBasic) return true;

      const env = node.evaluatedEnv;
      if (!env) return false;

      const matchNext =
        env.nextScheduledOccupation &&
        (env.nextScheduledOccupation.subjectName.toLowerCase().includes(term) ||
          env.nextScheduledOccupation.professorName
            .toLowerCase()
            .includes(term) ||
          env.nextScheduledOccupation.classGroupName
            .toLowerCase()
            .includes(term));

      const matchChange =
        env.activeChange &&
        (env.activeChange.subjectName.toLowerCase().includes(term) ||
          env.activeChange.professorName.toLowerCase().includes(term) ||
          env.activeChange.classGroupName.toLowerCase().includes(term));

      return Boolean(matchNext || matchChange);
    });
  }, [spatialNodes, searchTerm]);

  const highlightedSearchCodes = useMemo(() => {
    const set = new Set<string>();
    if (!searchTerm.trim()) return set;
    for (const r of searchDropdownResults) {
      set.add(r.code);
    }
    return set;
  }, [searchDropdownResults, searchTerm]);

  // Guia Inteligente da Turma do Aluno ("Cheguei na faculdade, onde é minha aula?")
  const studentSmartGuide = useMemo(() => {
    if (!studentClassGroup) return null;

    // 1. Aula acontecendo AGORA para a turma selecionada
    const activeNowEnv = allEvaluatedEnvironments.find(
      (e) =>
        e.currentOccupation &&
        e.currentOccupation.classGroupName === studentClassGroup
    );

    if (activeNowEnv && activeNowEnv.currentOccupation) {
      return {
        mode: 'HAPPENING_NOW' as const,
        environment: activeNowEnv,
        subjectName: activeNowEnv.currentOccupation.subjectName,
        professorName: activeNowEnv.currentOccupation.professorName,
        startTime: activeNowEnv.currentOccupation.startTime,
        endTime: activeNowEnv.currentOccupation.endTime,
        isTransferred: activeNowEnv.currentOccupation.isTransferred,
        originRoomCode: activeNowEnv.currentOccupation.originEnvironmentCode,
      };
    }

    // 2. Próxima aula prevista hoje para a turma selecionada
    const nextEnv = allEvaluatedEnvironments.find(
      (e) =>
        e.nextScheduledOccupation &&
        e.nextScheduledOccupation.classGroupName === studentClassGroup
    );

    if (nextEnv && nextEnv.nextScheduledOccupation) {
      return {
        mode: 'UPCOMING_TODAY' as const,
        environment: nextEnv,
        subjectName: nextEnv.nextScheduledOccupation.subjectName,
        professorName: nextEnv.nextScheduledOccupation.professorName,
        startTime: nextEnv.nextScheduledOccupation.startTime,
        endTime: nextEnv.nextScheduledOccupation.endTime,
        isTransferred: nextEnv.nextScheduledOccupation.isIncomingTransfer,
        originRoomCode:
          nextEnv.nextScheduledOccupation.originEnvironmentCode ?? nextEnv.code,
      };
    }

    return null;
  }, [allEvaluatedEnvironments, studentClassGroup]);

  const selectedNode: SpatialLandmarkInfo | null = useMemo(() => {
    if (!selectedRoomCode) return null;
    return spatialNodes.find((n) => n.code === selectedRoomCode) ?? null;
  }, [spatialNodes, selectedRoomCode]);

  const handleFocusAndSelectNode = (code: string) => {
    setSelectedRoomCode(code);
    setActiveRouteTargetCode(null);
    setReleaseFeedback(null);
    mapRef.current?.focusNode(code);
  };

  const handleSelectStudentTerm = (term: string) => {
    setStudentClassGroup(term);
    const matchEnv =
      allEvaluatedEnvironments.find(
        (e) => e.currentOccupation?.classGroupName === term
      ) ||
      allEvaluatedEnvironments.find(
        (e) => e.nextScheduledOccupation?.classGroupName === term
      );
    if (matchEnv) {
      handleFocusAndSelectNode(matchEnv.code);
    }
  };

  const applyPresetTime = (hhmm: string) => {
    setSimTime(hhmm);
    const iso = `${simDate}T${hhmm}:00-03:00`;
    setSimulatedAt(iso);
    setShowSimPopover(false);
  };

  const handleReleaseImpediment = async (
    impedimentId: string,
    revertTransfers: boolean
  ) => {
    setReleasingId(impedimentId);
    setReleaseFeedback(null);
    try {
      await releaseImpedimentRequest(impedimentId, revertTransfers);
      await queryClient.invalidateQueries({ queryKey: ['occupancy'] });
      await queryClient.invalidateQueries({ queryKey: ['agenda'] });
      await queryClient.invalidateQueries({ queryKey: ['audit-history'] });
      await queryClient.invalidateQueries({ queryKey: ['active-operations'] });
      setReleaseFeedback('Ambiente liberado com sucesso!');
    } catch (err) {
      setReleaseFeedback(extractApiErrorMessage(err));
    } finally {
      setReleasingId(null);
    }
  };

  const FILTER_CHIPS: Array<{
    key: string;
    label: string;
    dotClass?: string;
  }> = [
    { key: 'all', label: 'Todos' },
    { key: 'OCCUPIED', label: 'Ocupadas', dotClass: 'bg-sky-400' },
    { key: 'FREE', label: 'Livres', dotClass: 'bg-emerald-400' },
    { key: 'BLOCKED', label: 'Impedidas', dotClass: 'bg-amber-400' },
    { key: 'Bloco 1', label: 'Bloco 1' },
    { key: 'Bloco 2', label: 'Bloco 2' },
    { key: 'Bloco 3', label: 'Bloco 3' },
    { key: 'Bloco 7', label: 'Bloco 7' },
    { key: 'Bloco 4', label: 'Bloco 4' },
    { key: 'Bloco 5', label: 'Bloco 5' },
    { key: 'Bloco 6', label: 'Bloco 6' },
  ];

  const selectedEnv = selectedNode?.evaluatedEnv ?? null;

  return (
    <div className="relative w-screen h-screen overflow-hidden text-slate-100 bg-[#070b14]">
      {/* ========================================================= */}
      {/* 1. MAPA VETORIAL DO CAMPUS UNIFIO (100vw, 100vh)          */}
      {/* ========================================================= */}
      <CampusMap2D
        ref={mapRef}
        environments={allEvaluatedEnvironments}
        selectedRoomCode={selectedRoomCode}
        onSelectRoom={(code) => {
          setSelectedRoomCode(code);
          setActiveRouteTargetCode(null);
          setReleaseFeedback(null);
        }}
        studentTargetRoomCode={studentSmartGuide?.environment.code ?? null}
        activeFilter={activeFilter}
        highlightedSearchCodes={highlightedSearchCodes}
        activeRouteTargetCode={activeRouteTargetCode}
      />

      {/* ========================================================= */}
      {/* 2. BARRA SUPERIOR FLUTUANTE (BUSCA E NAVEGAÇÃO UNIFIO)    */}
      {/* ========================================================= */}
      <header
        ref={headerRef}
        className="fixed top-3.5 inset-x-0 mx-auto max-w-3xl w-[calc(100%-1.5rem)] z-40 pointer-events-none"
      >
        <div className="pointer-events-auto bg-slate-900/90 backdrop-blur-xl border border-slate-700/75 shadow-2xl rounded-2xl p-2.5 transition-all duration-300">
          {/* Linha Principal: Badge UNIFIO + Input Limpo de Busca + Ações Rápidas */}
          <search className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveFilter('all');
                mapRef.current?.recenterCampus();
              }}
              title="Centralizar Mapa UNIFIO"
              className="hidden sm:flex items-center gap-1.5 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-400 px-3 py-2.5 rounded-xl text-xs font-extrabold tracking-wide shrink-0 transition"
            >
              <span>📍 UNIFIO</span>
              <span
                title={
                  socketConnected
                    ? 'Sincronizado em Tempo Real (Socket.IO)'
                    : 'Modo Local'
                }
                className={`w-2 h-2 rounded-full ${
                  socketConnected ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
                }`}
              />
            </button>

            {/* Input Único e Intuitivo de Pesquisa */}
            <div className="relative flex-1 flex items-center">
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
                  setSearchTerm(e.target.value);
                  setIsSearchDropdownOpen(true);
                }}
                placeholder="Buscar sala (102, 208, 210, 709...), professor, aula ou turma..."
                className="w-full bg-slate-950/80 text-slate-100 placeholder-slate-400 text-xs sm:text-sm font-medium pl-10 pr-9 py-2.5 rounded-xl border border-slate-700/60 focus:outline-none focus:ring-2 focus:ring-sky-500/80 focus:border-sky-500 transition-all"
              />

              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setIsSearchDropdownOpen(false);
                  }}
                  aria-label="Limpar busca"
                  className="absolute right-3 text-slate-400 hover:text-white p-1"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Botões Compactos Flutuantes: Simulador de Horário, Agenda, Operações, Histórico e Login */}
            <div className="flex items-center gap-1.5 shrink-0">
              {/* Gatilho do Simulador Temporal */}
              <button
                type="button"
                onClick={() => setShowSimPopover((prev) => !prev)}
                title="Horário Avaliado / Simulador de Turnos"
                className={`inline-flex items-center gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-bold border transition ${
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
                  setActiveOverlay(
                    activeOverlay === 'AGENDA' ? null : 'AGENDA'
                  )
                }
                title="Minha Agenda (Professor / Turma)"
                className={`inline-flex items-center gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-bold border transition ${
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
                  setActiveOverlay(
                    activeOverlay === 'OPERATIONS' ? null : 'OPERATIONS'
                  )
                }
                title="Registrar Alteração Operacional (Impedimento / Transferência)"
                className={`inline-flex items-center gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-bold border transition ${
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
                className={`inline-flex items-center gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-bold border transition ${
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
                  className="inline-flex items-center gap-1.5 px-2.5 py-2.5 rounded-xl text-xs font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 transition"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openLoginModal}
                  title="Entrar (Aluno / Professor / Admin)"
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-extrabold bg-sky-500 hover:bg-sky-400 text-slate-950 transition shadow-sm"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Entrar</span>
                </button>
              )}
            </div>
          </search>

          {/* Popover Compacto de Simulação de Horário (quando clicado no ícone de relógio) */}
          {showSimPopover && (
            <div className="mt-2.5 p-3 rounded-xl bg-slate-950/95 border border-slate-800 text-xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-300 font-semibold flex items-center gap-1.5">
                  <CalendarClock
                    className="w-4 h-4 text-sky-400"
                    aria-hidden="true"
                  />
                  Avaliado em:{' '}
                  <strong className="text-white">
                    {occupancyData?.evaluatedAt.dayOfWeekLabel ?? '...'},{' '}
                    {occupancyData?.evaluatedAt.formattedBR ?? '...'}
                  </strong>
                  {isFetching && (
                    <Radio
                      className="w-3.5 h-3.5 text-sky-400 animate-spin"
                      aria-hidden="true"
                    />
                  )}
                </span>

                <button
                  type="button"
                  onClick={() => setShowSimPopover(false)}
                  className="text-slate-400 hover:text-white text-[11px] font-bold"
                >
                  Fechar ✕
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSimulatedAt(undefined);
                    setShowSimPopover(false);
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition ${
                    !simulatedAt
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Agora (Tempo Real)
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetTime('19:30')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition ${
                    simulatedAt && simTime === '19:30'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Play className="w-3 h-3" aria-hidden="true" />
                  1º Horário (19:30)
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetTime('21:00')}
                  className={`px-2.5 py-1.5 rounded-lg font-bold transition ${
                    simulatedAt && simTime === '21:00'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Intervalo (21:00)
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetTime('21:30')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition ${
                    simulatedAt && simTime === '21:30'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Play className="w-3 h-3" aria-hidden="true" />
                  2º Horário (21:30)
                </button>
                <button
                  type="button"
                  onClick={() => applyPresetTime('23:00')}
                  className={`px-2.5 py-1.5 rounded-lg font-bold transition ${
                    simulatedAt && simTime === '23:00'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Pós-Aula (23:00)
                </button>

                <label htmlFor={simDateId} className="sr-only">
                  Data da simulação
                </label>
                <input
                  id={simDateId}
                  type="date"
                  value={simDate}
                  onChange={(e) => {
                    const nextDate = e.target.value;
                    setSimDate(nextDate);
                    if (nextDate && simTime) {
                      setSimulatedAt(`${nextDate}T${simTime}:00-03:00`);
                    }
                  }}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
                />

                <label htmlFor={simTimeId} className="sr-only">
                  Horário da simulação
                </label>
                <input
                  id={simTimeId}
                  type="time"
                  value={simTime}
                  onChange={(e) => {
                    const nextTime = e.target.value;
                    setSimTime(nextTime);
                    if (simDate && nextTime) {
                      setSimulatedAt(`${simDate}T${nextTime}:00-03:00`);
                    }
                  }}
                  className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-200"
                />
              </div>
            </div>
          )}

          {/* Filtros Rápidos (Blocos 1 a 7 + Status + Seletor Rápido da Turma do Aluno) */}
          <div className="flex items-center gap-1.5 mt-2.5 overflow-x-auto no-scrollbar pb-0.5 text-xs">
            {/* Seletor Rápido de Turma integrado aos Chips */}
            <div className="inline-flex items-center gap-1 bg-sky-500/15 border border-sky-500/35 rounded-lg px-2 py-1 shrink-0">
              <GraduationCap
                className="w-3.5 h-3.5 text-sky-400 shrink-0"
                aria-hidden="true"
              />
              <label htmlFor={studentTurmaSelectId} className="sr-only">
                Selecionar Minha Turma de Engenharia de Software
              </label>
              <select
                id={studentTurmaSelectId}
                value={studentClassGroup}
                onChange={(e) => handleSelectStudentTerm(e.target.value)}
                className="bg-transparent text-sky-300 font-bold text-xs focus:outline-none cursor-pointer"
              >
                {OFFICIAL_CLASS_GROUPS.map((turma) => (
                  <option
                    key={turma}
                    value={turma}
                    className="bg-slate-900 text-slate-100"
                  >
                    {turma}
                  </option>
                ))}
              </select>
            </div>

            {FILTER_CHIPS.map((chip) => {
              const isActive = activeFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setActiveFilter(chip.key)}
                  className={`px-2.5 py-1.5 rounded-lg font-medium transition whitespace-nowrap flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-sky-500 text-slate-950 font-bold shadow-sm'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700/70 border border-slate-700/50'
                  }`}
                >
                  {chip.dotClass && (
                    <span
                      className={`w-2 h-2 rounded-full ${chip.dotClass}`}
                    />
                  )}
                  {chip.label}
                </button>
              );
            })}
          </div>

          {/* Dropdown de Autocomplete com Resultados da Busca */}
          {isSearchDropdownOpen && searchTerm.trim().length > 0 && (
            <div
              id="search-results-dropdown"
              className="mt-2 pt-2 border-t border-slate-800 max-h-72 overflow-y-auto custom-scroll space-y-1"
            >
              {searchDropdownResults.length === 0 ? (
                <div className="p-3 text-xs text-slate-400 text-center">
                  Nenhum ambiente, professor ou turma encontrado para &ldquo;
                  <strong className="text-white">{searchTerm}</strong>&rdquo;
                </div>
              ) : (
                searchDropdownResults.map((node) => {
                  const isBusy = node.status === 'OCCUPIED';
                  const isBlocked =
                    node.status === 'BLOCKED' || node.status === 'UNUSABLE';
                  return (
                    <button
                      key={node.code}
                      type="button"
                      onClick={() => {
                        setIsSearchDropdownOpen(false);
                        handleFocusAndSelectNode(node.code);
                      }}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-slate-800/90 cursor-pointer flex items-center justify-between transition"
                    >
                      <div className="flex items-start gap-2.5">
                        <span
                          style={{ backgroundColor: node.hexColor }}
                          className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0"
                        />
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <span>{node.name}</span>
                            <span className="text-[10px] font-semibold text-sky-400">
                              ({node.sector})
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-300 font-medium line-clamp-1">
                            {node.subjectName}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {node.professorName} • {node.classGroupName}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                            isBlocked
                              ? 'bg-amber-500/15 text-amber-300'
                              : isBusy
                                ? 'bg-sky-500/15 text-sky-300'
                                : 'bg-emerald-500/15 text-emerald-300'
                          }`}
                        >
                          {node.statusLabel}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </header>

      {/* ========================================================= */}
      {/* 3. CARD FLUTUANTE DE AVISO DA PRÓXIMA AULA DO ALUNO       */}
      {/* ("Cheguei na faculdade e quero ir direto para minha aula") */}
      {/* ========================================================= */}
      {studentSmartGuide && (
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
                onClick={() =>
                  setIsStudentToastMinimized((prev) => !prev)
                }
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
                      {studentSmartGuide.startTime} -{' '}
                      {studentSmartGuide.endTime}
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
                      Transferida da Sala {studentSmartGuide.originRoomCode}{' '}
                      para a{' '}
                      <strong>
                        Sala {studentSmartGuide.environment.code}
                      </strong>
                      !
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleFocusAndSelectNode(
                        studentSmartGuide.environment.code
                      )
                    }
                    className="flex-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold py-2 px-2.5 rounded-xl text-[11px] flex items-center justify-center gap-1.5 transition"
                  >
                    <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                    Focar Sala {studentSmartGuide.environment.code}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const code = studentSmartGuide.environment.code;
                      setSelectedRoomCode(code);
                      setActiveRouteTargetCode(code);
                      mapRef.current?.traceRouteToNode(code);
                    }}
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
      )}

      {/* ========================================================= */}
      {/* 4. CONTROLES DE ZOOM E CENTRALIZAÇÃO                      */}
      {/* ========================================================= */}
      <aside className="fixed right-4 md:right-6 bottom-24 md:bottom-8 flex flex-col gap-2 z-30 pointer-events-auto">
        <button
          id="btn-zoom-in"
          type="button"
          onClick={() => mapRef.current?.zoomIn()}
          title="Aproximar Zoom"
          className="w-11 h-11 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 text-slate-200 hover:text-white hover:bg-slate-800 shadow-xl flex items-center justify-center transition active:scale-95"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
              d="M12 6v12m6-6H6"
            />
          </svg>
        </button>

        <button
          id="btn-zoom-out"
          type="button"
          onClick={() => mapRef.current?.zoomOut()}
          title="Afastar Zoom"
          className="w-11 h-11 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 text-slate-200 hover:text-white hover:bg-slate-800 shadow-xl flex items-center justify-center transition active:scale-95"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.2"
              d="M18 12H6"
            />
          </svg>
        </button>

        <button
          id="btn-recenter"
          type="button"
          onClick={() => mapRef.current?.recenterCampus()}
          title="Centralizar Campus UNIFIO"
          className="w-11 h-11 rounded-xl bg-slate-900/85 backdrop-blur-md border border-slate-700/70 text-sky-400 hover:text-sky-300 hover:bg-slate-800 shadow-xl flex items-center justify-center transition active:scale-95"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
        </button>
      </aside>

      {/* ========================================================= */}
      {/* 5. CARD FLUTUANTE DE DETALHES DA SALA / BLOCO             */}
      {/* ========================================================= */}
      <section
        id="room-card"
        aria-label="Detalhes do Ambiente Selecionado"
        className={`fixed bottom-4 md:bottom-6 left-4 md:left-6 w-[calc(100%-2rem)] md:w-96 z-40 transform transition-all duration-300 ease-out ${
          selectedNode
            ? 'translate-y-0 opacity-100 pointer-events-auto'
            : 'translate-y-32 opacity-0 pointer-events-none'
        }`}
      >
        {selectedNode && (
          <div className="bg-slate-900/95 backdrop-blur-2xl border border-slate-700/80 shadow-2xl rounded-2xl p-5 text-slate-200 max-h-[78vh] overflow-y-auto custom-scroll">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3.5">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2
                    id="card-room-title"
                    className="text-lg font-bold text-white tracking-tight"
                  >
                    {selectedNode.name}
                  </h2>
                  <span
                    id="card-room-badge"
                    style={{
                      borderColor: `${selectedNode.hexColor}66`,
                      backgroundColor: `${selectedNode.hexColor}22`,
                      color: selectedNode.hexColor,
                    }}
                    className="px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wider uppercase border"
                  >
                    {selectedNode.statusLabel}
                  </span>
                </div>
                <p
                  id="card-room-subtitle"
                  className="text-xs text-slate-400 font-medium mt-0.5"
                >
                  {selectedNode.sector}
                </p>
              </div>

              <button
                id="card-close-btn"
                type="button"
                onClick={() => {
                  setSelectedRoomCode(null);
                  setActiveRouteTargetCode(null);
                }}
                aria-label="Fechar detalhes da sala"
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3 py-3.5 text-xs">
              {/* Atividade / Disciplina */}
              <div className="flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 shrink-0 mt-0.5">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">
                    Atividade / Disciplina:
                  </span>
                  <span
                    id="card-subject"
                    className="font-semibold text-slate-100 text-sm"
                  >
                    {selectedNode.subjectName}
                  </span>
                </div>
              </div>

              {/* Docente / Responsável + Turma */}
              <div className="flex items-start gap-2.5">
                <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0 mt-0.5">
                  <User className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="flex-1">
                  <span className="text-slate-400 block text-[11px]">
                    Docente / Turma:
                  </span>
                  <span
                    id="card-teacher"
                    className="font-medium text-slate-200 block"
                  >
                    {selectedNode.professorName}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-sky-300 font-bold mt-0.5">
                    <Users className="w-3 h-3" aria-hidden="true" />
                    {selectedNode.classGroupName}
                  </span>
                </div>
              </div>

              {/* Grid de Horário e Capacidade */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">
                    Horário
                  </span>
                  <span
                    id="card-schedule"
                    className="font-semibold text-slate-100 text-xs"
                  >
                    {selectedNode.scheduleLabel}
                  </span>
                </div>
                <div className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">
                    Capacidade
                  </span>
                  <span
                    id="card-capacity"
                    className="font-semibold text-slate-100 text-xs"
                  >
                    {selectedNode.capacityLabel}
                  </span>
                </div>
              </div>

              {/* Accordion Obrigatório "Alterações ↓" (RN05, RN08, RN09) */}
              {(selectedEnv?.activeChange || selectedEnv?.activeImpediment) && (
                <details
                  open
                  className="rounded-xl bg-amber-500/10 border border-amber-500/35 p-3 text-amber-100"
                >
                  <summary className="cursor-pointer font-extrabold text-amber-300 flex items-center justify-between text-xs select-none">
                    <span className="inline-flex items-center gap-1.5">
                      <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
                      Alterações ↓
                    </span>
                    <span className="text-[10px] uppercase tracking-wider bg-amber-500/20 px-2 py-0.5 rounded-full">
                      Ativa
                    </span>
                  </summary>

                  <div className="mt-2.5 pt-2 border-t border-amber-500/20 space-y-2 text-[11px]">
                    {selectedEnv.activeImpediment && (
                      <div>
                        <span className="text-amber-300 font-bold block">
                          Motivo do Impedimento:
                        </span>
                        <span>{selectedEnv.activeImpediment.reason}</span>
                      </div>
                    )}

                    {selectedEnv.activeChange && (
                      <div className="space-y-1.5">
                        <p className="font-semibold text-amber-100 leading-relaxed">
                          {selectedEnv.activeChange.formattedNotice}
                        </p>
                        <div className="flex items-center gap-2 pt-1">
                          {selectedEnv.code ===
                            selectedEnv.activeChange.originEnvironmentCode &&
                          selectedEnv.activeChange
                            .destinationEnvironmentCode ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleFocusAndSelectNode(
                                  selectedEnv.activeChange!
                                    .destinationEnvironmentCode!
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-bold text-[11px] hover:bg-amber-300 transition"
                            >
                              Ir para Sala de Destino (
                              {
                                selectedEnv.activeChange
                                  .destinationEnvironmentCode
                              }
                              ) →
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleFocusAndSelectNode(
                                  selectedEnv.activeChange!
                                    .originEnvironmentCode
                                )
                              }
                              className="px-2.5 py-1 rounded-lg bg-slate-800 text-amber-300 border border-amber-500/40 font-bold text-[11px] hover:bg-slate-700 transition"
                            >
                              ← Ver Sala de Origem (
                              {selectedEnv.activeChange.originEnvironmentCode})
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Botão Admin de Liberação Rápida (RN15) */}
                    {isAdmin && selectedEnv.activeImpediment && (
                      <div className="pt-2 border-t border-amber-500/20 flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          disabled={
                            releasingId === selectedEnv.activeImpediment.id
                          }
                          onClick={() =>
                            handleReleaseImpediment(
                              selectedEnv.activeImpediment!.id,
                              true
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-2.5 py-1.5 text-[11px] transition disabled:opacity-50"
                        >
                          <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                          Liberar e Reverter Aula
                        </button>
                      </div>
                    )}
                  </div>
                </details>
              )}

              {releaseFeedback && (
                <div className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold">
                  {releaseFeedback}
                </div>
              )}
            </div>

            {/* Botões de Rota a Pé da Portaria + Ação Operacional */}
            <div className="flex items-center gap-2 pt-1">
              {activeRouteTargetCode !== selectedNode.code ? (
                <button
                  id="btn-route"
                  type="button"
                  onClick={() => {
                    setActiveRouteTargetCode(selectedNode.code);
                    mapRef.current?.traceRouteToNode(selectedNode.code);
                  }}
                  className="flex-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 transition active:scale-95"
                >
                  <Navigation className="w-4 h-4" aria-hidden="true" />
                  <span>Como Chegar (Desde a Portaria)</span>
                </button>
              ) : (
                <button
                  id="btn-clear-route"
                  type="button"
                  onClick={() => {
                    setActiveRouteTargetCode(null);
                    mapRef.current?.focusNode(selectedNode.code);
                  }}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-3 rounded-xl text-xs transition border border-slate-700"
                >
                  Limpar Rota no Mapa
                </button>
              )}

              {selectedEnv && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateToOperation(
                      selectedEnv.id,
                      selectedEnv.currentOccupation?.scheduleId
                    )
                  }
                  title="Registrar Impedimento ou Transferência para esta sala"
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-3 rounded-xl text-xs transition border border-slate-700 shrink-0"
                >
                  <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Box Informativo da Rota Ativa */}
            {activeRouteTargetCode === selectedNode.code && (
              <div
                id="route-info-box"
                className="mt-2.5 p-2 bg-sky-950/50 border border-sky-800/40 rounded-lg text-[11px] text-sky-200 flex items-center justify-between"
              >
                <span id="route-desc-text">
                  📍 Trajeto via Rotatória Interna / Anel Viário
                </span>
                <span id="route-time-text" className="font-bold text-sky-400">
                  {selectedNode.walkTime}
                </span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ========================================================= */}
      {/* 6. LEGENDA FLUTUANTE                                      */}
      {/* ========================================================= */}
      <div className="fixed bottom-4 right-20 hidden lg:flex items-center gap-4 bg-slate-900/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-slate-800 text-[11px] text-slate-300 pointer-events-none z-20">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
          <span>Em Aula / Ocupado</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span>Disponível / Livre</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span>Impedido / Transferido</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
          <span>Inutilizável</span>
        </div>
      </div>
    </div>
  );
};
