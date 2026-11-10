import { prisma } from '../config/prisma';
import { Prisma } from '@prisma/client';

export const environmentOccupancyInclude = {
  floor: {
    include: {
      block: true,
    },
  },
  impediments: {
    where: {
      releasedAt: null,
    },
    include: {
      createdBy: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      startsAt: 'desc' as const,
    },
  },
  officialSchedules: {
    where: {
      isActive: true,
    },
    include: {
      environment: true,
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
          destinationEnvironment: true,
        },
        orderBy: {
          createdAt: 'desc' as const,
        },
      },
    },
    orderBy: {
      startTime: 'asc' as const,
    },
  },
  transferredChanges: {
    where: {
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
              classGroup: {
                include: {
                  course: true,
                },
              },
            },
          },
        },
      },
    },
    orderBy: {
      createdAt: 'desc' as const,
    },
  },
} satisfies Prisma.EnvironmentInclude;

export type EnvironmentWithOccupancyRelations = Prisma.EnvironmentGetPayload<{
  include: typeof environmentOccupancyInclude;
}>;

export class EnvironmentRepository {
  async findAllForOccupancy(filters?: {
    blockCode?: string;
    floorLevel?: number;
  }): Promise<EnvironmentWithOccupancyRelations[]> {
    const where: Prisma.EnvironmentWhereInput = {};

    if (filters?.blockCode || filters?.floorLevel !== undefined) {
      where.floor = {
        ...(filters.floorLevel !== undefined ? { level: filters.floorLevel } : {}),
        ...(filters.blockCode ? { block: { code: filters.blockCode } } : {}),
      };
    }

    return prisma.environment.findMany({
      where,
      include: environmentOccupancyInclude,
      orderBy: [{ code: 'asc' }],
    });
  }

  async findByIdForOccupancy(id: string): Promise<EnvironmentWithOccupancyRelations | null> {
    return prisma.environment.findUnique({
      where: { id },
      include: environmentOccupancyInclude,
    });
  }

  async findByCodeForOccupancy(code: string): Promise<EnvironmentWithOccupancyRelations | null> {
    return prisma.environment.findUnique({
      where: { code },
      include: environmentOccupancyInclude,
    });
  }
}

export const environmentRepository = new EnvironmentRepository();

