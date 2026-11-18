import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  extractApiErrorMessage,
  fetchActiveOperations,
  fetchEnvironmentsOccupancy,
  fetchSchedulesAgenda,
  registerOperationalChange,
  releaseImpedimentRequest,
  revokeOperationRequest,
} from '../../services/api';
import type { OperationalChangeType } from '../../types/api';
import { getSaoPauloDayOfWeek } from '../../utils/timezone';
import {
  filterDestinationCandidates,
  filterOriginSchedules,
  pickDefaultDestinationCandidate,
  pickDefaultOriginEnvironment,
  type ImpedimentMode,
} from './operationsHelpers';

export interface UseOperationsAdminOptions {
  isAdmin: boolean;
  preselectedEnvironmentId?: string;
  preselectedScheduleId?: string;
  simulatedAt: string | undefined;
}

export function useOperationsAdmin({
  isAdmin,
  preselectedEnvironmentId,
  preselectedScheduleId,
  simulatedAt,
}: UseOperationsAdminOptions) {
  const queryClient = useQueryClient();

  const [originEnvironmentId, setOriginEnvironmentId] = useState(preselectedEnvironmentId || '');
  const [selectedScheduleId, setSelectedScheduleId] = useState(preselectedScheduleId || '');
  const [operationType, setOperationType] = useState<OperationalChangeType>('ROOM_TRANSFER');
  const [impedimentMode, setImpedimentMode] = useState<ImpedimentMode>('BLOCKED');
  const [destinationEnvironmentId, setDestinationEnvironmentId] = useState('');
  const [selectedDayOfWeek, setSelectedDayOfWeek] = useState(() =>
    getSaoPauloDayOfWeek(simulatedAt)
  );
  const [reason, setReason] = useState('Manutenção no projetor');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setSelectedDayOfWeek(getSaoPauloDayOfWeek(simulatedAt));
  }, [simulatedAt]);

  const { data: occupancyData } = useQuery({
    queryKey: ['occupancy', '', '', '', '', simulatedAt],
    queryFn: () => fetchEnvironmentsOccupancy({ at: simulatedAt }),
  });

  const { data: agendaData } = useQuery({
    queryKey: ['agenda', selectedDayOfWeek, '', '', '', simulatedAt],
    queryFn: () => fetchSchedulesAgenda({ dayOfWeek: selectedDayOfWeek, at: simulatedAt }),
  });

  const { data: activeOps } = useQuery({
    queryKey: ['active-operations', simulatedAt],
    queryFn: () => fetchActiveOperations({ at: simulatedAt }),
    enabled: isAdmin,
  });

  const environments = useMemo(() => occupancyData?.environments ?? [], [occupancyData]);
  const allSchedules = useMemo(() => agendaData?.items ?? [], [agendaData]);

  useEffect(() => {
    if (preselectedEnvironmentId) setOriginEnvironmentId(preselectedEnvironmentId);
    if (preselectedScheduleId) setSelectedScheduleId(preselectedScheduleId);
  }, [preselectedEnvironmentId, preselectedScheduleId]);

  useEffect(() => {
    if (!originEnvironmentId && environments.length > 0) {
      const defaultEnv = pickDefaultOriginEnvironment(environments);
      if (defaultEnv) setOriginEnvironmentId(defaultEnv.id);
    }
  }, [environments, originEnvironmentId]);

  const schedulesForOrigin = useMemo(
    () => filterOriginSchedules(allSchedules, originEnvironmentId),
    [allSchedules, originEnvironmentId]
  );

  const destinationCandidates = useMemo(
    () => filterDestinationCandidates(environments, originEnvironmentId),
    [environments, originEnvironmentId]
  );

  useEffect(() => {
    if (!destinationEnvironmentId || destinationEnvironmentId === originEnvironmentId) {
      const freeRoom = pickDefaultDestinationCandidate(destinationCandidates);
      if (freeRoom) setDestinationEnvironmentId(freeRoom.id);
    }
  }, [destinationCandidates, destinationEnvironmentId, originEnvironmentId]);

  const invalidateOperationalQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['occupancy'] }),
      queryClient.invalidateQueries({ queryKey: ['agenda'] }),
      queryClient.invalidateQueries({ queryKey: ['active-operations'] }),
      queryClient.invalidateQueries({ queryKey: ['audit-history'] }),
    ]);
  };

  const executeAdminAction = async (action: () => Promise<unknown>, message: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await action();
      await invalidateOperationalQueries();
      setSuccessMsg(message);
    } catch (err) {
      setErrorMsg(extractApiErrorMessage(err));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await executeAdminAction(
        () =>
          registerOperationalChange({
            originEnvironmentId,
            scheduleId: selectedScheduleId || undefined,
            type: operationType,
            destinationEnvironmentId:
              operationType === 'ROOM_TRANSFER' ? destinationEnvironmentId : undefined,
            reason,
            dayOfWeek: selectedDayOfWeek,
            referenceAt: simulatedAt,
            applyOriginImpediment: impedimentMode !== 'NONE',
            impedimentSeverity: impedimentMode !== 'NONE' ? impedimentMode : undefined,
          }),
        'Alteração operacional registrada com sucesso em transação atômica e sincronizada via WebSocket!'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReleaseImpediment = (id: string, revert: boolean) =>
    executeAdminAction(
      () => releaseImpedimentRequest(id, revert, simulatedAt),
      'Ambiente liberado com sucesso!'
    );

  const handleRevokeChange = (id: string) =>
    executeAdminAction(
      () => revokeOperationRequest(id, simulatedAt),
      'Alteração operacional encerrada com sucesso!'
    );

  return {
    originEnvironmentId, setOriginEnvironmentId,
    selectedScheduleId, setSelectedScheduleId,
    operationType, setOperationType,
    impedimentMode, setImpedimentMode,
    destinationEnvironmentId, setDestinationEnvironmentId,
    selectedDayOfWeek, setSelectedDayOfWeek,
    reason, setReason,
    isSubmitting, errorMsg, setErrorMsg, successMsg,
    environments, schedulesForOrigin, destinationCandidates, activeOps,
    invalidateOperationalQueries,
    handleSubmit, handleReleaseImpediment, handleRevokeChange,
  };
}
