import { prisma } from '../config/prisma';
import { Prisma } from '@prisma/client';

export const scheduleDetailedInclude = {
  environment: {
    include: {
      floor: {
        include: {
          block: true,
        },
      },
    },
  },
  lesson: {
    include: {
      subject: true,
      professor: true,
      classGroup: {
        include: {
          course: true,
        },
      },
    },
  },
  changes: {
    where: {
      isActive: true,
    },
    include: {
      destinationEnvironment: {
        include: {
          floor: {
            include: {
              block: true,
            },
          },
        },
      },
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: 'desc' as const,
    },
  },
} satisfies Prisma.ScheduleInclude;

export type ScheduleWithDetails = Prisma.ScheduleGetPayload<{
  include: typeof scheduleDetailedInclude;
}>;

export interface CreateScheduleInput {
  lessonId: string;
  environmentId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  validFrom: Date;
  validUntil: Date;
}

export class ScheduleRepository {
  async findSchedulesForAgenda(params: {
    dayOfWeek?: number;
    professorId?: string;
    classGroupId?: string;
    environmentId?: string;
    search?: string;
    activeOnly?: boolean;
  }): Promise<ScheduleWithDetails[]> {
    const where: Prisma.ScheduleWhereInput = {
      ...(params.activeOnly !== false ? { isActive: true } : {}),
      ...(params.dayOfWeek !== undefined ? { dayOfWeek: params.dayOfWeek } : {}),
      ...(params.environmentId ? { environmentId: params.environmentId } : {}),
    };

    const lessonWhere: Prisma.LessonWhereInput = {};
    if (params.professorId) {
      lessonWhere.professorId = params.professorId;
    }
    if (params.classGroupId) {
      lessonWhere.classGroupId = params.classGroupId;
    }
    if (params.search && params.search.trim()) {
      const term = params.search.trim();
      lessonWhere.OR = [
        { subject: { name: { contains: term, mode: 'insensitive' } } },
        { subject: { code: { contains: term, mode: 'insensitive' } } },
        { professor: { name: { contains: term, mode: 'insensitive' } } },
        { classGroup: { name: { contains: term, mode: 'insensitive' } } },
      ];
    }

    if (Object.keys(lessonWhere).length > 0) {
      where.lesson = lessonWhere;
    }

    return prisma.schedule.findMany({
      where,
      include: scheduleDetailedInclude,
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });
  }

  async findByIdWithDetails(id: string): Promise<ScheduleWithDetails | null> {
    return prisma.schedule.findUnique({
      where: { id },
      include: scheduleDetailedInclude,
    });
  }

  async findIdsByEnvironmentId(
    environmentId: string,
    tx?: Prisma.TransactionClient
  ): Promise<string[]> {
    const client = tx ?? prisma;
    const rows = await client.schedule.findMany({
      where: { environmentId },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  async create(data: CreateScheduleInput) {
    return prisma.schedule.create({
      data: {
        lessonId: data.lessonId,
        environmentId: data.environmentId,
        dayOfWeek: data.dayOfWeek,
        startTime: data.startTime,
        endTime: data.endTime,
        validFrom: data.validFrom,
        validUntil: data.validUntil,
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
  }

  async deactivate(id: string) {
    return prisma.schedule.update({
      where: { id },
      data: { isActive: false },
    });
  }
}

export const scheduleRepository = new ScheduleRepository();

