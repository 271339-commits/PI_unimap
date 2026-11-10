import { AuditOrigin, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface CreateAuditLogInput {
  origin?: AuditOrigin;
  actionType: string;
  entityName: string;
  entityId: string;
  description: string;
  metadata?: Prisma.InputJsonValue;
  userId?: string | null;
}

export class AuditRepository {
  async create(
    data: CreateAuditLogInput,
    tx?: Prisma.TransactionClient
  ) {
    const client = tx || prisma;
    return client.auditHistory.create({
      data: {
        origin: data.origin ?? AuditOrigin.MANUAL_ADMIN,
        actionType: data.actionType,
        entityName: data.entityName,
        entityId: data.entityId,
        description: data.description,
        metadata: data.metadata,
        userId: data.userId ?? null,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });
  }

  async findAll(filters?: {
    origin?: AuditOrigin;
    entityName?: string;
    limit?: number;
  }) {
    const where: Prisma.AuditHistoryWhereInput = {
      ...(filters?.origin ? { origin: filters.origin } : {}),
      ...(filters?.entityName ? { entityName: filters.entityName } : {}),
    };

    return prisma.auditHistory.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: {
        occurredAt: 'desc',
      },
      take: filters?.limit ?? 100,
    });
  }
}

export const auditRepository = new AuditRepository();

