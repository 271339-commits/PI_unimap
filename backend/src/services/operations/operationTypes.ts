import { ImpedimentSeverity, OperationalChangeType } from '@prisma/client';
import type { ScheduleWithDetails } from '../../repositories/schedule.repository';

/**
 * Payload de entrada para registro de alterações operacionais e impedimentos.
 */
export interface RegisterOperationInput {
  scheduleId?: string;
  originEnvironmentId?: string;
  type: OperationalChangeType;
  destinationEnvironmentId?: string;
  reason: string;
  startsAt?: string;
  endsAt?: string;
  dayOfWeek?: number;
  referenceAt?: string;
  applyOriginImpediment?: boolean;
  impedimentSeverity?: ImpedimentSeverity;
}

/**
 * Resumo mínimo de ambiente validado durante o preparo da operação.
 */
export interface OperationEnvironmentRef {
  id: string;
  code: string;
  name: string;
}

/**
 * Contexto validado de escopo temporal, ambientes e horários alvo para execução transacional.
 */
export interface PreparedOperationContext {
  reason: string;
  refDate: Date;
  startsAt: Date;
  endsAt: Date;
  originEnvironment: OperationEnvironmentRef;
  destinationEnvironment: OperationEnvironmentRef | null;
  validSchedules: ScheduleWithDetails[];
}
