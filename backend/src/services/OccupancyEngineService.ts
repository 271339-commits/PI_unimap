import {
  ImpedimentSeverity,
  OperationalChangeType,
} from '@prisma/client';
import {
  environmentRepository,
  EnvironmentWithOccupancyRelations,
} from '../repositories/environment.repository';
import {
  ActiveImpedimentDTO,
  ActiveOperationalChangeDTO,
  EvaluatedEnvironmentDTO,
  EnvironmentPhysicalStatus,
  NextScheduledOccupationDTO,
  OccupancyEvaluationResponse,
  OccupancyQueryFilters,
  OccupationContextDTO,
} from '../types/occupancy.types';
import {
  doTimesOverlap,
  extractSaoPauloParts,
  SaoPauloDateTimeParts,
  UNIFIO_TIMEZONE,
} from '../utils/timezone';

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
    });

    let evaluated = rawEnvironments.map((env) =>
      this.evaluateEnvironment(env, spParts)
    );

    // Filtro unificado de busca: código/nome da sala, professor, disciplina ou turma
    if (filters?.search && filters.search.trim().length > 0) {
      const term = filters.search.trim().toLowerCase();
      evaluated = evaluated.filter((item) => {
        const matchesRoom =
          item.code.toLowerCase().includes(term) ||
          item.name.toLowerCase().includes(term) ||
          item.block.name.toLowerCase().includes(term);

        const matchesCurrentOccupation =
          item.currentOccupation &&
          (item.currentOccupation.subjectName.toLowerCase().includes(term) ||
            item.currentOccupation.subjectCode.toLowerCase().includes(term) ||
            item.currentOccupation.professorName.toLowerCase().includes(term) ||
            item.currentOccupation.classGroupName.toLowerCase().includes(term));

        const matchesActiveChange =
          item.activeChange &&
          (item.activeChange.subjectName.toLowerCase().includes(term) ||
            item.activeChange.professorName.toLowerCase().includes(term) ||
            item.activeChange.classGroupName.toLowerCase().includes(term));

        const matchesNextOccupation =
          item.nextScheduledOccupation &&
          (item.nextScheduledOccupation.subjectName.toLowerCase().includes(term) ||
            item.nextScheduledOccupation.professorName.toLowerCase().includes(term) ||
            item.nextScheduledOccupation.classGroupName.toLowerCase().includes(term));

        return Boolean(
          matchesRoom ||
            matchesCurrentOccupation ||
            matchesActiveChange ||
            matchesNextOccupation
        );
      });
    }

    if (filters?.status) {
      evaluated = evaluated.filter((item) => item.status === filters.status);
    }

    const summary = {
      total: evaluated.length,
      FREE: 0,
      OCCUPIED: 0,
      BLOCKED: 0,
      INACTIVE: 0,
      UNUSABLE: 0,
    };

    for (const env of evaluated) {
      summary[env.status] += 1;
    }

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
      summary,
      environments: evaluated,
    };
  }

  /**
   * Avalia um único ambiente aplicando estritamente os 6 níveis de precedência (Apêndice A):
   * 1. !environment.isActive -> INACTIVE (GRAY #6b7280)
   * 2. Impedimento ativo UNUSABLE -> UNUSABLE (RED #ef4444)
   * 3. Impedimento ativo BLOCKED -> BLOCKED (YELLOW #eab308) + dados do impedimento e alteração de saída
   * 4. Transferência recebida ativa no horário (ROOM_TRANSFER) -> OCCUPIED (BLUE #3b82f6) + activeChange
   * 5. Programação oficial ativa no horário sem alteração de saída/cancelamento -> OCCUPIED (BLUE #3b82f6)
   * 6. Caso contrário -> FREE (GREEN #22c55e) (com activeChange contextual caso tenha havido cancelamento/saída)
   */
  evaluateEnvironment(
    env: EnvironmentWithOccupancyRelations,
    spParts: SaoPauloDateTimeParts
  ): EvaluatedEnvironmentDTO {
    const timestamp = spParts.originalTimestamp;
    const { dayOfWeek, timeHHmm } = spParts;

    const baseInfo = {
      id: env.id,
      code: env.code,
      name: env.name,
      type: env.type,
      capacity: env.capacity,
      isActive: env.isActive,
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
      mapPosition: (env.mapPosition as Record<string, number> | null) ?? null,
    };

    const nextScheduledOccupation = this.computeNextScheduledOccupation(
      env,
      spParts
    );

    // NÍVEL 1: Ambiente desativado administrativamente (RN06, US32)
    if (!env.isActive) {
      return {
        ...baseInfo,
        status: 'INACTIVE',
        statusLabel: 'Inativo',
        visualColor: 'GRAY',
        hexColor: '#6b7280',
        precedenceLevel: 1,
        currentOccupation: null,
        activeChange: null,
        activeImpediment: null,
        nextScheduledOccupation: null,
      };
    }

    // NÍVEL 2: Impedimento físico grave - Inutilizável (RN07, US31)
    const unusableImpediment = this.findActiveImpediment(
      env,
      timestamp,
      ImpedimentSeverity.UNUSABLE
    );
    const outgoingChange = this.findOutgoingOperationalChange(
      env,
      timestamp,
      dayOfWeek,
      timeHHmm
    );

    if (unusableImpediment) {
      return {
        ...baseInfo,
        status: 'UNUSABLE',
        statusLabel: 'Inutilizável',
        visualColor: 'RED',
        hexColor: '#ef4444',
        precedenceLevel: 2,
        currentOccupation: null,
        activeChange: outgoingChange,
        activeImpediment: unusableImpediment,
        nextScheduledOccupation: null,
      };
    }

    // NÍVEL 3: Impedimento temporário - Impedido (RN05, US30)
    const blockedImpediment = this.findActiveImpediment(
      env,
      timestamp,
      ImpedimentSeverity.BLOCKED
    );

    if (blockedImpediment) {
      return {
        ...baseInfo,
        status: 'BLOCKED',
        statusLabel: 'Impedido',
        visualColor: 'YELLOW',
        hexColor: '#eab308',
        precedenceLevel: 3,
        currentOccupation: null,
        activeChange: outgoingChange,
        activeImpediment: blockedImpediment,
        nextScheduledOccupation,
      };
    }

    // NÍVEL 4: Recebimento de transferência de sala ativa no horário (RN04, US33)
    const incomingTransfer = this.findActiveIncomingRoomTransfer(
      env,
      timestamp,
      dayOfWeek,
      timeHHmm
    );

    if (incomingTransfer) {
      return {
        ...baseInfo,
        status: 'OCCUPIED',
        statusLabel: 'Ocupado',
        visualColor: 'BLUE',
        hexColor: '#3b82f6',
        precedenceLevel: 4,
        currentOccupation: incomingTransfer.occupationContext,
        activeChange: incomingTransfer.activeChange,
        activeImpediment: null,
        nextScheduledOccupation,
      };
    }

    // NÍVEL 5: Programação oficial ativa no horário sem OperationalChange ativa (US29)
    const officialMatch = this.findActiveOfficialScheduleWithoutChange(
      env,
      timestamp,
      dayOfWeek,
      timeHHmm
    );

    if (officialMatch) {
      return {
        ...baseInfo,
        status: 'OCCUPIED',
        statusLabel: 'Ocupado',
        visualColor: 'BLUE',
        hexColor: '#3b82f6',
        precedenceLevel: 5,
        currentOccupation: officialMatch,
        activeChange: null,
        activeImpediment: null,
        nextScheduledOccupation,
      };
    }

    // NÍVEL 6: Ambiente livre (RN11, US28)
    // Se houve cancelamento ou transferência de saída naquele horário, mantém em activeChange para consulta contextual
    return {
      ...baseInfo,
      status: 'FREE',
      statusLabel: 'Livre',
      visualColor: 'GREEN',
      hexColor: '#22c55e',
      precedenceLevel: 6,
      currentOccupation: null,
      activeChange: outgoingChange,
      activeImpediment: null,
      nextScheduledOccupation,
    };
  }

  /**
   * Verifica se há impedimento ativo da severidade solicitada para o ambiente no timestamp.
   */
  private findActiveImpediment(
    env: EnvironmentWithOccupancyRelations,
    timestamp: Date,
    severity: ImpedimentSeverity
  ): ActiveImpedimentDTO | null {
    const match = env.impediments.find((imp) => {
      if (imp.severity !== severity) return false;
      if (imp.releasedAt !== null && imp.releasedAt <= timestamp) return false;
      if (imp.startsAt > timestamp) return false;
      if (imp.endsAt !== null && imp.endsAt < timestamp) return false;
      return true;
    });

    if (!match) return null;

    return {
      id: match.id,
      severity: match.severity,
      reason: match.reason,
      startsAt: match.startsAt.toISOString(),
      endsAt: match.endsAt ? match.endsAt.toISOString() : null,
      createdByName: match.createdBy.name,
    };
  }

  /**
   * Verifica se o ambiente recebeu uma aula transferida (ROOM_TRANSFER) ativa no horário avaliado.
   */
  private findActiveIncomingRoomTransfer(
    env: EnvironmentWithOccupancyRelations,
    timestamp: Date,
    dayOfWeek: number,
    timeHHmm: string
  ): {
    occupationContext: OccupationContextDTO;
    activeChange: ActiveOperationalChangeDTO;
  } | null {
    for (const change of env.transferredChanges) {
      if (!change.isActive || change.type !== OperationalChangeType.ROOM_TRANSFER) {
        continue;
      }

      const isChangeWindowValid =
        change.startsAt <= timestamp && change.endsAt >= timestamp;
      if (!isChangeWindowValid) continue;

      const sched = change.schedule;
      if (!sched.isActive) continue;

      const isScheduleValidDate =
        sched.validFrom <= timestamp && sched.validUntil >= timestamp;
      const isMatchingDayAndTime =
        sched.dayOfWeek === dayOfWeek &&
        sched.startTime <= timeHHmm &&
        sched.endTime >= timeHHmm;

      if (!isScheduleValidDate || !isMatchingDayAndTime) {
        continue;
      }

      const originCode = sched.environment.code;
      const originName = sched.environment.name;

      const occupationContext: OccupationContextDTO = {
        scheduleId: sched.id,
        lessonId: sched.lesson.id,
        subjectCode: sched.lesson.subject.code,
        subjectName: sched.lesson.subject.name,
        professorId: sched.lesson.professor.id,
        professorName: sched.lesson.professor.name,
        classGroupId: sched.lesson.classGroup.id,
        classGroupName: sched.lesson.classGroup.name,
        courseName: sched.lesson.classGroup.course.name,
        semester: sched.lesson.classGroup.semester,
        shift: sched.lesson.classGroup.shift,
        dayOfWeek: sched.dayOfWeek,
        startTime: sched.startTime,
        endTime: sched.endTime,
        originEnvironmentCode: originCode,
        originEnvironmentName: originName,
        currentEnvironmentCode: env.code,
        currentEnvironmentName: env.name,
        isTransferred: true,
      };

      const activeChange: ActiveOperationalChangeDTO = {
        id: change.id,
        scheduleId: sched.id,
        type: change.type,
        direction: 'INCOMING_TRANSFER',
        reason: change.reason,
        originEnvironmentCode: originCode,
        originEnvironmentName: originName,
        destinationEnvironmentCode: env.code,
        destinationEnvironmentName: env.name,
        subjectName: sched.lesson.subject.name,
        professorName: sched.lesson.professor.name,
        classGroupName: sched.lesson.classGroup.name,
        startTime: sched.startTime,
        endTime: sched.endTime,
        startsAt: change.startsAt.toISOString(),
        endsAt: change.endsAt.toISOString(),
        formattedNotice: `Aula transferida da sala ${originCode} para a sala ${env.code}. Motivo: ${change.reason}`,
      };

      return { occupationContext, activeChange };
    }

    return null;
  }

  /**
   * Verifica se há aula da grade oficial ativa no horário e SEM OperationalChange ativa no timestamp.
   */
  private findActiveOfficialScheduleWithoutChange(
    env: EnvironmentWithOccupancyRelations,
    timestamp: Date,
    dayOfWeek: number,
    timeHHmm: string
  ): OccupationContextDTO | null {
    for (const sched of env.officialSchedules) {
      if (!sched.isActive) continue;
      if (sched.dayOfWeek !== dayOfWeek) continue;
      if (sched.validFrom > timestamp || sched.validUntil < timestamp) continue;
      if (sched.startTime > timeHHmm || sched.endTime < timeHHmm) continue;

      const hasActiveChange = sched.changes.some(
        (ch) => ch.isActive && ch.startsAt <= timestamp && ch.endsAt >= timestamp
      );

      if (hasActiveChange) {
        continue;
      }

      return {
        scheduleId: sched.id,
        lessonId: sched.lesson.id,
        subjectCode: sched.lesson.subject.code,
        subjectName: sched.lesson.subject.name,
        professorId: sched.lesson.professor.id,
        professorName: sched.lesson.professor.name,
        classGroupId: sched.lesson.classGroup.id,
        classGroupName: sched.lesson.classGroup.name,
        courseName: sched.lesson.classGroup.course.name,
        semester: sched.lesson.classGroup.semester,
        shift: sched.lesson.classGroup.shift,
        dayOfWeek: sched.dayOfWeek,
        startTime: sched.startTime,
        endTime: sched.endTime,
        originEnvironmentCode: env.code,
        originEnvironmentName: env.name,
        currentEnvironmentCode: env.code,
        currentEnvironmentName: env.name,
        isTransferred: false,
      };
    }

    return null;
  }

  /**
   * Busca alteração operacional de saída (ROOM_TRANSFER ou CANCELLATION) associada à sala de origem
   * ativa no horário (ou no dia consultado, caso a sala esteja bloqueada fora do minuto exato da aula).
   */
  private findOutgoingOperationalChange(
    env: EnvironmentWithOccupancyRelations,
    timestamp: Date,
    dayOfWeek: number,
    timeHHmm: string
  ): ActiveOperationalChangeDTO | null {
    // 1. Prioriza alteração de aula que estaria acontecendo exatamente neste horário (timeHHmm)
    const schedulesForDay = env.officialSchedules.filter(
      (s) =>
        s.isActive &&
        s.dayOfWeek === dayOfWeek &&
        s.validFrom <= timestamp &&
        s.validUntil >= timestamp
    );

    const exactTimeSchedule = schedulesForDay.find(
      (s) => s.startTime <= timeHHmm && s.endTime >= timeHHmm
    );

    const candidateSchedules = exactTimeSchedule
      ? [exactTimeSchedule, ...schedulesForDay.filter((s) => s.id !== exactTimeSchedule.id)]
      : schedulesForDay;

    for (const sched of candidateSchedules) {
      const activeChange = sched.changes.find(
        (ch) => ch.isActive && ch.startsAt <= timestamp && ch.endsAt >= timestamp
      );

      if (!activeChange) continue;

      // Se a sala não está impedida (ex: apenas transferência ou cancelamento), só retorna em activeChange
      // quando estiver dentro do horário daquela aula ou prestes a iniciar no turno
      const isWithinScheduleTime =
        sched.startTime <= timeHHmm && sched.endTime >= timeHHmm;
      const hasActiveRoomImpediment = env.impediments.some(
        (imp) =>
          (imp.releasedAt === null || imp.releasedAt > timestamp) &&
          imp.startsAt <= timestamp &&
          (imp.endsAt === null || imp.endsAt >= timestamp)
      );

      if (!isWithinScheduleTime && !hasActiveRoomImpediment) {
        continue;
      }

      const destCode = activeChange.destinationEnvironment?.code ?? null;
      const destName = activeChange.destinationEnvironment?.name ?? null;

      const formattedNotice =
        activeChange.type === OperationalChangeType.ROOM_TRANSFER && destCode
          ? `Aula transferida da sala ${env.code} para a sala ${destCode}. Motivo: ${activeChange.reason}`
          : `Aula cancelada na sala ${env.code}. Motivo: ${activeChange.reason}`;

      return {
        id: activeChange.id,
        scheduleId: sched.id,
        type: activeChange.type,
        direction:
          activeChange.type === OperationalChangeType.ROOM_TRANSFER
            ? 'OUTGOING_TRANSFER'
            : 'CANCELLATION',
        reason: activeChange.reason,
        originEnvironmentCode: env.code,
        originEnvironmentName: env.name,
        destinationEnvironmentCode: destCode,
        destinationEnvironmentName: destName,
        subjectName: sched.lesson.subject.name,
        professorName: sched.lesson.professor.name,
        classGroupName: sched.lesson.classGroup.name,
        startTime: sched.startTime,
        endTime: sched.endTime,
        startsAt: activeChange.startsAt.toISOString(),
        endsAt: activeChange.endsAt.toISOString(),
        formattedNotice,
      };
    }

    return null;
  }

  /**
   * Calcula a próxima aula prevista na sala no mesmo dia (US39), considerando tanto
   * a grade oficial (sem transferência de saída) quanto transferências recebidas.
   */
  private computeNextScheduledOccupation(
    env: EnvironmentWithOccupancyRelations,
    spParts: SaoPauloDateTimeParts
  ): NextScheduledOccupationDTO | null {
    const { originalTimestamp: timestamp, dayOfWeek, timeHHmm } = spParts;
    const candidates: NextScheduledOccupationDTO[] = [];

    // 1. Aulas oficiais futuras hoje nesta sala (que não estejam canceladas/transferidas)
    for (const sched of env.officialSchedules) {
      if (!sched.isActive || sched.dayOfWeek !== dayOfWeek) continue;
      if (sched.validFrom > timestamp || sched.validUntil < timestamp) continue;
      if (sched.startTime <= timeHHmm) continue;

      const hasActiveChange = sched.changes.some(
        (ch) => ch.isActive && ch.startsAt <= timestamp && ch.endsAt >= timestamp
      );
      if (hasActiveChange) continue;

      candidates.push({
        scheduleId: sched.id,
        subjectName: sched.lesson.subject.name,
        professorName: sched.lesson.professor.name,
        classGroupName: sched.lesson.classGroup.name,
        startTime: sched.startTime,
        endTime: sched.endTime,
        isIncomingTransfer: false,
      });
    }

    // 2. Aulas transferidas para esta sala que começarão mais tarde hoje
    for (const change of env.transferredChanges) {
      if (!change.isActive || change.type !== OperationalChangeType.ROOM_TRANSFER) {
        continue;
      }
      if (change.startsAt > timestamp || change.endsAt < timestamp) continue;

      const sched = change.schedule;
      if (!sched.isActive || sched.dayOfWeek !== dayOfWeek) continue;
      if (sched.validFrom > timestamp || sched.validUntil < timestamp) continue;
      if (sched.startTime <= timeHHmm) continue;

      candidates.push({
        scheduleId: sched.id,
        subjectName: sched.lesson.subject.name,
        professorName: sched.lesson.professor.name,
        classGroupName: sched.lesson.classGroup.name,
        startTime: sched.startTime,
        endTime: sched.endTime,
        isIncomingTransfer: true,
        originEnvironmentCode: sched.environment.code,
      });
    }

    if (candidates.length === 0) return null;

    candidates.sort((a, b) => a.startTime.localeCompare(b.startTime));
    return candidates[0];
  }

  /**
   * Valida se um ambiente de destino pode receber uma aula em determinado dia da semana,
   * faixa de horário (startTime..endTime) e janela temporal (startsAt..endsAt),
   * aplicando RN05 (BLOCKED), RN06 (INACTIVE), RN07 (UNUSABLE) e RN10 (Conflito de horário).
   */
  async validateEnvironmentAvailabilityForAllocation(params: {
    environmentId: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    startsAt: Date;
    endsAt: Date;
    ignoreScheduleId?: string;
  }): Promise<{
    available: boolean;
    reason?: string;
    environment?: EnvironmentWithOccupancyRelations;
  }> {
    const env = await environmentRepository.findByIdForOccupancy(params.environmentId);

    if (!env) {
      return { available: false, reason: 'Ambiente de destino não encontrado.' };
    }

    // RN06: Ambiente INACTIVE não participa de alocações operacionais
    if (!env.isActive) {
      return {
        available: false,
        reason: `A sala ${env.code} (${env.name}) está INATIVA administrativamente (RN06).`,
        environment: env,
      };
    }

    // RN05 e RN07: Ambiente BLOCKED ou UNUSABLE não pode receber alocação ou transferência no período
    const conflictingImpediment = env.impediments.find((imp) => {
      if (imp.releasedAt !== null) return false;
      const impEnd = imp.endsAt ?? new Date('2099-12-31T23:59:59.000Z');
      return imp.startsAt <= params.endsAt && impEnd >= params.startsAt;
    });

    if (conflictingImpediment) {
      const severityLabel =
        conflictingImpediment.severity === ImpedimentSeverity.UNUSABLE
          ? 'INUTILIZÁVEL (RN07)'
          : 'IMPEDIDA (RN05)';
      return {
        available: false,
        reason: `A sala ${env.code} está ${severityLabel} no período informado. Motivo: ${conflictingImpediment.reason}.`,
        environment: env,
      };
    }

    // RN10: Conflito com programação oficial ativa naquela sala no mesmo dia e faixa de horário
    for (const sched of env.officialSchedules) {
      if (!sched.isActive) continue;
      if (params.ignoreScheduleId && sched.id === params.ignoreScheduleId) continue;
      if (sched.dayOfWeek !== params.dayOfWeek) continue;

      const dateOverlap =
        sched.validFrom <= params.endsAt && sched.validUntil >= params.startsAt;
      if (!dateOverlap) continue;

      if (!doTimesOverlap(sched.startTime, sched.endTime, params.startTime, params.endTime)) {
        continue;
      }

      // Verifica se essa aula oficial da sala de destino já não foi transferida/cancelada durante todo o período
      const isLiberatedByChange = sched.changes.some(
        (ch) =>
          ch.isActive &&
          ch.startsAt <= params.startsAt &&
          ch.endsAt >= params.endsAt
      );

      if (!isLiberatedByChange) {
        return {
          available: false,
          reason: `Conflito de horário (RN10): A sala ${env.code} já possui aula oficial de "${sched.lesson.subject.name}" (${sched.lesson.classGroup.name}) das ${sched.startTime} às ${sched.endTime}.`,
          environment: env,
        };
      }
    }

    // RN10: Conflito com outra transferência (ROOM_TRANSFER) já direcionada para esta sala no mesmo horário
    for (const incoming of env.transferredChanges) {
      if (!incoming.isActive || incoming.type !== OperationalChangeType.ROOM_TRANSFER) {
        continue;
      }
      if (
        params.ignoreScheduleId &&
        incoming.scheduleId === params.ignoreScheduleId
      ) {
        continue;
      }

      const changeOverlap =
        incoming.startsAt <= params.endsAt && incoming.endsAt >= params.startsAt;
      if (!changeOverlap) continue;

      const sched = incoming.schedule;
      if (!sched.isActive || sched.dayOfWeek !== params.dayOfWeek) continue;

      if (doTimesOverlap(sched.startTime, sched.endTime, params.startTime, params.endTime)) {
        return {
          available: false,
          reason: `Conflito de horário (RN10): A sala ${env.code} já recebe transferência da turma ${sched.lesson.classGroup.name} (${sched.lesson.subject.name}) das ${sched.startTime} às ${sched.endTime}.`,
          environment: env,
        };
      }
    }

    return { available: true, environment: env };
  }
}

export const occupancyEngineService = new OccupancyEngineService();

