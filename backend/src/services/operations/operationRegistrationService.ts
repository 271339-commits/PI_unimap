import { ImpedimentSeverity, OperationalChangeType } from '@prisma/client';
import { auditRepository } from '../../repositories/audit.repository';
import { impedimentRepository } from '../../repositories/impediment.repository';
import { operationRepository } from '../../repositories/operation.repository';
import { transactionRepository } from '../../repositories/transaction.repository';
import { extractSaoPauloParts } from '../../utils/timezone';
import { emitOccupancyUpdated } from '../../websocket/socket';
import {
  buildImpedimentCreatedAuditInput,
  buildOperationalChangeAuditInput,
} from './operationAuditBuilder';
import { prepareOperationScope } from './operationScopeValidator';
import type { RegisterOperationInput } from './operationTypes';

/**
 * Executa em transactionRepository.runInTransaction() atômico o registro de alteração
 * operacional (transferência de sala ou cancelamento) e, opcionalmente, o bloqueio
 * (Impediment) da sala de origem. Valida conflitos (RN10, RN05, RN06, RN07) na sala de
 * destino antes de persistir, grava log em AuditHistory (RN08, RN09) e emite
 * evento WebSocket occupancy:updated após o commit da transação.
 */
export async function registerOperation(input: RegisterOperationInput, adminUserId: string) {
  const {
    reason,
    refDate,
    startsAt,
    endsAt,
    originEnvironment,
    destinationEnvironment,
    validSchedules,
  } = await prepareOperationScope(input);

  const spFormatted = extractSaoPauloParts(refDate);

  const result = await transactionRepository.runInTransaction(async (tx) => {
    let createdImpediment: Awaited<ReturnType<typeof impedimentRepository.create>> | null = null;

    if (input.applyOriginImpediment) {
      const severity = input.impedimentSeverity ?? ImpedimentSeverity.BLOCKED;
      createdImpediment = await impedimentRepository.create(
        {
          environmentId: originEnvironment.id,
          severity,
          reason,
          startsAt,
          endsAt,
          createdByUserId: adminUserId,
        },
        tx
      );

      await auditRepository.create(
        buildImpedimentCreatedAuditInput({
          impedimentId: createdImpediment.id,
          environmentCode: originEnvironment.code,
          severity,
          reason,
          startsAt,
          endsAt,
          timeHHmm: spFormatted.timeHHmm,
          adminUserId,
        }),
        tx
      );
    }

    const createdChanges: Array<Awaited<ReturnType<typeof operationRepository.create>>> = [];

    for (const sched of validSchedules) {
      // Desativa eventuais alterações operacionais anteriores conflitantes para o mesmo scheduleId
      await operationRepository.deactivateOverlappingForSchedule(
        sched.id,
        startsAt,
        endsAt,
        tx
      );

      const createdChange = await operationRepository.create(
        {
          scheduleId: sched.id,
          type: input.type,
          destinationEnvironmentId:
            input.type === OperationalChangeType.ROOM_TRANSFER && destinationEnvironment
              ? destinationEnvironment.id
              : null,
          reason,
          startsAt,
          endsAt,
          createdByUserId: adminUserId,
        },
        tx
      );

      createdChanges.push(createdChange);
    }

    if (createdChanges.length > 0) {
      const first = createdChanges[0];
      await auditRepository.create(
        buildOperationalChangeAuditInput({
          changeId: first.id,
          type: input.type,
          originEnvironmentCode: originEnvironment.code,
          destinationEnvironmentCode: destinationEnvironment?.code ?? null,
          classGroupName: first.schedule.lesson.classGroup.name,
          subjectName: first.schedule.lesson.subject.name,
          reason,
          schedulesCount: createdChanges.length,
          startsAt,
          endsAt,
          timeHHmm: spFormatted.timeHHmm,
          adminUserId,
        }),
        tx
      );
    }

    return {
      impediment: createdImpediment,
      changes: createdChanges,
    };
  });

  emitOccupancyUpdated({
    reason:
      input.type === OperationalChangeType.ROOM_TRANSFER && destinationEnvironment
        ? `Transferência registrada: Sala ${originEnvironment.code} -> Sala ${destinationEnvironment.code}`
        : `Operação registrada na Sala ${originEnvironment.code}`,
    trigger: 'MANUAL_ADMIN',
    occurredAt: refDate.toISOString(),
    details: {
      originRoom: originEnvironment.code,
      destinationRoom: destinationEnvironment?.code ?? null,
      type: input.type,
    },
  });

  return result;
}
