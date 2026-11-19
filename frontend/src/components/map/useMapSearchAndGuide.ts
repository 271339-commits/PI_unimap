import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchEnvironmentsOccupancy, fetchScheduleConfig } from '../../services/api';
import { EvaluatedEnvironmentDTO } from '../../types/api';
import {
  buildSpatialNodes,
  FILTER_CHIPS,
  parseSimulationPresets,
  SimulationPresetConfig,
  SpatialLandmarkInfo,
} from '../../constants/mapConfig';
import {
  filterSpatialNodesForSearch,
  resolveStudentSmartGuide,
  StudentSmartGuideInfo,
} from './mapSearchAndGuideUtils';

export type FloatingOverlayTab = 'AGENDA' | 'OPERATIONS' | 'HISTORY_CRUD' | null;
export type { StudentSmartGuideInfo };
export { getTodayDateStringSP } from '../../utils/timezone';

const KNOWN_FILTER_KEYS = new Set(FILTER_CHIPS.map((c) => c.key));

interface UseMapSearchAndGuideParams {
  simulatedAt: string | undefined;
  searchTerm: string;
  studentClassGroup: string;
  selectedRoomCode: string | null;
}

export function useMapSearchAndGuide({
  simulatedAt, searchTerm, studentClassGroup, selectedRoomCode,
}: UseMapSearchAndGuideParams) {
  const { data: occupancyData, isFetching } = useQuery({
    queryKey: ['occupancy', simulatedAt],
    queryFn: () => fetchEnvironmentsOccupancy({ at: simulatedAt }),
    refetchInterval: simulatedAt ? false : 30_000,
  });

  const { data: scheduleConfig } = useQuery({
    queryKey: ['schedule-config'],
    queryFn: fetchScheduleConfig,
    staleTime: 300_000,
  });

  const allEvaluatedEnvironments: EvaluatedEnvironmentDTO[] = occupancyData?.environments ?? [];

  const spatialNodes = useMemo(
    () => buildSpatialNodes(allEvaluatedEnvironments),
    [allEvaluatedEnvironments]
  );

  const { results: searchDropdownResults, highlightedCodes: highlightedSearchCodes } = useMemo(
    () => filterSpatialNodesForSearch(spatialNodes, searchTerm),
    [spatialNodes, searchTerm]
  );

  const studentSmartGuide: StudentSmartGuideInfo | null = useMemo(
    () => resolveStudentSmartGuide(allEvaluatedEnvironments, studentClassGroup),
    [allEvaluatedEnvironments, studentClassGroup]
  );

  const selectedNode: SpatialLandmarkInfo | null = useMemo(() => {
    if (!selectedRoomCode) return null;
    return spatialNodes.find((n) => n.code === selectedRoomCode || n.id === selectedRoomCode) ?? null;
  }, [spatialNodes, selectedRoomCode]);

  const simulationPresets: SimulationPresetConfig[] = useMemo(
    () =>
      scheduleConfig?.simulationPresets?.length
        ? scheduleConfig.simulationPresets
        : parseSimulationPresets(),
    [scheduleConfig]
  );

  const dynamicBlockFilterKeys = useMemo(
    () =>
      Array.from(
        new Set(
          spatialNodes
            .map((node) => node.blockFilterKey.trim())
            .filter((key) => key.length > 0 && !KNOWN_FILTER_KEYS.has(key))
        )
      ),
    [spatialNodes]
  );

  return {
    occupancyData,
    isFetching,
    allEvaluatedEnvironments,
    spatialNodes,
    searchDropdownResults,
    highlightedSearchCodes,
    studentSmartGuide,
    selectedNode,
    simulationPresets,
    dynamicBlockFilterKeys,
  };
}
