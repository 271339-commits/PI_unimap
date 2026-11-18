import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  apiClient,
  fetchActiveOperations,
  registerOperationalChange,
  releaseImpedimentRequest,
  revokeOperationRequest,
} from '../api';
import { ActiveOperationsResponse } from '../../types/api';

const EMPTY_ACTIVE_OPS: ActiveOperationsResponse = {
  activeImpediments: [],
  activeChanges: [],
};

describe('Contrato API de Operações Administrativas (Spec 007 — CA-01 / CA-02 / CA-03)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('registerOperationalChange preserva chamadas legadas e propaga dayOfWeek e referenceAt quando informados', async () => {
    const postSpy = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValue({ data: { ok: true } });

    const legacyPayload = {
      originEnvironmentId: 'env-208',
      scheduleId: 'sch-208-seg',
      type: 'ROOM_TRANSFER' as const,
      destinationEnvironmentId: 'env-210',
      reason: 'Manutenção no projetor',
      applyOriginImpediment: true,
      impedimentSeverity: 'BLOCKED' as const,
    };

    const legacyResult = await registerOperationalChange(legacyPayload);
    expect(legacyResult).toEqual({ ok: true });
    expect(postSpy).toHaveBeenNthCalledWith(1, '/operations/register', legacyPayload);

    const payloadArg1 = postSpy.mock.calls[0][1] as Record<string, unknown>;
    expect('dayOfWeek' in payloadArg1).toBe(false);
    expect('referenceAt' in payloadArg1).toBe(false);

    const simulatedPayload = {
      originEnvironmentId: 'env-208',
      scheduleId: 'sch-208-ter',
      type: 'ROOM_TRANSFER' as const,
      destinationEnvironmentId: 'env-210',
      reason: 'Manutenção no projetor',
      dayOfWeek: 2,
      referenceAt: '2026-11-17T21:15:00-03:00',
      applyOriginImpediment: true,
      impedimentSeverity: 'BLOCKED' as const,
    };

    await registerOperationalChange(simulatedPayload);
    expect(postSpy).toHaveBeenNthCalledWith(2, '/operations/register', simulatedPayload);

    const sundayPayload = {
      originEnvironmentId: 'env-713',
      type: 'CANCELLATION' as const,
      reason: 'Manutenção elétrica programada',
      dayOfWeek: 0,
      referenceAt: '2026-11-15T14:00:00-03:00',
      applyOriginImpediment: true,
      impedimentSeverity: 'UNUSABLE' as const,
    };

    await registerOperationalChange(sundayPayload);
    expect(postSpy).toHaveBeenNthCalledWith(3, '/operations/register', sundayPayload);
  });

  it('fetchActiveOperations omite { params } quando vazio/undefined e envia ?at= ou ?referenceAt= quando definidos', async () => {
    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValue({ data: EMPTY_ACTIVE_OPS });

    const res = await fetchActiveOperations();
    expect(res).toEqual(EMPTY_ACTIVE_OPS);
    expect(getSpy).toHaveBeenNthCalledWith(1, '/operations/active');
    expect(getSpy.mock.calls[0]).toHaveLength(1);

    await fetchActiveOperations({});
    expect(getSpy).toHaveBeenNthCalledWith(2, '/operations/active');
    expect(getSpy.mock.calls[1]).toHaveLength(1);

    await fetchActiveOperations({ at: undefined, referenceAt: '   ' });
    expect(getSpy).toHaveBeenNthCalledWith(3, '/operations/active');
    expect(getSpy.mock.calls[2]).toHaveLength(1);

    await fetchActiveOperations({ at: '2026-11-18T19:30:00-03:00' });
    expect(getSpy).toHaveBeenNthCalledWith(4, '/operations/active', {
      params: { at: '2026-11-18T19:30:00-03:00' },
    });

    await fetchActiveOperations({ referenceAt: '2026-11-17T21:15:00-03:00' });
    expect(getSpy).toHaveBeenNthCalledWith(5, '/operations/active', {
      params: { referenceAt: '2026-11-17T21:15:00-03:00' },
    });
  });

  it('releaseImpedimentRequest omite referenceAt quando undefined/vazio e inclui quando informado', async () => {
    const patchSpy = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValue({ data: { id: 'imp-713', releasedAt: '2026-11-18T22:30:00.000Z' } });

    await releaseImpedimentRequest('imp-713');
    expect(patchSpy).toHaveBeenNthCalledWith(1, '/impediments/imp-713/release', {
      revertAssociatedTransfers: false,
    });
    expect('referenceAt' in (patchSpy.mock.calls[0][1] as Record<string, unknown>)).toBe(false);

    await releaseImpedimentRequest('imp-713', true, undefined);
    expect(patchSpy).toHaveBeenNthCalledWith(2, '/impediments/imp-713/release', {
      revertAssociatedTransfers: true,
    });
    expect('referenceAt' in (patchSpy.mock.calls[1][1] as Record<string, unknown>)).toBe(false);

    await releaseImpedimentRequest('imp-713', false, '   ');
    expect(patchSpy).toHaveBeenNthCalledWith(3, '/impediments/imp-713/release', {
      revertAssociatedTransfers: false,
    });
    expect('referenceAt' in (patchSpy.mock.calls[2][1] as Record<string, unknown>)).toBe(false);

    const released = await releaseImpedimentRequest(
      'imp-208',
      true,
      '2026-11-18T19:30:00-03:00'
    );
    expect(released).toEqual({ id: 'imp-713', releasedAt: '2026-11-18T22:30:00.000Z' });
    expect(patchSpy).toHaveBeenNthCalledWith(4, '/impediments/imp-208/release', {
      revertAssociatedTransfers: true,
      referenceAt: '2026-11-18T19:30:00-03:00',
    });
  });

  it('revokeOperationRequest envia body { referenceAt } apenas quando definido', async () => {
    const patchSpy = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValue({ data: { id: 'chg-208', isActive: false } });

    await revokeOperationRequest('chg-208');
    expect(patchSpy).toHaveBeenNthCalledWith(1, '/operations/chg-208/revoke');
    expect(patchSpy.mock.calls[0]).toHaveLength(1);

    await revokeOperationRequest('chg-208', undefined);
    expect(patchSpy).toHaveBeenNthCalledWith(2, '/operations/chg-208/revoke');
    expect(patchSpy.mock.calls[1]).toHaveLength(1);

    await revokeOperationRequest('chg-208', '  ');
    expect(patchSpy).toHaveBeenNthCalledWith(3, '/operations/chg-208/revoke');
    expect(patchSpy.mock.calls[2]).toHaveLength(1);

    const result = await revokeOperationRequest('chg-208', '2026-11-18T19:30:00-03:00');
    expect(result).toEqual({ id: 'chg-208', isActive: false });
    expect(patchSpy).toHaveBeenNthCalledWith(4, '/operations/chg-208/revoke', {
      referenceAt: '2026-11-18T19:30:00-03:00',
    });
  });
});
