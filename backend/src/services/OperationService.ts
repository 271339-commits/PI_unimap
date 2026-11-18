import {
  listActiveOperationsAndImpediments as listActiveOperationsAndImpedimentsUseCase,
  registerOperation as registerOperationUseCase,
  releaseImpediment as releaseImpedimentUseCase,
  revokeOperationalChange as revokeOperationalChangeUseCase,
} from './operations';
import type { RegisterOperationInput } from './operations';

export type { RegisterOperationInput };

export class OperationService {
  /**
   * Executa em transactionRepository.runInTransaction() atômico o registro de alteração
   * operacional (transferência de sala ou cancelamento) e, opcionalmente, o bloqueio (Impediment) da sala de origem.
   * Valida conflitos (RN10, RN05, RN06, RN07) na sala de destino antes de persistir,
   * grava log em AuditHistory (RN08, RN09) e emite evento WebSocket occupancy:updated.
   */
  async registerOperation(input: RegisterOperationInput, adminUserId: string) {
    return registerOperationUseCase(input, adminUserId);
  }

  /**
   * Libera um ambiente impedido (US26), grava AuditHistory e emite occupancy:updated.
   */
  async releaseImpediment(
    impedimentId: string,
    adminUserId: string,
    revertAssociatedTransfers = false,
    referenceAt?: Date | string
  ) {
    return releaseImpedimentUseCase(
      impedimentId,
      adminUserId,
      revertAssociatedTransfers,
      referenceAt
    );
  }

  /**
   * Encerra/revoga logicamente uma alteração operacional ativa (RN09).
   */
  async revokeOperationalChange(
    changeId: string,
    adminUserId: string,
    referenceAt?: Date | string
  ) {
    return revokeOperationalChangeUseCase(changeId, adminUserId, referenceAt);
  }

  /**
   * Lista impedimentos ativos e alterações operacionais ativas para gerenciamento administrativo.
   */
  async listActiveOperationsAndImpediments(referenceAt?: Date | string) {
    return listActiveOperationsAndImpedimentsUseCase(referenceAt);
  }
}

export const operationService = new OperationService();
