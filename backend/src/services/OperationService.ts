import {
  AuditOrigin,
  ImpedimentSeverity,
  OperationalChangeType,
} from '@prisma/client';
import { prisma } from '../config/prisma';
import { auditRepository } from '../repositories/audit.repository';
import { scheduleRepository } from '../repositories/schedule.repository';
import { AppError } from '../utils/errors';
import { extractSaoPauloParts, resolveSaoPauloReferenceDate } from '../utils/timezone';
import { emitOccupancyUpdated } from '../websocket/socket';
import { occupancyEngineService } from './OccupancyEngineService';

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

export class OperationService {
  /**
   * Executa em prisma.$transaction() atômico o registro de alteração operacional
   * (transferência de sala ou cancelamento) e, opcionalmente, o bloqueio (Impediment) da sala de origem.
   * Valida conflitos (RN10, RN05, RN06, RN07) na sala de destino antes de persistir,
   * grava log em AuditHistory (RN08, RN09) e emite evento WebSocket occupancy:updated.
   */
  async registerOperation(input: RegisterOperationInput, adminUserId: string) {
    const reason = input.reason.trim();
    if (!reason) {
      throw new AppError('O motivo da alteração operacional é obrigatório.', 400, 'INVALID_REASON');
    }

    const refDate = resolveSaoPauloReferenceDate(input.referenceAt);
    const startsAt = input.startsAt
      ? new Date(input.startsAt)
      : new Date(refDate.getTime() - 60 * 1000);
    const endsAt = input.endsAt
      ? new Date(input.endsAt)
      : new Date(refDate.getTime() + 7 * 24 * 60 * 60 * 1000);

    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime()) || startsAt >= endsAt) {
      throw new AppError(
        'Janela de validade temporal inválida: startsAt deve ser anterior a endsAt (RN03).',
        400,
        'INVALID_TIME_WINDOW'
      );
    }

    // Localiza a programação afetada (scheduleId direto ou aulas ativas da sala no dia alvo)
    let targetScheduleIds: string[] = [];
    if (input.scheduleId) {
      targetScheduleIds = [input.scheduleId];
    } else if (input.originEnvironmentId) {
      const targetDayOfWeek =
        input.dayOfWeek ?? extractSaoPauloParts(input.startsAt ? startsAt : refDate).dayOfWeek;
      const daySchedules = await scheduleRepository.findSchedulesForAgenda({
        environmentId: input.originEnvironmentId,
        dayOfWeek: targetDayOfWeek,
        activeOnly: true,
      });
      targetScheduleIds = daySchedules.map((s) => s.id);
    }

    if (targetScheduleIds.length === 0 && !input.applyOriginImpediment) {
      throw new AppError(
        'Selecione uma aula programada ou marque a aplicação de impedimento no ambiente.',
        400,
        'SCHEDULE_REQUIRED'
      );
    }

    const schedulesToChange = await Promise.all(
      targetScheduleIds.map((id) => scheduleRepository.findByIdWithDetails(id))
    );

    const validSchedules = schedulesToChange.filter(
      (s): s is NonNullable<typeof s> => s !== null && s.isActive
    );

    const resolvedOriginEnvironmentId =
      validSchedules[0]?.environmentId ?? input.originEnvironmentId;

    if (!resolvedOriginEnvironmentId) {
      throw new AppError('Ambiente de origem não identificado.', 400, 'ORIGIN_ENV_REQUIRED');
    }

    const originEnvironment = await prisma.environment.findUnique({
      where: { id: resolvedOriginEnvironmentId },
    });

    if (!originEnvironment) {
      throw new AppError('Ambiente de origem não encontrado.', 404, 'ORIGIN_ENV_NOT_FOUND');
    }

    let destinationEnvironment: { id: string; code: string; name: string } | null = null;

    if (input.type === OperationalChangeType.ROOM_TRANSFER && validSchedules.length > 0) {
      if (!input.destinationEnvironmentId) {
        throw new AppError(
          'Para transferência de sala (ROOM_TRANSFER), a sala de destino é obrigatória.',
          400,
          'DESTINATION_REQUIRED'
        );
      }

      if (input.destinationEnvironmentId === originEnvironment.id) {
        throw new AppError(
          'A sala de destino deve ser diferente da sala de origem.',
          400,
          'SAME_ENVIRONMENT'
        );
      }

      // Valida cada schedule transferida contra RN05, RN06, RN07 e RN10 na sala de destino
      for (const sched of validSchedules) {
        const validation = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
          environmentId: input.destinationEnvironmentId,
          dayOfWeek: sched.dayOfWeek,
          startTime: sched.startTime,
          endTime: sched.endTime,
          startsAt,
          endsAt,
          ignoreScheduleId: sched.id,
          referenceAt: refDate,
        });

        if (!validation.available || !validation.environment) {
          throw new AppError(
            validation.reason || 'A sala de destino possui conflito no horário selecionado.',
            409,
            'DESTINATION_CONFLICT'
          );
        }

        destinationEnvironment = {
          id: validation.environment.id,
          code: validation.environment.code,
          name: validation.environment.name,
        };
      }
    }

    const spFormatted = extractSaoPauloParts(refDate);

    // Transação atômica no banco de dados
    const result = await prisma.$transaction(async (tx) => {
      let createdImpediment = null;

      if (input.applyOriginImpediment) {
        const severity = input.impedimentSeverity ?? ImpedimentSeverity.BLOCKED;
        createdImpediment = await tx.impediment.create({
          data: {
            environmentId: originEnvironment.id,
            severity,
            reason,
            startsAt,
            endsAt,
            createdByUserId: adminUserId,
          },
        });

        const severityTag = severity === ImpedimentSeverity.UNUSABLE ? 'Inutilizável' : 'Impedido';
        await auditRepository.create(
          {
            origin: AuditOrigin.MANUAL_ADMIN,
            actionType: 'IMPEDIMENT_CREATED',
            entityName: 'Impediment',
            entityId: createdImpediment.id,
            description: `${spFormatted.timeHHmm} [${severityTag}] Registro Manual (Admin): Sala ${originEnvironment.code} marcada como ${severityTag}. Motivo: ${reason}`,
            metadata: {
              environmentCode: originEnvironment.code,
              severity,
              reason,
              startsAt: startsAt.toISOString(),
              endsAt: endsAt.toISOString(),
            },
            userId: adminUserId,
          },
          tx
        );
      }

      const createdChanges = [];

      for (const sched of validSchedules) {
        // Desativa eventuais alterações operacionais anteriores conflitantes para o mesmo scheduleId
        await tx.operationalChange.updateMany({
          where: {
            scheduleId: sched.id,
            isActive: true,
            startsAt: { lte: endsAt },
            endsAt: { gte: startsAt },
          },
          data: {
            isActive: false,
          },
        });

        const createdChange = await tx.operationalChange.create({
          data: {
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
            isActive: true,
          },
          include: {
            destinationEnvironment: true,
            schedule: {
              include: {
                environment: true,
                lesson: {
                  include: {
                    subject: true,
                    professor: true,
                    classGroup: true,
                  },
                },
              },
            },
          },
        });

        createdChanges.push(createdChange);
      }

      if (createdChanges.length > 0) {
        const first = createdChanges[0];
        const classLabel = `${first.schedule.lesson.classGroup.name} - ${first.schedule.lesson.subject.name}`;
        const description =
          input.type === OperationalChangeType.ROOM_TRANSFER && destinationEnvironment
            ? `${spFormatted.timeHHmm} [Transferência] Registro Manual (Admin): ${originEnvironment.code} -> ${destinationEnvironment.code} (${classLabel}). Motivo: ${reason}`
            : `${spFormatted.timeHHmm} [Cancelamento] Registro Manual (Admin): Aula cancelada na Sala ${originEnvironment.code} (${classLabel}). Motivo: ${reason}`;

        await auditRepository.create(
          {
            origin: AuditOrigin.MANUAL_ADMIN,
            actionType:
              input.type === OperationalChangeType.ROOM_TRANSFER
                ? 'ROOM_TRANSFER_REGISTERED'
                : 'LESSON_CANCELLATION_REGISTERED',
            entityName: 'OperationalChange',
            entityId: first.id,
            description,
            metadata: {
              originRoom: originEnvironment.code,
              destinationRoom: destinationEnvironment?.code ?? null,
              type: input.type,
              reason,
              schedulesCount: createdChanges.length,
              startsAt: startsAt.toISOString(),
              endsAt: endsAt.toISOString(),
            },
            userId: adminUserId,
          },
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

  /**
   * Libera um ambiente impedido (US26), grava AuditHistory e emite occupancy:updated.
   */
  async releaseImpediment(
    impedimentId: string,
    adminUserId: string,
    revertAssociatedTransfers = false,
    referenceAt?: Date | string
  ) {
    const refDate = resolveSaoPauloReferenceDate(referenceAt);
    const impediment = await prisma.impediment.findUnique({
      where: { id: impedimentId },
      include: { environment: true },
    });

    if (!impediment) {
      throw new AppError('Impedimento não encontrado.', 404, 'IMPEDIMENT_NOT_FOUND');
    }

    if (impediment.releasedAt !== null) {
      throw new AppError('Este impedimento já foi liberado anteriormente.', 400, 'ALREADY_RELEASED');
    }

    const spNow = extractSaoPauloParts(refDate);

    const updated = await prisma.$transaction(async (tx) => {
      const released = await tx.impediment.update({
        where: { id: impedimentId },
        data: {
          releasedAt: refDate,
          releasedByUserId: adminUserId,
        },
        include: {
          environment: true,
        },
      });

      if (revertAssociatedTransfers) {
        const schedulesOfRoom = await tx.schedule.findMany({
          where: { environmentId: impediment.environmentId },
          select: { id: true },
        });

        await tx.operationalChange.updateMany({
          where: {
            scheduleId: { in: schedulesOfRoom.map((s) => s.id) },
            isActive: true,
            endsAt: { gte: refDate },
          },
          data: {
            isActive: false,
          },
        });
      }

      await auditRepository.create(
        {
          origin: AuditOrigin.MANUAL_ADMIN,
          actionType: 'IMPEDIMENT_RELEASED',
          entityName: 'Impediment',
          entityId: released.id,
          description: `${spNow.timeHHmm} [Liberado] Registro Manual (Admin): Impedimento encerrado na Sala ${released.environment.code}${revertAssociatedTransfers ? ' (com retorno das aulas à sala original)' : ''}`,
          metadata: {
            environmentCode: released.environment.code,
            previousReason: released.reason,
            revertAssociatedTransfers,
          },
          userId: adminUserId,
        },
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
   * Encerra/revoga logicamente uma alteração operacional ativa (RN09).
   */
  async revokeOperationalChange(
    changeId: string,
    adminUserId: string,
    referenceAt?: Date | string
  ) {
    const refDate = resolveSaoPauloReferenceDate(referenceAt);
    const change = await prisma.operationalChange.findUnique({
      where: { id: changeId },
      include: {
        destinationEnvironment: true,
        schedule: {
          include: {
            environment: true,
            lesson: {
              include: {
                subject: true,
                classGroup: true,
              },
            },
          },
        },
      },
    });

    if (!change) {
      throw new AppError('Alteração operacional não encontrada.', 404, 'CHANGE_NOT_FOUND');
    }

    const spNow = extractSaoPauloParts(refDate);

    const updated = await prisma.$transaction(async (tx) => {
      const revoked = await tx.operationalChange.update({
        where: { id: changeId },
        data: { isActive: false },
      });

      await auditRepository.create(
        {
          origin: AuditOrigin.MANUAL_ADMIN,
          actionType: 'OPERATIONAL_CHANGE_REVOKED',
          entityName: 'OperationalChange',
          entityId: change.id,
          description: `${spNow.timeHHmm} [Revogação] Registro Manual (Admin): Alteração operacional encerrada para ${change.schedule.lesson.classGroup.name} (Sala ${change.schedule.environment.code})`,
          metadata: {
            originRoom: change.schedule.environment.code,
            destinationRoom: change.destinationEnvironment?.code ?? null,
          },
          userId: adminUserId,
        },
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
  async listActiveOperationsAndImpediments(referenceAt?: Date | string) {
    const refDate = resolveSaoPauloReferenceDate(referenceAt);

    const [activeImpediments, activeChanges] = await Promise.all([
      prisma.impediment.findMany({
        where: {
          AND: [
            { OR: [{ releasedAt: null }, { releasedAt: { gt: refDate } }] },
            { OR: [{ endsAt: null }, { endsAt: { gte: refDate } }] },
          ],
        },
        include: {
          environment: {
            include: {
              floor: { include: { block: true } },
            },
          },
          createdBy: {
            select: { id: true, name: true, email: true },
          },
        },
        orderBy: { startsAt: 'desc' },
      }),
      prisma.operationalChange.findMany({
        where: {
          isActive: true,
          endsAt: { gte: refDate },
        },
        include: {
          destinationEnvironment: true,
          createdBy: {
            select: { id: true, name: true, email: true },
          },
          schedule: {
            include: {
              environment: true,
              lesson: {
                include: {
                  subject: true,
                  professor: true,
                  classGroup: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      activeImpediments,
      activeChanges,
    };
  }
}

export const operationService = new OperationService();

