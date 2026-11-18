import React from 'react';
import {
  ActiveOperationsSidebar,
  OperationsRegistrationForm,
  OperationsRestrictedGuard,
  useOperationsAdmin,
} from '../components/operations';
import { useAuth } from '../context/AuthContext';

interface OperationsAdminPageProps {
  preselectedEnvironmentId?: string;
  preselectedScheduleId?: string;
  simulatedAt: string | undefined;
}

export const OperationsAdminPage: React.FC<OperationsAdminPageProps> = ({
  preselectedEnvironmentId,
  preselectedScheduleId,
  simulatedAt,
}) => {
  const { isAdmin, openLoginModal } = useAuth();
  const ops = useOperationsAdmin({
    isAdmin,
    preselectedEnvironmentId,
    preselectedScheduleId,
    simulatedAt,
  });

  if (!isAdmin) {
    return <OperationsRestrictedGuard onOpenLoginModal={openLoginModal} />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <OperationsRegistrationForm
        environments={ops.environments}
        schedulesForOrigin={ops.schedulesForOrigin}
        destinationCandidates={ops.destinationCandidates}
        originEnvironmentId={ops.originEnvironmentId}
        selectedScheduleId={ops.selectedScheduleId}
        selectedDayOfWeek={ops.selectedDayOfWeek}
        operationType={ops.operationType}
        impedimentMode={ops.impedimentMode}
        destinationEnvironmentId={ops.destinationEnvironmentId}
        reason={ops.reason}
        isSubmitting={ops.isSubmitting}
        errorMsg={ops.errorMsg}
        successMsg={ops.successMsg}
        onOriginEnvironmentChange={ops.setOriginEnvironmentId}
        onScheduleIdChange={ops.setSelectedScheduleId}
        onDayOfWeekChange={ops.setSelectedDayOfWeek}
        onOperationTypeChange={ops.setOperationType}
        onImpedimentModeChange={ops.setImpedimentMode}
        onDestinationEnvironmentChange={ops.setDestinationEnvironmentId}
        onReasonChange={ops.setReason}
        onClearError={() => ops.setErrorMsg(null)}
        onSubmit={ops.handleSubmit}
      />

      <ActiveOperationsSidebar
        activeOps={ops.activeOps}
        onReleaseImpediment={ops.handleReleaseImpediment}
        onRevokeChange={ops.handleRevokeChange}
      />
    </div>
  );
};
