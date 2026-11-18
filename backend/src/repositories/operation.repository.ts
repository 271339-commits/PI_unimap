import { OperationalChangeType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface CreateOperationalChangeInput {
  scheduleId: string;
  type: OperationalChangeType;
  destinationEnvironmentId: string | null;
  reason: string;
  startsAt: Date;
  endsAt: Date;
  createdByUserId: string;
}

const operationalChangeScheduleInclude = {
  environment: true,
  lesson: {
    include: {
      subject: true,
      professor: true,
      classGroup: true,
    },
  },
} satisfies Prisma.ScheduleInclude;

/**
 * Repositório de persistência e consulta de alterações operacionais (transferências e cancelamentos).
 */
export class OperationRepository {
  async findByIdWithDetails(id: string) {
    return prisma.operationalChange.findUnique({
      where: { id },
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
  }

  async deactivateOverlappingForSchedule(
    scheduleId: string,
    startsAt: Date,
    endsAt: Date,
    tx?: Prisma.TransactionClient
  ) {
    const client = tx ?? prisma;
    return client.operationalChange.updateMany({
      where: {
        scheduleId,
        isActive: true,
        startsAt: { lte: endsAt },
        endsAt: { gte: startsAt },
      },
      data: {
        isActive: false,
      },
    });
  }

  async create(data: CreateOperationalChangeInput, tx?: Prisma.TransactionClient) {
    const client = tx ?? prisma;
    return client.operationalChange.create({
      data: {
        scheduleId: data.scheduleId,
        type: data.type,
        destinationEnvironmentId: data.destinationEnvironmentId,
        reason: data.reason,
        startsAt: data.startsAt,
        endsAt: data.endsAt,
        createdByUserId: data.createdByUserId,
        isActive: true,
      },
      include: {
        destinationEnvironment: true,
        schedule: {
          include: operationalChangeScheduleInclude,
        },
      },
    });
  }

  async deactivateByScheduleIdsAfter(
    scheduleIds: string[],
    referenceAt: Date,
    tx?: Prisma.TransactionClient
  ) {
    const client = tx ?? prisma;
    return client.operationalChange.updateMany({
      where: {
        scheduleId: { in: scheduleIds },
        isActive: true,
        endsAt: { gte: referenceAt },
      },
      data: {
        isActive: false,
      },
    });
  }

  async revokeById(id: string, tx?: Prisma.TransactionClient) {
    const client = tx ?? prisma;
    return client.operationalChange.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async findActive(referenceAt: Date) {
    return prisma.operationalChange.findMany({
      where: {
        isActive: true,
        endsAt: { gte: referenceAt },
      },
      include: {
        destinationEnvironment: true,
        createdBy: {
          select: { id: true, name: true, email: true },
        },
        schedule: {
          include: operationalChangeScheduleInclude,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

export const operationRepository = new OperationRepository();
