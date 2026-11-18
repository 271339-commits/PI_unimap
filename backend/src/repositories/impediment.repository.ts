import { ImpedimentSeverity, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface CreateImpedimentInput {
  environmentId: string;
  severity: ImpedimentSeverity;
  reason: string;
  startsAt: Date;
  endsAt: Date | null;
  createdByUserId: string;
}

/**
 * Repositório de persistência e consulta de impedimentos físicos de ambientes.
 */
export class ImpedimentRepository {
  async findByIdWithEnvironment(id: string) {
    return prisma.impediment.findUnique({
      where: { id },
      include: { environment: true },
    });
  }

  async create(data: CreateImpedimentInput, tx?: Prisma.TransactionClient) {
    const client = tx ?? prisma;
    return client.impediment.create({
      data: {
        environmentId: data.environmentId,
        severity: data.severity,
        reason: data.reason,
        startsAt: data.startsAt,
        endsAt: data.endsAt,
        createdByUserId: data.createdByUserId,
      },
    });
  }

  async release(
    id: string,
    releasedAt: Date,
    releasedByUserId: string,
    tx?: Prisma.TransactionClient
  ) {
    const client = tx ?? prisma;
    return client.impediment.update({
      where: { id },
      data: {
        releasedAt,
        releasedByUserId,
      },
      include: {
        environment: true,
      },
    });
  }

  async findActive(referenceAt: Date) {
    return prisma.impediment.findMany({
      where: {
        AND: [
          { OR: [{ releasedAt: null }, { releasedAt: { gt: referenceAt } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: referenceAt } }] },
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
    });
  }
}

export const impedimentRepository = new ImpedimentRepository();
