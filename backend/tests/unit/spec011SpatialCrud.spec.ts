import { EnvironmentType } from '@prisma/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '../../src/config/prisma';
import { createEnvironmentSchema } from '../../src/controllers/crudSchemas';
import { auditRepository } from '../../src/repositories/audit.repository';
import { infrastructureRepository } from '../../src/repositories/infrastructure.repository';
import { infrastructureCrudService } from '../../src/services/crud';
import {
  isValidSvgMapPosition,
  OFFICIAL_SPATIAL_BLOCK_ANCHORS,
  resolveEnvironmentMapPosition,
} from '../../src/services/crud/environmentSpatialResolver';
import { evaluateEnvironmentPrecedence } from '../../src/services/occupancy/occupancyPrecedenceEvaluator';
import type { EnvironmentMapPositionDTO } from '../../src/types/occupancy.types';
import { extractSaoPauloParts } from '../../src/utils/timezone';
import * as socketModule from '../../src/websocket/socket';
import { buildUnifioBaseRoom } from '../helpers/unifioFixtures';

const ADMIN_ID = 'usr-admin-es';
const FLOOR_7_1_UUID = '11111111-1111-4111-8111-111111111111';
const BLOCK_7_SIBLINGS_BY_LEVEL = [
  { level: 0, environments: [{ code: '705', mapPosition: { originX: 1275, originY: 125, rotationDeg: 10, localX: -135, localY: -18 } }, { code: '709', mapPosition: { originX: 1275, originY: 125, rotationDeg: 10, localX: -45, localY: -18 } }] },
  { level: 1, environments: [{ code: '711', mapPosition: { originX: 1275, originY: 125, rotationDeg: 10, localX: 45, localY: -18 } }, { code: '712', mapPosition: { originX: 1275, originY: 125, rotationDeg: 10, localX: 135, localY: -18 } }, { code: '713', mapPosition: { originX: 1275, originY: 125, rotationDeg: 10, localX: -95, localY: 42 } }] },
  { level: 2, environments: [{ code: '725', mapPosition: { originX: 1275, originY: 125, rotationDeg: 10, localX: 0, localY: 42 } }] },
  { level: 3, environments: [{ code: '730', mapPosition: { originX: 1275, originY: 125, rotationDeg: 10, localX: 95, localY: 42 } }] },
];

function mockCrudSideEffects() {
  vi.spyOn(auditRepository, 'create').mockResolvedValue({ id: 'aud-spec011' } as never);
  vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);
}

