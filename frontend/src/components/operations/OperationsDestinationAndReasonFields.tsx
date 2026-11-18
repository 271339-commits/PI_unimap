import React from 'react';
import { ArrowRightLeft } from 'lucide-react';
import type {
  EvaluatedEnvironmentDTO,
  OperationalChangeType,
} from '../../types/api';
import { getEnvironmentStatusPresentation } from '../../utils/occupancyPresentation';

export interface OperationsDestinationAndReasonFieldsProps {
  operationType: OperationalChangeType;
  destinationEnvironmentId: string;
  destinationCandidates: EvaluatedEnvironmentDTO[];
  reason: string;
  isSubmitting: boolean;
  onDestinationEnvironmentChange: (value: string) => void;
  onReasonChange: (value: string) => void;
}

export const OperationsDestinationAndReasonFields: React.FC<
  OperationsDestinationAndReasonFieldsProps
> = ({
  operationType,
  destinationEnvironmentId,
  destinationCandidates,
  reason,
  isSubmitting,
  onDestinationEnvironmentChange,
  onReasonChange,
}) => {
  return (
    <>
      {/* 5. Sala de Destino (apenas quando ROOM_TRANSFER) com prevenção visual de indisponíveis */}
      {operationType === 'ROOM_TRANSFER' && (
        <div className="space-y-1.5">
          <label
            htmlFor="dest-env-select"
            className="block text-sm font-bold text-slate-800"
          >
            5. Sala de Destino (Salas Livres destacadas)
          </label>
          <select
            id="dest-env-select"
            name="destinationEnvironmentId"
            value={destinationEnvironmentId}
            onChange={(e) => onDestinationEnvironmentChange(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-medium text-slate-900 bg-white focus:border-blue-600 focus:outline-none"
          >
            {destinationCandidates.map((dest) => {
              const isFree = dest.status === 'FREE';
              const statusText = getEnvironmentStatusPresentation(
                dest.status
              ).statusLabel;
              return (
                <option
                  key={dest.id}
                  value={dest.id}
                  disabled={
                    dest.status === 'BLOCKED' || dest.status === 'UNUSABLE'
                  }
                >
                  {dest.name} —{' '}
                  {isFree
                    ? '✓ Livre (Disponível)'
                    : `⚠ ${statusText} (${
                        dest.currentOccupation?.classGroupName ||
                        dest.activeImpediment?.reason ||
                        'Indisponível'
                      })`}
                </option>
              );
            })}
          </select>
          <p className="text-xs text-slate-500">
            Salas impedidas (`BLOCKED`) ou inutilizáveis (`UNUSABLE`) são
            bloqueadas conforme RN05 e RN07.
          </p>
        </div>
      )}

      {/* 6. Motivo da Alteração */}
      <div className="space-y-1.5">
        <label
          htmlFor="operation-reason-input"
          className="block text-sm font-bold text-slate-800"
        >
          6. Motivo da Alteração / Impedimento
        </label>
        <input
          id="operation-reason-input"
          name="reason"
          type="text"
          required
          placeholder="Ex: Manutenção no projetor, falha no ar-condicionado..."
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
        />
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-blue-700 disabled:opacity-60 shadow-sm transition-colors"
        >
          <ArrowRightLeft className="w-4 h-4" aria-hidden="true" />
          {isSubmitting
            ? 'Executando Transação Atômica...'
            : 'Confirmar Alteração Operacional'}
        </button>
      </div>
    </>
  );
};
