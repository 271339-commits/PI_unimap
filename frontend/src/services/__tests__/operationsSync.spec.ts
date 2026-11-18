import { afterEach, describe, expect, it, vi } from 'vitest';
import { CAMPUS_BLOCKS_CONFIG, FILTER_CHIPS } from '../../constants/mapConfig';
import { CAMPUS_BLOCK_ANCHORS, findBlockAnchorByCode } from '../../constants/spatial/blockAnchors';
import { ActiveOperationsResponse, AgendaResponse } from '../../types/api';
import { extractSaoPauloParts, getSaoPauloDayOfWeek, resolveSimulatorFieldsSP } from '../../utils/timezone';
import {
  apiClient,
  fetchActiveOperations,
  fetchSchedulesAgenda,
  registerOperationalChange,
  releaseImpedimentRequest,
  revokeOperationRequest,
} from '../api';

const EMPTY_ACTIVE_OPS: ActiveOperationsResponse = { activeImpediments: [], activeChanges: [] };

function makeAgendaResponse(dayOfWeek: number, label: string): AgendaResponse {
  return {
    evaluatedAt: { iso: '2026-11-18T19:30:00-03:00', formattedBR: '18/11/2026 19:30', timeHHmm: '19:30', dayOfWeek },
    selectedDayOfWeek: dayOfWeek,
    selectedDayLabel: label,
    activeAlerts: [],
    items: [],
  };
}

