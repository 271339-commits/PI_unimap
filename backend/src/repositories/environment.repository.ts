import { prisma } from '../config/prisma';
import { Prisma } from '@prisma/client';

export const environmentOccupancyInclude = {
  floor: {
    include: {
      block: true,
    },
  },
  impediments: {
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

/**
 * Monta o `include` de ocupação garantindo simetria com `isImpedimentActiveAt`:
 * quando `at` é informado, inclui impedimentos ainda não liberados naquele instante (`releasedAt > at`).
 */
export function buildOccupancyInclude(at?: Date) {
  return {
    ...environmentOccupancyInclude,
    impediments: {
      ...environmentOccupancyInclude.impediments,
      where: at ? { OR: [{ releasedAt: null }, { releasedAt: { gt: at } }] } : { releasedAt: null },
    },
  } satisfies Prisma.EnvironmentInclude;
}

export class EnvironmentRepository {
  async findAllForOccupancy(filters?: {
    blockCode?: string;
    floorLevel?: number;
    at?: Date;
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
      include: buildOccupancyInclude(filters?.at),
      orderBy: [{ code: 'asc' }],
    });
  }

  async findByIdForOccupancy(id: string, at?: Date): Promise<EnvironmentWithOccupancyRelations | null> {
    return prisma.environment.findUnique({
      where: { id },
      include: buildOccupancyInclude(at),
    });
  }

  async findByCodeForOccupancy(code: string, at?: Date): Promise<EnvironmentWithOccupancyRelations | null> {
    return prisma.environment.findUnique({
      where: { code },
      include: buildOccupancyInclude(at),
    });
  }
}

export const environmentRepository = new EnvironmentRepository();

