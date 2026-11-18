import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchEnvironmentsOccupancy } from '../../services/api';
import { EvaluatedEnvironmentDTO } from '../../types/api';
import {
  buildSpatialNodes,
  SpatialLandmarkInfo,
} from '../../constants/mapConfig';
import {
  filterSpatialNodesForSearch,
  resolveStudentSmartGuide,
  StudentSmartGuideInfo,
} from './mapSearchAndGuideUtils';

export type FloatingOverlayTab =
  | 'AGENDA'
  | 'OPERATIONS'
  | 'HISTORY_CRUD'
  | null;

export type { StudentSmartGuideInfo };
export { getTodayDateStringSP } from '../../utils/timezone';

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

  const {
    results: searchDropdownResults,
    highlightedCodes: highlightedSearchCodes,
  } = useMemo(
    () => filterSpatialNodesForSearch(spatialNodes, searchTerm),
    [spatialNodes, searchTerm]
  );

  const studentSmartGuide: StudentSmartGuideInfo | null = useMemo(
    () => resolveStudentSmartGuide(allEvaluatedEnvironments, studentClassGroup),
    [allEvaluatedEnvironments, studentClassGroup]
  );

  const selectedNode: SpatialLandmarkInfo | null = useMemo(() => {
    if (!selectedRoomCode) return null;
    return (
      spatialNodes.find(
        (n) => n.code === selectedRoomCode || n.id === selectedRoomCode
      ) ?? null
    );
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
