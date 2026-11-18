import {
  environmentRepository,
  EnvironmentWithOccupancyRelations,
} from '../repositories/environment.repository';
import {
  AllocationAvailabilityParams,
  AllocationAvailabilityResult,
  EvaluatedEnvironmentDTO,
  OccupancyEvaluationResponse,
  OccupancyQueryFilters,
} from '../types/occupancy.types';
import {
  extractSaoPauloParts,
  SaoPauloDateTimeParts,
  UNIFIO_TIMEZONE,
} from '../utils/timezone';
import {
  evaluateEnvironmentPrecedence,
  filterEvaluatedEnvironments,
  summarizeEvaluatedEnvironments,
  validateEnvironmentAvailabilityForAllocation as validateAvailability,
} from './occupancy';

export class OccupancyEngineService {
  /**
   * Avalia todos os ambientes (com filtros opcionais) no timestamp informado
   * convertendo explicitamente para America/Sao_Paulo (RN12 e Apêndice A).
   */
  async evaluateAllEnvironments(
    filters?: OccupancyQueryFilters
  ): Promise<OccupancyEvaluationResponse> {
    const spParts = extractSaoPauloParts(filters?.at);

    const rawEnvironments = await environmentRepository.findAllForOccupancy({
      blockCode: filters?.blockCode,
      floorLevel: filters?.floorLevel,
      at: spParts.originalTimestamp,
    });

    const evaluated = rawEnvironments.map((env) =>
      this.evaluateEnvironment(env, spParts)
    );

    const filtered = filterEvaluatedEnvironments(evaluated, {
      search: filters?.search,
      status: filters?.status,
    });

    return {
      evaluatedAt: {
        iso: spParts.originalTimestamp.toISOString(),
        timezone: UNIFIO_TIMEZONE,
        formattedBR: spParts.formattedBR,
        dateISO: spParts.dateISO,
        timeHHmm: spParts.timeHHmm,
        dayOfWeek: spParts.dayOfWeek,
        dayOfWeekLabel: spParts.dayOfWeekLabel,
      },
      summary: summarizeEvaluatedEnvironments(filtered),
      environments: filtered,
    };
  }

  /**
   * Avalia um único ambiente aplicando estritamente os 6 níveis de precedência (RN12 / Apêndice A).
   */
  evaluateEnvironment(
    env: EnvironmentWithOccupancyRelations,
    spParts: SaoPauloDateTimeParts
  ): EvaluatedEnvironmentDTO {
    return evaluateEnvironmentPrecedence(env, spParts);
  }

  /**
   * Valida se um ambiente de destino pode receber uma aula em determinado dia da semana,
   * faixa de horário (startTime..endTime) e janela temporal (startsAt..endsAt),
   * aplicando RN05 (BLOCKED), RN06 (INACTIVE), RN07 (UNUSABLE) e RN10 (Conflito de horário).
   */
  async validateEnvironmentAvailabilityForAllocation(
    params: AllocationAvailabilityParams
  ): Promise<AllocationAvailabilityResult> {
    return validateAvailability(params);
  }
}

export const occupancyEngineService = new OccupancyEngineService();
