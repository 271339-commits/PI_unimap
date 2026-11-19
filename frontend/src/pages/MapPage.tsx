import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { extractApiErrorMessage, releaseImpedimentRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CampusMap2D, CampusMap2DHandle } from '../components/CampusMap2D';
import {
  FloatingOverlayTab, MapFloatingHeader, MapRoomDetailsCard,
  MapStatusLegend, MapStudentGuideCard, MapZoomControls, useMapSearchAndGuide,
} from '../components/map';
import { findStudentTargetRoomCode } from '../components/map/mapSearchAndGuideUtils';

export type { FloatingOverlayTab };

interface MapPageProps {
  simulatedAt: string | undefined;
  setSimulatedAt: (isoOrUndefined: string | undefined) => void;
  selectedRoomCode: string | null;
  setSelectedRoomCode: (code: string | null) => void;
  focusRequest?: { code: string; nonce: number } | null;
  onNavigateToOperation: (environmentId: string, scheduleId?: string) => void;
  activeOverlay: FloatingOverlayTab;
  setActiveOverlay: (overlay: FloatingOverlayTab) => void;
  socketConnected: boolean;
}

export const MapPage: React.FC<MapPageProps> = ({
  simulatedAt, setSimulatedAt, selectedRoomCode, setSelectedRoomCode,
  focusRequest, onNavigateToOperation, activeOverlay, setActiveOverlay, socketConnected,
}) => {
  const { isAdmin, studentClassGroup, setStudentClassGroup } = useAuth();
  const queryClient = useQueryClient();
  const mapRef = useRef<CampusMap2DHandle | null>(null);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [activeRouteTargetCode, setActiveRouteTargetCode] = useState<string | null>(null);
  const [releasingId, setReleasingId] = useState<string | null>(null);
  const [releaseFeedback, setReleaseFeedback] = useState<string | null>(null);

  const {
    occupancyData, isFetching, allEvaluatedEnvironments,
    searchDropdownResults, highlightedSearchCodes, studentSmartGuide, selectedNode,
    simulationPresets, dynamicBlockFilterKeys,
  } = useMapSearchAndGuide({ simulatedAt, searchTerm, studentClassGroup, selectedRoomCode });

  const handleFocusAndSelectNode = (code: string) => {
    setSelectedRoomCode(code);
    setActiveRouteTargetCode(null);
    setReleaseFeedback(null);
    mapRef.current?.focusNode(code);
  };

  useEffect(() => {
    if (!focusRequest?.code) return;
    setActiveRouteTargetCode(null);
    setReleaseFeedback(null);
    mapRef.current?.focusNode(focusRequest.code);
  }, [focusRequest]);

  const handleSelectStudentTerm = (term: string) => {
    setStudentClassGroup(term);
    const targetRoomCode = findStudentTargetRoomCode(allEvaluatedEnvironments, term);
    if (targetRoomCode) {
      handleFocusAndSelectNode(targetRoomCode);
    }
  };

  const handleReleaseImpediment = async (impedimentId: string, revertTransfers: boolean) => {
    setReleasingId(impedimentId);
    setReleaseFeedback(null);
    try {
      await releaseImpedimentRequest(impedimentId, revertTransfers, simulatedAt);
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

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden text-slate-100 bg-[#070b14]">
      {/* 1. MAPA VETORIAL DO CAMPUS UNIFIO (100vw, 100dvh) */}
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

      {/* 2. BARRA SUPERIOR FLUTUANTE (BUSCA E NAVEGAÇÃO UNIFIO) */}
      <MapFloatingHeader
        socketConnected={socketConnected}
        searchTerm={searchTerm}
        onChangeSearchTerm={setSearchTerm}
        searchDropdownResults={searchDropdownResults}
        activeFilter={activeFilter}
        onSelectFilter={setActiveFilter}
        onResetAndRecenter={() => {
          setActiveFilter('all');
          mapRef.current?.recenterCampus();
        }}
        onSelectRoomAndFocus={handleFocusAndSelectNode}
        onSelectStudentTerm={handleSelectStudentTerm}
        simulatedAt={simulatedAt}
        setSimulatedAt={setSimulatedAt}
        evaluatedDayOfWeekLabel={occupancyData?.evaluatedAt.dayOfWeekLabel}
        evaluatedFormattedBR={occupancyData?.evaluatedAt.formattedBR}
        isFetching={isFetching}
        activeOverlay={activeOverlay}
        setActiveOverlay={setActiveOverlay}
        simulationPresets={simulationPresets}
        dynamicBlockFilterKeys={dynamicBlockFilterKeys}
      />

      {/* 3. CARD FLUTUANTE DE AVISO DA PRÓXIMA AULA DO ALUNO */}
      {studentSmartGuide && (
        <MapStudentGuideCard
          studentSmartGuide={studentSmartGuide}
          studentClassGroup={studentClassGroup}
          hasSelectedRoom={Boolean(selectedNode)}
          onFocusRoom={handleFocusAndSelectNode}
          onTraceRouteToRoom={(code) => {
            setSelectedRoomCode(code);
            setActiveRouteTargetCode(code);
            mapRef.current?.traceRouteToNode(code);
          }}
        />
      )}

      {/* 4. CONTROLES DE ZOOM E CENTRALIZAÇÃO */}
      <MapZoomControls
        hasSelectedRoom={Boolean(selectedNode)}
        onZoomIn={() => mapRef.current?.zoomIn()}
        onZoomOut={() => mapRef.current?.zoomOut()}
        onRecenter={() => mapRef.current?.recenterCampus()}
      />

      {/* 5. CARD FLUTUANTE DE DETALHES DA SALA / BLOCO */}
      <MapRoomDetailsCard
        selectedNode={selectedNode}
        activeRouteTargetCode={activeRouteTargetCode}
        isAdmin={isAdmin}
        releasingId={releasingId}
        releaseFeedback={releaseFeedback}
        onClose={() => {
          setSelectedRoomCode(null);
          setActiveRouteTargetCode(null);
        }}
        onFocusRoom={handleFocusAndSelectNode}
        onTraceRoute={(code) => {
          setActiveRouteTargetCode(code);
          mapRef.current?.traceRouteToNode(code);
        }}
        onClearRoute={(code) => {
          setActiveRouteTargetCode(null);
          mapRef.current?.focusNode(code);
        }}
        onNavigateToOperation={onNavigateToOperation}
        onReleaseImpediment={handleReleaseImpediment}
      />

      {/* 6. LEGENDA FLUTUANTE */}
      <MapStatusLegend hasSelectedRoom={Boolean(selectedNode)} />
    </div>
  );
};
