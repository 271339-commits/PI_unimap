import React, { type FormEvent } from 'react';
import { AlertCircle, ArrowRightLeft, CheckCircle2 } from 'lucide-react';
import type {
  AgendaItemDTO,
  EvaluatedEnvironmentDTO,
  OperationalChangeType,
} from '../../types/api';
import type { ImpedimentMode } from './operationsHelpers';
import { OperationsScopeStepFields } from './OperationsScopeStepFields';
import { OperationsDestinationAndReasonFields } from './OperationsDestinationAndReasonFields';

export interface OperationsRegistrationFormProps {
  environments: EvaluatedEnvironmentDTO[];
  schedulesForOrigin: AgendaItemDTO[];
  destinationCandidates: EvaluatedEnvironmentDTO[];
  originEnvironmentId: string;
  selectedScheduleId: string;
  selectedDayOfWeek: number;
  operationType: OperationalChangeType;
  impedimentMode: ImpedimentMode;
  destinationEnvironmentId: string;
  reason: string;
  isSubmitting: boolean;
  errorMsg: string | null;
  successMsg: string | null;
  onOriginEnvironmentChange: (value: string) => void;
  onScheduleIdChange: (value: string) => void;
  onDayOfWeekChange: (value: number) => void;
  onOperationTypeChange: (value: OperationalChangeType) => void;
  onImpedimentModeChange: (value: ImpedimentMode) => void;
  onDestinationEnvironmentChange: (value: string) => void;
  onReasonChange: (value: string) => void;
  onClearError: () => void;
  onSubmit: (e: FormEvent) => void;
}

export const OperationsRegistrationForm: React.FC<
  OperationsRegistrationFormProps
> = ({
  environments,
  schedulesForOrigin,
  destinationCandidates,
  originEnvironmentId,
  selectedScheduleId,
  selectedDayOfWeek,
  operationType,
  impedimentMode,
  destinationEnvironmentId,
  reason,
  isSubmitting,
  errorMsg,
  successMsg,
  onOriginEnvironmentChange,
  onScheduleIdChange,
  onDayOfWeekChange,
  onOperationTypeChange,
  onImpedimentModeChange,
  onDestinationEnvironmentChange,
  onReasonChange,
  onClearError,
  onSubmit,
}) => {
  return (
    <section className="lg:col-span-7 rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ArrowRightLeft className="w-5 h-5 text-blue-400" aria-hidden="true" />
          <div>
            <h2 className="text-base font-extrabold">
              Registrar Alteração Operacional (Admin)
            </h2>
            <p className="text-xs text-slate-300">
              Transação atômica (`prisma.$transaction`) com validação de
              conflitos RN05, RN06, RN07 e RN10
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={onSubmit} method="POST" className="p-6 space-y-5">
        {errorMsg && (
          <div
            role="alert"
            aria-live="assertive"
            className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-800 flex items-start gap-2.5"
          >
            <AlertCircle
              className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800 flex items-start gap-2.5"
          >
            <CheckCircle2
              className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <span>{successMsg}</span>
          </div>
        )}

        <OperationsScopeStepFields
          environments={environments}
          schedulesForOrigin={schedulesForOrigin}
          originEnvironmentId={originEnvironmentId}
          selectedScheduleId={selectedScheduleId}
          selectedDayOfWeek={selectedDayOfWeek}
          operationType={operationType}
          impedimentMode={impedimentMode}
          onOriginEnvironmentChange={onOriginEnvironmentChange}
          onScheduleIdChange={onScheduleIdChange}
          onDayOfWeekChange={onDayOfWeekChange}
          onOperationTypeChange={onOperationTypeChange}
          onImpedimentModeChange={onImpedimentModeChange}
        />

        <OperationsDestinationAndReasonFields
          operationType={operationType}
          destinationEnvironmentId={destinationEnvironmentId}
          destinationCandidates={destinationCandidates}
          reason={reason}
          isSubmitting={isSubmitting}
          onDestinationEnvironmentChange={onDestinationEnvironmentChange}
          onReasonChange={(value) => {
            onReasonChange(value);
            if (errorMsg) onClearError();
          }}
        />
      </form>
    </section>
  );
};
