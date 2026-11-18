import { AuditOrigin, ImpedimentSeverity, OperationalChangeType } from '@prisma/client';
import type { CreateAuditLogInput } from '../../repositories/audit.repository';

export interface ImpedimentCreatedAuditParams {
  impedimentId: string;
  environmentCode: string;
  severity: ImpedimentSeverity;
  reason: string;
  startsAt: Date;
  endsAt: Date;
  timeHHmm: string;
  adminUserId: string;
}

export interface OperationalChangeAuditParams {
  changeId: string;
  type: OperationalChangeType;
  originEnvironmentCode: string;
  destinationEnvironmentCode: string | null;
  classGroupName: string;
  subjectName: string;
  reason: string;
  schedulesCount: number;
  startsAt: Date;
  endsAt: Date;
  timeHHmm: string;
  adminUserId: string;
}

export interface ImpedimentReleasedAuditParams {
  impedimentId: string;
  environmentCode: string;
  previousReason: string;
  revertAssociatedTransfers: boolean;
  timeHHmm: string;
  adminUserId: string;
}

export interface OperationalChangeRevokedAuditParams {
  changeId: string;
  classGroupName: string;
  originEnvironmentCode: string;
  destinationEnvironmentCode: string | null;
  timeHHmm: string;
  adminUserId: string;
}

/**
 * Monta payload de auditoria para registro manual de impedimento físico (IMPEDIMENT_CREATED).
 */
export function buildImpedimentCreatedAuditInput(
  params: ImpedimentCreatedAuditParams
): CreateAuditLogInput {
  const severityTag =
    params.severity === ImpedimentSeverity.UNUSABLE ? 'Inutilizável' : 'Impedido';

  return {
    origin: AuditOrigin.MANUAL_ADMIN,
    actionType: 'IMPEDIMENT_CREATED',
    entityName: 'Impediment',
    entityId: params.impedimentId,
    description: `${params.timeHHmm} [${severityTag}] Registro Manual (Admin): Sala ${params.environmentCode} marcada como ${severityTag}. Motivo: ${params.reason}`,
    metadata: {
      environmentCode: params.environmentCode,
      severity: params.severity,
      reason: params.reason,
      startsAt: params.startsAt.toISOString(),
      endsAt: params.endsAt.toISOString(),
    },
    userId: params.adminUserId,
  };
}

/**
 * Monta payload de auditoria para transferência de sala ou cancelamento de aula.
 */
export function buildOperationalChangeAuditInput(
  params: OperationalChangeAuditParams
): CreateAuditLogInput {
  const classLabel = `${params.classGroupName} - ${params.subjectName}`;
  const isRoomTransferWithDestination =
    params.type === OperationalChangeType.ROOM_TRANSFER &&
    Boolean(params.destinationEnvironmentCode);

  const description = isRoomTransferWithDestination
    ? `${params.timeHHmm} [Transferência] Registro Manual (Admin): ${params.originEnvironmentCode} -> ${params.destinationEnvironmentCode} (${classLabel}). Motivo: ${params.reason}`
    : `${params.timeHHmm} [Cancelamento] Registro Manual (Admin): Aula cancelada na Sala ${params.originEnvironmentCode} (${classLabel}). Motivo: ${params.reason}`;

  return {
    origin: AuditOrigin.MANUAL_ADMIN,
    actionType:
      params.type === OperationalChangeType.ROOM_TRANSFER
        ? 'ROOM_TRANSFER_REGISTERED'
        : 'LESSON_CANCELLATION_REGISTERED',
    entityName: 'OperationalChange',
    entityId: params.changeId,
    description,
    metadata: {
      originRoom: params.originEnvironmentCode,
      destinationRoom: params.destinationEnvironmentCode ?? null,
      type: params.type,
      reason: params.reason,
      schedulesCount: params.schedulesCount,
      startsAt: params.startsAt.toISOString(),
      endsAt: params.endsAt.toISOString(),
    },
    userId: params.adminUserId,
  };
}

/**
 * Monta payload de auditoria para liberação de impedimento físico (IMPEDIMENT_RELEASED).
 */
export function buildImpedimentReleasedAuditInput(
  params: ImpedimentReleasedAuditParams
): CreateAuditLogInput {
  const revertSuffix = params.revertAssociatedTransfers
    ? ' (com retorno das aulas à sala original)'
    : '';

  return {
    origin: AuditOrigin.MANUAL_ADMIN,
    actionType: 'IMPEDIMENT_RELEASED',
    entityName: 'Impediment',
    entityId: params.impedimentId,
    description: `${params.timeHHmm} [Liberado] Registro Manual (Admin): Impedimento encerrado na Sala ${params.environmentCode}${revertSuffix}`,
    metadata: {
      environmentCode: params.environmentCode,
      previousReason: params.previousReason,
      revertAssociatedTransfers: params.revertAssociatedTransfers,
    },
    userId: params.adminUserId,
  };
}

/**
 * Monta payload de auditoria para revogação lógica de alteração operacional (OPERATIONAL_CHANGE_REVOKED).
 */
export function buildOperationalChangeRevokedAuditInput(
  params: OperationalChangeRevokedAuditParams
): CreateAuditLogInput {
  return {
    origin: AuditOrigin.MANUAL_ADMIN,
    actionType: 'OPERATIONAL_CHANGE_REVOKED',
    entityName: 'OperationalChange',
    entityId: params.changeId,
    description: `${params.timeHHmm} [Revogação] Registro Manual (Admin): Alteração operacional encerrada para ${params.classGroupName} (Sala ${params.originEnvironmentCode})`,
    metadata: {
      originRoom: params.originEnvironmentCode,
      destinationRoom: params.destinationEnvironmentCode ?? null,
    },
    userId: params.adminUserId,
  };
}
