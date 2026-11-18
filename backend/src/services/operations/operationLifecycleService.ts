import { auditRepository } from '../../repositories/audit.repository';
import { impedimentRepository } from '../../repositories/impediment.repository';
import { operationRepository } from '../../repositories/operation.repository';
import { scheduleRepository } from '../../repositories/schedule.repository';
import { transactionRepository } from '../../repositories/transaction.repository';
import { AppError } from '../../utils/errors';
import { extractSaoPauloParts, resolveSaoPauloReferenceDate } from '../../utils/timezone';
import { emitOccupancyUpdated } from '../../websocket/socket';
import {
  buildImpedimentReleasedAuditInput,
  buildOperationalChangeRevokedAuditInput,
} from './operationAuditBuilder';

/**
 * Libera um ambiente impedido (US26), grava AuditHistory em transação atômica
 * e emite occupancy:updated após o commit.
 */
export async function releaseImpediment(
  impedimentId: string,
  adminUserId: string,
  revertAssociatedTransfers = false,
  referenceAt?: Date | string
) {
  const refDate = resolveSaoPauloReferenceDate(referenceAt);
  const impediment = await impedimentRepository.findByIdWithEnvironment(impedimentId);

  if (!impediment) {
    throw new AppError('Impedimento não encontrado.', 404, 'IMPEDIMENT_NOT_FOUND');
  }

  if (impediment.releasedAt !== null) {
    throw new AppError('Este impedimento já foi liberado anteriormente.', 400, 'ALREADY_RELEASED');
  }

  const spNow = extractSaoPauloParts(refDate);

  const updated = await transactionRepository.runInTransaction(async (tx) => {
    const released = await impedimentRepository.release(impedimentId, refDate, adminUserId, tx);

    if (revertAssociatedTransfers) {
      const scheduleIds = await scheduleRepository.findIdsByEnvironmentId(
        impediment.environmentId,
        tx
      );
      await operationRepository.deactivateByScheduleIdsAfter(scheduleIds, refDate, tx);
    }

    await auditRepository.create(
      buildImpedimentReleasedAuditInput({
        impedimentId: released.id,
        environmentCode: released.environment.code,
        previousReason: released.reason,
        revertAssociatedTransfers,
        timeHHmm: spNow.timeHHmm,
        adminUserId,
      }),
      tx
    );

    return released;
  });

  emitOccupancyUpdated({
    reason: `Sala ${updated.environment.code} liberada de impedimento`,
    trigger: 'MANUAL_ADMIN',
    occurredAt: refDate.toISOString(),
    details: {
      environmentCode: updated.environment.code,
    },
  });

  return updated;
}

/**
 * Encerra/revoga logicamente uma alteração operacional ativa (RN09) em transação atômica
 * e emite occupancy:updated após o commit.
 */
export async function revokeOperationalChange(
  changeId: string,
  adminUserId: string,
  referenceAt?: Date | string
) {
  const refDate = resolveSaoPauloReferenceDate(referenceAt);
  const change = await operationRepository.findByIdWithDetails(changeId);

  if (!change) {
    throw new AppError('Alteração operacional não encontrada.', 404, 'CHANGE_NOT_FOUND');
  }

  const spNow = extractSaoPauloParts(refDate);

  const updated = await transactionRepository.runInTransaction(async (tx) => {
    const revoked = await operationRepository.revokeById(changeId, tx);

    await auditRepository.create(
      buildOperationalChangeRevokedAuditInput({
        changeId: change.id,
        classGroupName: change.schedule.lesson.classGroup.name,
        originEnvironmentCode: change.schedule.environment.code,
        destinationEnvironmentCode: change.destinationEnvironment?.code ?? null,
        timeHHmm: spNow.timeHHmm,
        adminUserId,
      }),
      tx
    );

    return revoked;
  });

  emitOccupancyUpdated({
    reason: `Alteração operacional revogada na Sala ${change.schedule.environment.code}`,
    trigger: 'MANUAL_ADMIN',
    occurredAt: refDate.toISOString(),
  });

  return updated;
}

/**
 * Lista impedimentos ativos e alterações operacionais ativas para gerenciamento administrativo.
 */
export async function listActiveOperationsAndImpediments(referenceAt?: Date | string) {
  const refDate = resolveSaoPauloReferenceDate(referenceAt);

  const [activeImpediments, activeChanges] = await Promise.all([
    impedimentRepository.findActive(refDate),
    operationRepository.findActive(refDate),
  ]);

  return {
    activeImpediments,
    activeChanges,
  };
}
