import { OperationalChangeType } from '@prisma/client';
import {
  EnvironmentPhysicalStatus,
  StatusVisualPresentation,
} from '../../types/occupancy.types';

export const STATUS_PRESENTATION_MAP: Record<
  EnvironmentPhysicalStatus,
  StatusVisualPresentation
> = {
  INACTIVE: { statusLabel: 'Inativo', visualColor: 'GRAY', hexColor: '#6b7280' },
  UNUSABLE: { statusLabel: 'Inutilizável', visualColor: 'RED', hexColor: '#ef4444' },
  BLOCKED: { statusLabel: 'Impedido', visualColor: 'YELLOW', hexColor: '#eab308' },
  OCCUPIED: { statusLabel: 'Ocupado', visualColor: 'BLUE', hexColor: '#3b82f6' },
  FREE: { statusLabel: 'Livre', visualColor: 'GREEN', hexColor: '#22c55e' },
};

/**
 * Resolve rótulo e metadados visuais (cor semântica e hex) para um status físico.
 */
export function resolveStatusPresentation(
  status: EnvironmentPhysicalStatus
): StatusVisualPresentation {
  return STATUS_PRESENTATION_MAP[status];
}

/**
 * Formata a mensagem textual de alteração operacional de transferência recebida.
 */
export function formatIncomingTransferNotice(
  originCode: string,
  destinationCode: string,
  reason: string
): string {
  return `Aula transferida da sala ${originCode} para a sala ${destinationCode}. Motivo: ${reason}`;
}

/**
 * Formata a mensagem textual de alteração operacional de saída (transferência ou cancelamento).
 */
export function formatOutgoingChangeNotice(
  type: OperationalChangeType,
  originCode: string,
  destinationCode: string | null,
  reason: string
): string {
  return type === OperationalChangeType.ROOM_TRANSFER && destinationCode
    ? `Aula transferida da sala ${originCode} para a sala ${destinationCode}. Motivo: ${reason}`
    : `Aula cancelada na sala ${originCode}. Motivo: ${reason}`;
}
