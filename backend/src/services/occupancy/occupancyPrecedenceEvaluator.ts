import { ImpedimentSeverity } from '@prisma/client';
import { EnvironmentWithOccupancyRelations } from '../../repositories/environment.repository';
import {
  EnvironmentMapPositionDTO,
  EnvironmentPhysicalStatus,
  EvaluatedEnvironmentDTO,
} from '../../types/occupancy.types';
import { SaoPauloDateTimeParts } from '../../utils/timezone';
import {
  computeNextScheduledOccupation,
  findActiveImpediment,
  findActiveIncomingRoomTransfer,
  findActiveOfficialScheduleWithoutChange,
  findOutgoingOperationalChange,
} from './occupancyChangeResolvers';
import { resolveStatusPresentation } from './occupancyPresentation';

type EnvironmentBaseInfo = Pick<
  EvaluatedEnvironmentDTO,
  'id' | 'code' | 'name' | 'type' | 'capacity' | 'isActive' | 'block' | 'floor' | 'mapPosition'
>;

type EvaluationPayload = Pick<
  EvaluatedEnvironmentDTO,
  'precedenceLevel' | 'currentOccupation' | 'activeChange' | 'activeImpediment' | 'nextScheduledOccupation'
>;

function buildEvaluatedEnvironment(
  baseInfo: EnvironmentBaseInfo,
  status: EnvironmentPhysicalStatus,
  payload: EvaluationPayload
): EvaluatedEnvironmentDTO {
  return {
    ...baseInfo,
    status,
    ...resolveStatusPresentation(status),
    ...payload,
  };
}

/**
 * Avalia um único ambiente aplicando estritamente os 6 níveis de precedência (RN12 / Apêndice A):
 * 1. !environment.isActive || !environment.floor.block.isActive -> INACTIVE
 * 2. Impedimento ativo UNUSABLE -> UNUSABLE
 * 3. Impedimento ativo BLOCKED -> BLOCKED + impedimento e alteração de saída
 * 4. Transferência recebida ativa no horário (ROOM_TRANSFER) -> OCCUPIED + activeChange
 * 5. Programação oficial ativa no horário sem alteração de saída/cancelamento -> OCCUPIED
 * 6. Caso contrário -> FREE (com activeChange contextual caso tenha havido cancelamento/saída)
 */
export function evaluateEnvironmentPrecedence(
  env: EnvironmentWithOccupancyRelations,
  spParts: SaoPauloDateTimeParts
): EvaluatedEnvironmentDTO {
  const timestamp = spParts.originalTimestamp;
  const { dayOfWeek, timeHHmm } = spParts;

  const baseInfo: EnvironmentBaseInfo = {
    id: env.id,
    code: env.code,
    name: env.name,
    type: env.type,
    capacity: env.capacity,
    isActive: env.isActive && env.floor.block.isActive,
    block: {
      id: env.floor.block.id,
      code: env.floor.block.code,
      name: env.floor.block.name,
    },
    floor: {
      id: env.floor.id,
      level: env.floor.level,
      name: env.floor.name,
    },
    mapPosition:
      (env.mapPosition as EnvironmentMapPositionDTO | Record<string, unknown> | null) ?? null,
  };

  const nextScheduledOccupation = computeNextScheduledOccupation(env, spParts);

  // NÍVEL 1: Ambiente ou bloco desativado administrativamente (RN06, US32)
  if (!env.isActive || !env.floor.block.isActive) {
    return buildEvaluatedEnvironment(baseInfo, 'INACTIVE', {
      precedenceLevel: 1,
      currentOccupation: null,
      activeChange: null,
      activeImpediment: null,
      nextScheduledOccupation: null,
    });
  }

  // NÍVEL 2: Impedimento físico grave - Inutilizável (RN07, US31)
  const unusableImpediment = findActiveImpediment(env, timestamp, ImpedimentSeverity.UNUSABLE);
  const outgoingChange = findOutgoingOperationalChange(env, timestamp, dayOfWeek, timeHHmm);

  if (unusableImpediment) {
    return buildEvaluatedEnvironment(baseInfo, 'UNUSABLE', {
      precedenceLevel: 2,
      currentOccupation: null,
      activeChange: outgoingChange,
      activeImpediment: unusableImpediment,
      nextScheduledOccupation: null,
    });
  }

  // NÍVEL 3: Impedimento temporário - Impedido (RN05, US30)
  const blockedImpediment = findActiveImpediment(env, timestamp, ImpedimentSeverity.BLOCKED);
  if (blockedImpediment) {
    return buildEvaluatedEnvironment(baseInfo, 'BLOCKED', {
      precedenceLevel: 3,
      currentOccupation: null,
      activeChange: outgoingChange,
      activeImpediment: blockedImpediment,
      nextScheduledOccupation,
    });
  }

  // NÍVEL 4: Recebimento de transferência de sala ativa no horário (RN04, US33)
  const incomingTransfer = findActiveIncomingRoomTransfer(env, timestamp, dayOfWeek, timeHHmm);
  if (incomingTransfer) {
    return buildEvaluatedEnvironment(baseInfo, 'OCCUPIED', {
      precedenceLevel: 4,
      currentOccupation: incomingTransfer.occupationContext,
      activeChange: incomingTransfer.activeChange,
      activeImpediment: null,
      nextScheduledOccupation,
    });
  }

  // NÍVEL 5: Programação oficial ativa no horário sem OperationalChange ativa (US29)
  const officialMatch = findActiveOfficialScheduleWithoutChange(env, timestamp, dayOfWeek, timeHHmm);
  if (officialMatch) {
    return buildEvaluatedEnvironment(baseInfo, 'OCCUPIED', {
      precedenceLevel: 5,
      currentOccupation: officialMatch,
      activeChange: null,
      activeImpediment: null,
      nextScheduledOccupation,
    });
  }

  // NÍVEL 6: Ambiente livre (RN11, US28)
  return buildEvaluatedEnvironment(baseInfo, 'FREE', {
    precedenceLevel: 6,
    currentOccupation: null,
    activeChange: outgoingChange,
    activeImpediment: null,
    nextScheduledOccupation,
  });
}