describe('Sincronização Temporal (America/Sao_Paulo) e Consistência Espacial (Spec 007 — CA-01 a CA-05)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('integra timezone.ts e api.ts no cálculo dinâmico de dayOfWeek e referenceAt (Terça 21:15 / 00:15Z, Quarta, Domingo e undefined)', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockImplementation(async (url) => {
      if (url === '/schedules/agenda') return { data: makeAgendaResponse(2, 'Terça-feira') };
      return { data: EMPTY_ACTIVE_OPS };
    });
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValue({ data: { ok: true } });

    const scenarios = [
      { simulatedAt: '2026-11-17T21:15:00-03:00', expectedDay: 2, expectedDate: '2026-11-17', expectedTime: '21:15' },
      { simulatedAt: '2026-11-18T00:15:00.000Z', expectedDay: 2, expectedDate: '2026-11-17', expectedTime: '21:15' },
      { simulatedAt: '2026-11-18T19:30:00-03:00', expectedDay: 3, expectedDate: '2026-11-18', expectedTime: '19:30' },
      { simulatedAt: '2026-11-15T14:00:00-03:00', expectedDay: 0, expectedDate: '2026-11-15', expectedTime: '14:00' },
    ];

    for (const s of scenarios) {
      const dayOfWeek = getSaoPauloDayOfWeek(s.simulatedAt);
      expect(dayOfWeek).toBe(s.expectedDay);
      expect(extractSaoPauloParts(s.simulatedAt)).toMatchObject({
        dateISO: s.expectedDate, timeHHmm: s.expectedTime, dayOfWeek: s.expectedDay,
      });
      expect(resolveSimulatorFieldsSP(s.simulatedAt)).toEqual({
        simDate: s.expectedDate, simTime: s.expectedTime, dayOfWeek: s.expectedDay,
      });

      await fetchSchedulesAgenda({ dayOfWeek, at: s.simulatedAt });
      expect(getSpy).toHaveBeenLastCalledWith('/schedules/agenda', {
        params: { dayOfWeek: s.expectedDay, at: s.simulatedAt },
      });

      await registerOperationalChange({
        originEnvironmentId: 'env-208',
        scheduleId: `sch-208-d${dayOfWeek}`,
        type: 'ROOM_TRANSFER',
        destinationEnvironmentId: 'env-210',
        reason: 'Manutenção no projetor',
        dayOfWeek,
        referenceAt: s.simulatedAt,
        applyOriginImpediment: true,
        impedimentSeverity: 'BLOCKED',
      });
      expect(postSpy).toHaveBeenLastCalledWith(
        '/operations/register',
        expect.objectContaining({ dayOfWeek: s.expectedDay, referenceAt: s.simulatedAt })
      );
    }

    // Tempo real (simulatedAt === undefined) durante Terça 21:15 -03:00 (00:15Z de Quarta)
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-18T00:15:00.000Z'));
    expect(resolveSimulatorFieldsSP(undefined)).toBeNull();
    const realtimeDay = getSaoPauloDayOfWeek(undefined);
    expect(realtimeDay).toBe(2);

    await fetchSchedulesAgenda({ dayOfWeek: realtimeDay, at: undefined });
    expect(getSpy).toHaveBeenLastCalledWith('/schedules/agenda', { params: { dayOfWeek: 2, at: undefined } });

    await registerOperationalChange({
      originEnvironmentId: 'env-713',
      type: 'CANCELLATION',
      reason: 'Manutenção elétrica',
      dayOfWeek: realtimeDay,
      referenceAt: undefined,
      applyOriginImpediment: true,
      impedimentSeverity: 'UNUSABLE',
    });
    expect(postSpy).toHaveBeenLastCalledWith(
      '/operations/register',
      expect.objectContaining({ dayOfWeek: 2, referenceAt: undefined })
    );
  });

  it('propaga ?at= e referenceAt em fetchActiveOperations, releaseImpedimentRequest e revokeOperationRequest (simulado e undefined)', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValue({ data: EMPTY_ACTIVE_OPS });
    const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValue({ data: { ok: true } });

    const simulatedAt = '2026-11-18T19:30:00-03:00';
    expect(getSaoPauloDayOfWeek(simulatedAt)).toBe(3);

    await fetchActiveOperations({ at: simulatedAt });
    expect(getSpy).toHaveBeenNthCalledWith(1, '/operations/active', { params: { at: simulatedAt } });

    await releaseImpedimentRequest('imp-713', true, simulatedAt);
    expect(patchSpy).toHaveBeenNthCalledWith(1, '/impediments/imp-713/release', {
      revertAssociatedTransfers: true, referenceAt: simulatedAt,
    });

    await releaseImpedimentRequest('imp-208', false, simulatedAt);
    expect(patchSpy).toHaveBeenNthCalledWith(2, '/impediments/imp-208/release', {
      revertAssociatedTransfers: false, referenceAt: simulatedAt,
    });

    await revokeOperationRequest('chg-208', simulatedAt);
    expect(patchSpy).toHaveBeenNthCalledWith(3, '/operations/chg-208/revoke', { referenceAt: simulatedAt });

    await fetchActiveOperations({ at: undefined });
    expect(getSpy).toHaveBeenNthCalledWith(2, '/operations/active');
    expect(getSpy.mock.calls[1]).toHaveLength(1);

    await releaseImpedimentRequest('imp-208', true, undefined);
    expect(patchSpy).toHaveBeenNthCalledWith(4, '/impediments/imp-208/release', { revertAssociatedTransfers: true });

    await revokeOperationRequest('chg-208', undefined);
    expect(patchSpy).toHaveBeenNthCalledWith(5, '/operations/chg-208/revoke');
    expect(patchSpy.mock.calls[4]).toHaveLength(1);
  });

  it('valida consistência estrutural 1:1 entre CAMPUS_BLOCKS_CONFIG (mapConfig.ts) e CAMPUS_BLOCK_ANCHORS (blockAnchors.ts)', () => {
    expect(CAMPUS_BLOCKS_CONFIG).toHaveLength(CAMPUS_BLOCK_ANCHORS.length);
    const anchorById = new Map(CAMPUS_BLOCK_ANCHORS.map((anchor) => [anchor.id, anchor]));
    const filterChipKeys = new Set(FILTER_CHIPS.map((chip) => chip.key));

    for (const block of CAMPUS_BLOCKS_CONFIG) {
      const anchor = anchorById.get(block.id);
      expect(anchor).toBeDefined();
      expect(block.blockCode).toBe(anchor!.blockCode);
      expect(block.blockFilterKey).toBe(anchor!.blockFilterKey);

      const [ox, oy, deg] = anchor!.origin;
      const expectedTransform = deg === 0 ? `translate(${ox}, ${oy})` : `translate(${ox}, ${oy}) rotate(${deg})`;
      expect(block.transform).toBe(expectedTransform);

      if (block.blockCode !== null) {
        expect(findBlockAnchorByCode(block.blockCode)?.id).toBe(block.id);
        expect(filterChipKeys.has(block.blockFilterKey)).toBe(true);
      }
    }

    for (const code of ['1', '2', '3', '4', '5', '6', '7']) {
      expect(findBlockAnchorByCode(code)?.blockFilterKey).toBe(`Bloco ${code}`);
    }
    expect(findBlockAnchorByCode('8')).toBeUndefined();
  });
});
