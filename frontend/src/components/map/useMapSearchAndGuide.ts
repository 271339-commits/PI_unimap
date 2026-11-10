import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchEnvironmentsOccupancy } from '../../services/api';
import { EvaluatedEnvironmentDTO } from '../../types/api';
import {
  buildSpatialNodes,
  SpatialLandmarkInfo,
} from '../../constants/mapConfig';

export type FloatingOverlayTab =
  | 'AGENDA'
  | 'OPERATIONS'
  | 'HISTORY_CRUD'
  | null;

export interface StudentSmartGuideInfo {
  mode: 'HAPPENING_NOW' | 'UPCOMING_TODAY';
  environment: EvaluatedEnvironmentDTO;
  subjectName: string;
  professorName: string;
  startTime: string;
  endTime: string;
  isTransferred: boolean;
  originRoomCode: string | null;
}

export function getTodayDateStringSP(): string {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return fmt.format(now);
}

interface UseMapSearchAndGuideParams {
  simulatedAt: string | undefined;
  searchTerm: string;
  studentClassGroup: string;
  selectedRoomCode: string | null;
}

export function useMapSearchAndGuide({
  simulatedAt,
  searchTerm,
  studentClassGroup,
  selectedRoomCode,
}: UseMapSearchAndGuideParams) {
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

  const studentSmartGuide: StudentSmartGuideInfo | null = useMemo(() => {
    if (!studentClassGroup) return null;

    const activeNowEnv = allEvaluatedEnvironments.find(
      (e) =>
        e.currentOccupation &&
        e.currentOccupation.classGroupName === studentClassGroup
    );

    if (activeNowEnv && activeNowEnv.currentOccupation) {
      return {
        mode: 'HAPPENING_NOW',
        environment: activeNowEnv,
        subjectName: activeNowEnv.currentOccupation.subjectName,
        professorName: activeNowEnv.currentOccupation.professorName,
        startTime: activeNowEnv.currentOccupation.startTime,
        endTime: activeNowEnv.currentOccupation.endTime,
        isTransferred: activeNowEnv.currentOccupation.isTransferred,
        originRoomCode: activeNowEnv.currentOccupation.originEnvironmentCode,
      };
    }

    const nextEnv = allEvaluatedEnvironments.find(
      (e) =>
        e.nextScheduledOccupation &&
        e.nextScheduledOccupation.classGroupName === studentClassGroup
    );

    if (nextEnv && nextEnv.nextScheduledOccupation) {
      return {
        mode: 'UPCOMING_TODAY',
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

  return {
    occupancyData,
    isFetching,
    allEvaluatedEnvironments,
    spatialNodes,
    searchDropdownResults,
    highlightedSearchCodes,
    studentSmartGuide,
    selectedNode,
  };
}

