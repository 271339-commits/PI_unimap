import { EnvironmentType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

export interface CreateBlockInput {
  code: string;
  name: string;
  description?: string | null;
}

export interface CreateFloorInput {
  blockId: string;
  level: number;
  name: string;
}

export interface CreateEnvironmentInput {
  code: string;
  name: string;
  type: EnvironmentType;
  capacity?: number;
  floorId: string;
  mapPosition?: Prisma.InputJsonValue;
}

/**
 * Repositório de persistência e consulta CRUD da infraestrutura física (blocos, andares e ambientes).
 */
export class InfrastructureRepository {
  async findAllBlocks(includeInactive = true) {
    return prisma.block.findMany({
      where: includeInactive ? {} : { isActive: true },
      include: {
        floors: {
          orderBy: { level: 'asc' },
          include: {
            environments: {
              orderBy: { code: 'asc' },
            },
          },
        },
      },
      orderBy: { code: 'asc' },
    });
  }

  async createBlock(data: CreateBlockInput) {
    return prisma.block.create({
      data: {
        code: data.code.trim(),
        name: data.name.trim(),
        description: data.description?.trim() || null,
        isActive: true,
      },
    });
  }

  async updateBlockActive(id: string, isActive: boolean) {
    return prisma.block.update({
      where: { id },
      data: { isActive },
    });
  }

  async findAllFloors(blockId?: string) {
    return prisma.floor.findMany({
      where: blockId ? { blockId } : {},
      include: {
        block: true,
        environments: {
          orderBy: { code: 'asc' },
        },
      },
      orderBy: [{ block: { code: 'asc' } }, { level: 'asc' }],
    });
  }

  async createFloor(data: CreateFloorInput) {
    return prisma.floor.create({
      data: {
        blockId: data.blockId,
        level: data.level,
        name: data.name.trim(),
      },
      include: { block: true },
    });
  }

  async findEnvironmentById(id: string) {
    return prisma.environment.findUnique({
      where: { id },
    });
  }

  async findAllEnvironments() {
    return prisma.environment.findMany({
      include: {
        floor: {
          include: {
            block: true,
          },
        },
      },
      orderBy: { code: 'asc' },
    });
  }

  async findFloorWithBlockAndSiblingPositions(floorId: string) {
    return prisma.floor.findUnique({
      where: { id: floorId },
      include: {
        environments: {
          select: { code: true, mapPosition: true },
        },
        block: {
          include: {
            floors: {
              include: {
                environments: {
                  select: { code: true, mapPosition: true },
                },
              },
            },
          },
        },
      },
    });
  }

  async createEnvironment(data: CreateEnvironmentInput) {
    return prisma.environment.create({
      data: {
        code: data.code.trim(),
        name: data.name.trim(),
        type: data.type,
        capacity: data.capacity ?? 40,
        floorId: data.floorId,
        isActive: true,
        ...(data.mapPosition !== undefined ? { mapPosition: data.mapPosition } : {}),
      },
      include: {
        floor: { include: { block: true } },
      },
    });
  }

  async updateEnvironmentActive(id: string, isActive: boolean) {
    return prisma.environment.update({
      where: { id },
      data: { isActive },
    });
  }
}

export const infrastructureRepository = new InfrastructureRepository();
