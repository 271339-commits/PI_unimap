import { AuditOrigin, OperationalChangeType } from '@prisma/client';
import { prisma } from '../config/prisma';
import { auditRepository } from '../repositories/audit.repository';
import { scheduleRepository } from '../repositories/schedule.repository';
import { AppError } from '../utils/errors';
import { extractSaoPauloParts } from '../utils/timezone';
import { emitOccupancyUpdated } from '../websocket/socket';
import { occupancyEngineService } from './OccupancyEngineService';

export interface AgendaFilterParams {
  dayOfWeek?: number;
  professorId?: string;
  classGroupId?: string;
  environmentId?: string;
  search?: string;
  at?: string | Date;
}

const DAY_LABELS: Record<number, string> = {
  0: 'Domingo',
  1: 'Segunda-feira',
  2: 'Terça-feira',
  3: 'Quarta-feira',
  4: 'Quinta-feira',
  5: 'Sexta-feira',
  6: 'Sábado',
};

export class ScheduleService {
  /**
   * Consulta a agenda ("Minha Agenda") filtrada por professor, turma, sala ou dia da semana,
   * destacando alertas visuais de transferências/cancelamentos ativos no timestamp avaliado.
   */
  async getAgenda(params: AgendaFilterParams) {
    const spParts = extractSaoPauloParts(params.at);
    const timestamp = spParts.originalTimestamp;

    // Se o usuário não filtrou explicitamente por dayOfWeek e o dia atual for fim de semana (0 ou 6),
    // usa Segunda-feira (1) como padrão de exibição da grade letiva semanal
    const effectiveDayOfWeek =
      params.dayOfWeek !== undefined
        ? params.dayOfWeek
        : spParts.dayOfWeek >= 1 && spParts.dayOfWeek <= 5
          ? spParts.dayOfWeek
          : 1;

    const schedules = await scheduleRepository.findSchedulesForAgenda({
      dayOfWeek: effectiveDayOfWeek,
      professorId: params.professorId,
      classGroupId: params.classGroupId,
      environmentId: params.environmentId,
      search: params.search,
      activeOnly: true,
    });

    const activeAlertsMap = new Map<
      string,
      {
        id: string;
        type: OperationalChangeType;
        title: string;
        description: string;
        classGroupName: string;
        subjectName: string;
        professorName: string;
        originEnvironmentCode: string;
        destinationEnvironmentCode: string | null;
        reason: string;
        startTime: string;
        endTime: string;
      }
    >();

    const items = schedules.map((sched) => {
      const activeChange = sched.changes.find(
        (ch) => ch.isActive && ch.startsAt <= timestamp && ch.endsAt >= timestamp
      );

      const isHappeningNow =
        sched.dayOfWeek === spParts.dayOfWeek &&
        sched.startTime <= spParts.timeHHmm &&
        sched.endTime >= spParts.timeHHmm;

      const plannedCode = sched.environment.code;
      const plannedName = sched.environment.name;

      let operationalStatus: 'NORMAL' | 'TRANSFERRED' | 'CANCELLED' = 'NORMAL';
      let effectiveCode = plannedCode;
      let effectiveName = plannedName;
      let changeDetails = null;

      if (activeChange) {
        if (
          activeChange.type === OperationalChangeType.ROOM_TRANSFER &&
          activeChange.destinationEnvironment
        ) {
          operationalStatus = 'TRANSFERRED';
          effectiveCode = activeChange.destinationEnvironment.code;
          effectiveName = activeChange.destinationEnvironment.name;

          const alertKey = `${sched.lesson.classGroup.id}_${plannedCode}_${effectiveCode}_${activeChange.reason}`;
          if (!activeAlertsMap.has(alertKey)) {
            activeAlertsMap.set(alertKey, {
              id: activeChange.id,
              type: activeChange.type,
              title: `! Aviso: ${sched.lesson.classGroup.name} transferida da Sala ${plannedCode} para ${effectiveCode}`,
              description: `Aula transferida da sala ${plannedCode} para a sala ${effectiveCode}. Motivo: ${activeChange.reason}`,
              classGroupName: sched.lesson.classGroup.name,
              subjectName: sched.lesson.subject.name,
              professorName: sched.lesson.professor.name,
              originEnvironmentCode: plannedCode,
              destinationEnvironmentCode: effectiveCode,
              reason: activeChange.reason,
              startTime: sched.startTime,
              endTime: sched.endTime,
            });
          }
        } else if (activeChange.type === OperationalChangeType.CANCELLATION) {
          operationalStatus = 'CANCELLED';
          const alertKey = `${sched.id}_CANCELLED`;
          if (!activeAlertsMap.has(alertKey)) {
            activeAlertsMap.set(alertKey, {
              id: activeChange.id,
              type: activeChange.type,
              title: `! Aviso: Aula de ${sched.lesson.subject.name} (${sched.lesson.classGroup.name}) cancelada`,
              description: `Aula na Sala ${plannedCode} (${sched.startTime} - ${sched.endTime}) foi cancelada. Motivo: ${activeChange.reason}`,
              classGroupName: sched.lesson.classGroup.name,
              subjectName: sched.lesson.subject.name,
              professorName: sched.lesson.professor.name,
              originEnvironmentCode: plannedCode,
              destinationEnvironmentCode: null,
              reason: activeChange.reason,
              startTime: sched.startTime,
              endTime: sched.endTime,
            });
          }
        }

        changeDetails = {
          id: activeChange.id,
          type: activeChange.type,
          reason: activeChange.reason,
          originEnvironmentCode: plannedCode,
          destinationEnvironmentCode: activeChange.destinationEnvironment?.code ?? null,
          startsAt: activeChange.startsAt.toISOString(),
          endsAt: activeChange.endsAt.toISOString(),
        };
      }

      return {
        id: sched.id,
        dayOfWeek: sched.dayOfWeek,
        dayOfWeekLabel: DAY_LABELS[sched.dayOfWeek] || 'Dia útil',
        startTime: sched.startTime,
        endTime: sched.endTime,
        timeSlotLabel: `${sched.startTime} - ${sched.endTime}`,
        isHappeningNow,
        operationalStatus,
        plannedEnvironment: {
          id: sched.environment.id,
          code: plannedCode,
          name: plannedName,
          blockCode: sched.environment.floor.block.code,
          floorLevel: sched.environment.floor.level,
        },
        effectiveEnvironment: {
          code: effectiveCode,
          name: effectiveName,
        },
        lesson: {
          id: sched.lesson.id,
          subject: {
            id: sched.lesson.subject.id,
            code: sched.lesson.subject.code,
            name: sched.lesson.subject.name,
          },
          professor: {
            id: sched.lesson.professor.id,
            name: sched.lesson.professor.name,
            email: sched.lesson.professor.email,
          },
          classGroup: {
            id: sched.lesson.classGroup.id,
            name: sched.lesson.classGroup.name,
            semester: sched.lesson.classGroup.semester,
            shift: sched.lesson.classGroup.shift,
            courseName: sched.lesson.classGroup.course.name,
          },
        },
        activeChange: changeDetails,
      };
    });

    return {
      evaluatedAt: {
        iso: spParts.originalTimestamp.toISOString(),
        formattedBR: spParts.formattedBR,
        timeHHmm: spParts.timeHHmm,
        dayOfWeek: spParts.dayOfWeek,
      },
      selectedDayOfWeek: effectiveDayOfWeek,
      selectedDayLabel: DAY_LABELS[effectiveDayOfWeek] || 'Segunda-feira',
      activeAlerts: Array.from(activeAlertsMap.values()),
      items,
    };
  }