describe('Spec 011 (T02) — Spatial Resolver, CRUD sem Placeholder e DTO Espacial', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('valida isValidSvgMapPosition e cobre todas as âncoras oficiais (1..7, CONVIVENCIA, LASP)', () => {
    expect(OFFICIAL_SPATIAL_BLOCK_ANCHORS.map((a) => a.blockCode)).toEqual([
      '1', '2', '3', '4', '5', '6', '7', 'CONVIVENCIA', 'LASP',
    ]);
    expect(isValidSvgMapPosition({ originX: 1275, originY: 125, rotationDeg: 10, localX: 0, localY: 42, routeWaypoints: [[1465, 1170], [1265, 250]] })).toBe(true);
    expect(isValidSvgMapPosition({ x: 1, y: 1, width: 1, height: 1 })).toBe(false);
    expect(isValidSvgMapPosition({ block: 7, slot: 1 })).toBe(false);
    expect(isValidSvgMapPosition(null)).toBe(false);
    expect(isValidSvgMapPosition({ originX: Number.NaN, originY: 0, rotationDeg: 0, localX: 0, localY: 0 })).toBe(false);

    const conv = resolveEnvironmentMapPosition({ code: 'giovanelli', blockCode: 'CONVIVENCIA', blockName: 'Convivência', floorName: 'Térreo' });
    const lasp = resolveEnvironmentMapPosition({ code: 'lasp', blockCode: 'LASP', blockName: 'LASP', floorName: 'Térreo' });
    expect(isValidSvgMapPosition(conv)).toBe(true);
    expect(isValidSvgMapPosition(lasp)).toBe(true);
    expect(conv.blockFilterKey).toBe('Convivência');
    expect(lasp.blockFilterKey).toBe('LASP');
    expect(conv.routeWaypoints?.[0]).toEqual([1465, 1170]);
    expect(lasp.routeWaypoints?.[0]).toEqual([1465, 1170]);
  });

  it('resolve mapPosition sem colisão (>= 38px) considerando irmãos em todos os andares do Bloco 7 (levels 0..3)', async () => {
    mockCrudSideEffects();
    const block7 = { id: 'blk-7', code: '7', name: 'Bloco 7 - Central 07', floors: BLOCK_7_SIBLINGS_BY_LEVEL };
    vi.spyOn(infrastructureRepository, 'findFloorWithBlockAndSiblingPositions').mockResolvedValue({
      id: FLOOR_7_1_UUID, level: 1, name: '1º Andar (Central 07)', blockId: 'blk-7',
      environments: BLOCK_7_SIBLINGS_BY_LEVEL[1].environments,
      block: block7,
    } as never);
    const createSpy = vi.spyOn(infrastructureRepository, 'createEnvironment').mockResolvedValue({
      id: 'env-714', code: '714', name: 'Sala 714', floor: { id: FLOOR_7_1_UUID, level: 1, name: '1º Andar (Central 07)', block: block7 },
    } as never);

    await infrastructureCrudService.createEnvironment(
      { code: '714', name: 'Sala 714', type: EnvironmentType.CLASSROOM, floorId: FLOOR_7_1_UUID },
      ADMIN_ID
    );

    const sentPayload = createSpy.mock.calls[0][0];
    expect(sentPayload.mapPosition).not.toEqual({ x: 1, y: 1, width: 1, height: 1 });
    expect(isValidSvgMapPosition(sentPayload.mapPosition)).toBe(true);
    const pos = sentPayload.mapPosition as unknown as EnvironmentMapPositionDTO;
    expect(pos).toMatchObject({ originX: 1275, originY: 125, rotationDeg: 10, shortLabel: '714', blockFilterKey: 'Bloco 7' });
    expect(pos.routeWaypoints?.[0]).toEqual([1465, 1170]);

    const allPeers = BLOCK_7_SIBLINGS_BY_LEVEL.flatMap((f) => f.environments);
    for (const peer of allPeers) {
      const dist = Math.hypot(pos.localX - peer.mapPosition.localX, pos.localY - peer.mapPosition.localY);
      expect(dist).toBeGreaterThanOrEqual(38);
    }
  });

  it('resolve coordenadas determinísticas em bloco inédito (Bloco 8) sem colisão entre 801 e 802', async () => {
    mockCrudSideEffects();
    const block8 = { id: 'blk-8', code: '8', name: 'Bloco 8 - Anexo ES', floors: [{ level: 0, environments: [] as Array<{ code: string; mapPosition: unknown }> }] };
    const findFloorSpy = vi.spyOn(infrastructureRepository, 'findFloorWithBlockAndSiblingPositions').mockResolvedValue({
      id: 'flr-8-0', level: 0, name: 'Térreo (Central 08)', blockId: 'blk-8', environments: [], block: block8,
    } as never);
    const createSpy = vi.spyOn(infrastructureRepository, 'createEnvironment').mockImplementation(async (input) => ({
      id: `env-${input.code}`, ...input, floor: { id: 'flr-8-0', level: 0, name: 'Térreo (Central 08)', block: block8 },
    }) as never);

    await infrastructureCrudService.createEnvironment({ code: '801', name: 'Sala 801', type: EnvironmentType.CLASSROOM, floorId: 'flr-8-0' }, ADMIN_ID);
    const pos801 = createSpy.mock.calls[0][0].mapPosition as unknown as EnvironmentMapPositionDTO;
    expect(isValidSvgMapPosition(pos801)).toBe(true);
    expect(pos801).toMatchObject({ originX: 1780, originY: 440, rotationDeg: 0, blockFilterKey: 'Bloco 8', shortLabel: '801' });

    findFloorSpy.mockResolvedValue({
      id: 'flr-8-0', level: 0, name: 'Térreo (Central 08)', blockId: 'blk-8',
      environments: [{ code: '801', mapPosition: pos801 }],
      block: { ...block8, floors: [{ level: 0, environments: [{ code: '801', mapPosition: pos801 }] }] },
    } as never);

    await infrastructureCrudService.createEnvironment({ code: '802', name: 'Sala 802', type: EnvironmentType.CLASSROOM, floorId: 'flr-8-0' }, ADMIN_ID);
    const pos802 = createSpy.mock.calls[1][0].mapPosition as unknown as EnvironmentMapPositionDTO;
    expect(isValidSvgMapPosition(pos802)).toBe(true);
    expect(Math.hypot(pos801.localX - pos802.localX, pos801.localY - pos802.localY)).toBeGreaterThanOrEqual(38);
  });

  it('preserva mapPosition explícito e valida crudSchemas.ts com/sem mapPosition', async () => {
    mockCrudSideEffects();
    const explicitPos: EnvironmentMapPositionDTO = {
      originX: 1275, originY: 125, rotationDeg: 10, localX: 150, localY: 30,
      routeWaypoints: [[1465, 1170], [1265, 250]], shortLabel: '715', blockFilterKey: 'Bloco 7',
    };
    const parsedWithPos = createEnvironmentSchema.parse({
      code: '715', name: 'Lab 715', floorId: FLOOR_7_1_UUID, mapPosition: explicitPos,
    });
    expect(parsedWithPos.mapPosition).toEqual(explicitPos);
    expect(createEnvironmentSchema.safeParse({
      code: '715', name: 'Lab 715', floorId: FLOOR_7_1_UUID, mapPosition: { x: 1, y: 1 },
    }).success).toBe(false);

    const findFloorSpy = vi.spyOn(infrastructureRepository, 'findFloorWithBlockAndSiblingPositions');
    const createSpy = vi.spyOn(infrastructureRepository, 'createEnvironment').mockResolvedValue({
      id: 'env-715', code: '715', name: 'Lab 715', floor: { id: FLOOR_7_1_UUID, level: 1, name: '1º Andar', block: { name: 'Bloco 7' } },
    } as never);

    await infrastructureCrudService.createEnvironment(
      { code: '715', name: 'Lab 715', type: EnvironmentType.LABORATORY, floorId: FLOOR_7_1_UUID, mapPosition: explicitPos as never },
      ADMIN_ID
    );
    expect(findFloorSpy).not.toHaveBeenCalled();
    expect(createSpy).toHaveBeenCalledWith(expect.objectContaining({ mapPosition: explicitPos }));
  });

  it('repassa mapPosition: undefined quando floorId não existir (preservando P2003) e jamais grava placeholder no repositório', async () => {
    mockCrudSideEffects();
    vi.spyOn(infrastructureRepository, 'findFloorWithBlockAndSiblingPositions').mockResolvedValue(null);
    const repoCreateSpy = vi.spyOn(infrastructureRepository, 'createEnvironment').mockResolvedValue({
      id: 'env-missing', code: '999', name: 'FK Missing', floor: { id: 'missing', level: 0, name: 'N/A', block: { name: 'N/A' } },
    } as never);

    await infrastructureCrudService.createEnvironment(
      { code: '999', name: 'FK Missing', type: EnvironmentType.CLASSROOM, floorId: '00000000-0000-0000-0000-000000000000' },
      ADMIN_ID
    );
    expect(repoCreateSpy).toHaveBeenCalledWith(expect.objectContaining({ mapPosition: undefined }));
    repoCreateSpy.mockRestore();

    const prismaCreateSpy = vi.spyOn(prisma.environment, 'create').mockResolvedValue({ id: 'env-raw' } as never);
    await infrastructureRepository.createEnvironment({
      code: '999', name: 'Sem Placeholder', type: EnvironmentType.CLASSROOM, floorId: 'flr-none',
    });
    const prismaData = prismaCreateSpy.mock.calls[0][0].data as Record<string, unknown>;
    expect(prismaData.mapPosition).toBeUndefined();
    expect(JSON.stringify(prismaData)).not.toContain('"width":1');
  });

  it('propaga EnvironmentMapPositionDTO completo em evaluateEnvironmentPrecedence', () => {
    const svgPos: EnvironmentMapPositionDTO = {
      originX: 1240, originY: 455, rotationDeg: 12, localX: -28, localY: -58,
      routeWaypoints: [[1465, 1170], [1205, 595]], shortLabel: '208', blockFilterKey: 'Bloco 2', walkTime: '~3 min', sector: 'Central 02 • Térreo',
    };
    const env208 = buildUnifioBaseRoom('208', { mapPosition: svgPos as never });
    const evaluated = evaluateEnvironmentPrecedence(env208, extractSaoPauloParts('2026-11-16T19:30:00.000-03:00'));
    expect(evaluated.mapPosition).toEqual(svgPos);
  });
});
