import { AuditOrigin, Prisma } from '@prisma/client';
import { auditRepository } from '../../repositories/audit.repository';
import {
  CreateBlockInput,
  CreateEnvironmentInput,
  CreateFloorInput,
  infrastructureRepository,
} from '../../repositories/infrastructure.repository';
import { AppError } from '../../utils/errors';
import { emitOccupancyUpdated } from '../../websocket/socket';
import { resolveEnvironmentMapPosition } from './environmentSpatialResolver';

export type { CreateBlockInput, CreateFloorInput, CreateEnvironmentInput };

async function recordAdminAudit(
  actionType: string,
  entityName: string,
  entityId: string,
  description: string,
  userId: string
) {
  return auditRepository.create({
    origin: AuditOrigin.MANUAL_ADMIN,
    actionType,
    entityName,
    entityId,
    description,
    userId,
  });
}

function emitCrudOccupancyUpdate(reason: string) {
  emitOccupancyUpdated({
    reason,
    trigger: 'CRUD_UPDATE',
    occurredAt: new Date().toISOString(),
  });
}

async function resolveCrudMapPosition(
  code: string,
  data: CreateEnvironmentInput
): Promise<Prisma.InputJsonValue | undefined> {
  if (data.mapPosition !== undefined) {
    return data.mapPosition;
  }

  const floor = await infrastructureRepository.findFloorWithBlockAndSiblingPositions(data.floorId);
  if (!floor) {
    return undefined;
  }

  const siblingPositions = floor.block?.floors
    ? floor.block.floors.flatMap((f) => f.environments ?? [])
    : floor.environments ?? [];

  return resolveEnvironmentMapPosition({
    code,
    blockCode: floor.block.code,
    blockName: floor.block.name,
    floorName: floor.name,
    siblingPositions,
  }) as unknown as Prisma.InputJsonValue;
}

/**
 * Lista todos os blocos acadêmicos com seus andares e ambientes vinculados.
 */
export async function listBlocks(includeInactive = true) {
  return infrastructureRepository.findAllBlocks(includeInactive);
}

/**
 * Cadastra um novo bloco acadêmico e registra auditoria administrativa.
 */
export async function createBlock(data: CreateBlockInput, adminUserId: string) {
  const block = await infrastructureRepository.createBlock({
    code: data.code.trim(),
    name: data.name.trim(),
    description: data.description?.trim() || null,
  });
  await recordAdminAudit('BLOCK_CREATED', 'Block', block.id, `Bloco cadastrado: ${block.name} (Código ${block.code})`, adminUserId);
  return block;
}

/**
 * Ativa ou desativa logicamente um bloco (RN06), registrando auditoria e notificando clientes.
 */
export async function toggleBlockActive(id: string, isActive: boolean, adminUserId: string) {
  const block = await infrastructureRepository.updateBlockActive(id, isActive);
  await recordAdminAudit(
    isActive ? 'BLOCK_ACTIVATED' : 'BLOCK_DEACTIVATED',
    'Block',
    block.id,
    `Bloco ${block.code} (${block.name}) ${isActive ? 'reativado' : 'desativado logicamente'}`,
    adminUserId
  );
  emitCrudOccupancyUpdate(`Status do Bloco ${block.code} alterado`);
  return block;
}

/**
 * Lista os andares cadastrados, opcionalmente filtrados por bloco.
 */
export async function listFloors(blockId?: string) {
  return infrastructureRepository.findAllFloors(blockId);
}

/**
 * Cadastra um novo andar em um bloco e registra auditoria administrativa.
 */
export async function createFloor(data: CreateFloorInput, adminUserId: string) {
  const floor = await infrastructureRepository.createFloor({
    blockId: data.blockId,
    level: data.level,
    name: data.name.trim(),
  });
  await recordAdminAudit('FLOOR_CREATED', 'Floor', floor.id, `Andar cadastrado: ${floor.name} (Nível ${floor.level}) no ${floor.block.name}`, adminUserId);
  return floor;
}

/**
 * Lista todos os ambientes cadastrados ordenados por código.
 */
export async function listEnvironments() {
  return infrastructureRepository.findAllEnvironments();
}

/**
 * Cadastra um novo ambiente validando código de 3 dígitos (D10/D11),
 * resolvendo coordenadas SVG sem colisão e emitindo evento de atualização em tempo real.
 */
export async function createEnvironment(data: CreateEnvironmentInput, adminUserId: string) {
  const code = data.code.trim();
  if (!/^\d{3}$/.test(code)) {
    throw new AppError(
      'O código do ambiente na UNIFIO deve possuir exatamente 3 dígitos (1º = Bloco, 2º = Andar, 3º = Sala - Regra D10/D11).',
      400,
      'INVALID_ENVIRONMENT_CODE'
    );
  }

  const mapPosition = await resolveCrudMapPosition(code, data);
  const env = await infrastructureRepository.createEnvironment({
    code,
    name: data.name.trim(),
    type: data.type,
    capacity: data.capacity ?? 40,
    floorId: data.floorId,
    mapPosition,
  });

  await recordAdminAudit(
    'ENVIRONMENT_CREATED',
    'Environment',
    env.id,
    `Ambiente cadastrado: ${env.code} - ${env.name} (${env.floor.block.name}, ${env.floor.name})`,
    adminUserId
  );
  emitCrudOccupancyUpdate(`Novo ambiente cadastrado: Sala ${env.code}`);
  return env;
}

/**
 * Ativa ou inativa logicamente um ambiente (RN06), registrando auditoria e notificando clientes.
 */
export async function toggleEnvironmentActive(id: string, isActive: boolean, adminUserId: string) {
  const env = await infrastructureRepository.updateEnvironmentActive(id, isActive);
  await recordAdminAudit(
    isActive ? 'ENVIRONMENT_ACTIVATED' : 'ENVIRONMENT_DEACTIVATED',
    'Environment',
    env.id,
    `Ambiente ${env.code} (${env.name}) ${isActive ? 'ativado' : 'inativado administrativamente (RN06)'}`,
    adminUserId
  );
  emitCrudOccupancyUpdate(`Ambiente ${env.code} ${isActive ? 'ativado' : 'inativado'}`);
  return env;
}

export const infrastructureCrudService = {
  listBlocks,
  createBlock,
  toggleBlockActive,
  listFloors,
  createFloor,
  listEnvironments,
  createEnvironment,
  toggleEnvironmentActive,
};