  /**
   * Cria programação oficial na grade (RN01, RN10) e grava log em AuditHistory.
   */
  async createSchedule(
    input: {
      lessonId: string;
      environmentId: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      validFrom?: string;
      validUntil?: string;
    },
    adminUserId: string
  ) {
    if (input.startTime >= input.endTime) {
      throw new AppError(
        'O horário de início deve ser anterior ao horário de término (RN01).',
        400,
        'INVALID_SCHEDULE_TIME'
      );
    }

    const validFrom = input.validFrom
      ? new Date(input.validFrom)
      : new Date('2026-01-01T00:00:00.000-03:00');
    const validUntil = input.validUntil
      ? new Date(input.validUntil)
      : new Date('2026-12-31T23:59:59.999-03:00');

    if (
      Number.isNaN(validFrom.getTime()) ||
      Number.isNaN(validUntil.getTime()) ||
      validFrom >= validUntil
    ) {
      throw new AppError(
        'Janela de vigência inválida: validFrom deve ser anterior a validUntil (RN01).',
        400,
        'INVALID_SCHEDULE_VALIDITY'
      );
    }

    const validation = await occupancyEngineService.validateEnvironmentAvailabilityForAllocation({
      environmentId: input.environmentId,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      startsAt: validFrom,
      endsAt: validUntil,
      allocationMode: 'OFFICIAL_SCHEDULE',
    });

    if (!validation.available) {
      throw new AppError(
        validation.reason || 'Conflito de alocação na sala selecionada (RN10).',
        409,
        'SCHEDULE_CONFLICT'
      );
    }

    const created = await prisma.schedule.create({
      data: {
        lessonId: input.lessonId,
        environmentId: input.environmentId,
        dayOfWeek: input.dayOfWeek,
        startTime: input.startTime,
        endTime: input.endTime,
        validFrom,
        validUntil,
        isActive: true,
      },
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
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: 'OFFICIAL_SCHEDULE_CREATED',
      entityName: 'Schedule',
      entityId: created.id,
      description: `Programação oficial cadastrada: ${created.lesson.classGroup.name} (${created.lesson.subject.name}) na Sala ${created.environment.code} (${DAY_LABELS[created.dayOfWeek]} ${created.startTime}-${created.endTime})`,
      userId: adminUserId,
    });

    emitOccupancyUpdated({
      reason: `Nova aula oficial alocada na Sala ${created.environment.code}`,
      trigger: 'CRUD_UPDATE',
      occurredAt: new Date().toISOString(),
    });

    return created;
  }

  /**
   * Exclusão lógica de programação oficial (RN09, US18 - proibido DELETE físico).
   */
  async deactivateSchedule(scheduleId: string, adminUserId: string) {
    const existing = await prisma.schedule.findUnique({
      where: { id: scheduleId },
      include: {
        environment: true,
        lesson: { include: { subject: true, classGroup: true } },
      },
    });

    if (!existing) {
      throw new AppError('Programação não encontrada.', 404, 'SCHEDULE_NOT_FOUND');
    }

    const updated = await prisma.schedule.update({
      where: { id: scheduleId },
      data: { isActive: false },
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: 'OFFICIAL_SCHEDULE_DEACTIVATED',
      entityName: 'Schedule',
      entityId: scheduleId,
      description: `Programação oficial desativada logicamente: ${existing.lesson.classGroup.name} - ${existing.lesson.subject.name} (Sala ${existing.environment.code})`,
      userId: adminUserId,
    });

    emitOccupancyUpdated({
      reason: `Programação oficial atualizada na Sala ${existing.environment.code}`,
      trigger: 'CRUD_UPDATE',
      occurredAt: new Date().toISOString(),
    });

    return updated;
  }
}

export const scheduleService = new ScheduleService();

