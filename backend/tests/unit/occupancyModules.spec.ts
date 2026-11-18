import { ImpedimentSeverity, OperationalChangeType } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  evaluateEnvironmentAllocationAvailability,
  evaluateEnvironmentPrecedence,
  filterEvaluatedEnvironments,
  formatIncomingTransferNotice,
  formatOutgoingChangeNotice,
  isImpedimentActiveAt,
  matchesOccupancySearch,
  resolveStatusPresentation,
  summarizeEvaluatedEnvironments,
} from '../../src/services/occupancy';
import { extractSaoPauloParts } from '../../src/utils/timezone';
import {
  buildImpedimentFixture,
  buildOfficialScheduleFixture,
  buildUnifioBaseRoom,
  UNIFIO_BLOCKS,
  UNIFIO_CLASS_GROUPS,
  UNIFIO_FLOORS,
  UNIFIO_PROFESSORS,
  UNIFIO_SUBJECTS,
  UNIFIO_VALID_FROM,
  UNIFIO_VALID_UNTIL,
} from '../helpers/unifioFixtures';

const MONDAY_SLOT_1 = extractSaoPauloParts('2026-11-09T19:30:00.000-03:00');
const WIN_START = new Date('2026-11-02T00:00:00.000-03:00');
const WIN_END = new Date('2026-11-23T23:59:59.000-03:00');

describe('Submódulos do Motor de Ocupação (occupancy/*)', () => {
  it('resolveStatusPresentation e formatadores de aviso mantêm contrato visual e textual (CA-01)', () => {
    expect(resolveStatusPresentation('INACTIVE')).toEqual({ statusLabel: 'Inativo', visualColor: 'GRAY', hexColor: '#6b7280' });
    expect(resolveStatusPresentation('UNUSABLE')).toEqual({ statusLabel: 'Inutilizável', visualColor: 'RED', hexColor: '#ef4444' });
    expect(resolveStatusPresentation('BLOCKED')).toEqual({ statusLabel: 'Impedido', visualColor: 'YELLOW', hexColor: '#eab308' });
    expect(resolveStatusPresentation('OCCUPIED')).toEqual({ statusLabel: 'Ocupado', visualColor: 'BLUE', hexColor: '#3b82f6' });
    expect(resolveStatusPresentation('FREE')).toEqual({ statusLabel: 'Livre', visualColor: 'GREEN', hexColor: '#22c55e' });

    expect(formatIncomingTransferNotice('208', '210', 'Manutenção no projetor')).toBe(
      'Aula transferida da sala 208 para a sala 210. Motivo: Manutenção no projetor'
    );
    expect(formatOutgoingChangeNotice(OperationalChangeType.ROOM_TRANSFER, '208', '210', 'Manutenção no projetor')).toBe(
      'Aula transferida da sala 208 para a sala 210. Motivo: Manutenção no projetor'
    );
    expect(formatOutgoingChangeNotice(OperationalChangeType.CANCELLATION, '102', null, 'Participação em simpósio')).toBe(
      'Aula cancelada na sala 102. Motivo: Participação em simpósio'
    );
  });

  it('matchesOccupancySearch, filterEvaluatedEnvironments e summarizeEvaluatedEnvironments operam em memória (CA-03)', () => {
    const base725 = buildUnifioBaseRoom('725');
    const sched725 = buildOfficialScheduleFixture({
      id: 'sch-mod-725',
      environment: base725,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      subject: UNIFIO_SUBJECTS.ccs,
      professor: UNIFIO_PROFESSORS.matheus,
      classGroup: UNIFIO_CLASS_GROUPS.cg6B,
    });
    const base102 = buildUnifioBaseRoom('102');
    const cancelled102 = buildOfficialScheduleFixture({
      id: 'sch-mod-102-c',
      environment: base102,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      subject: UNIFIO_SUBJECTS.pi6,
      professor: UNIFIO_PROFESSORS.carlos,
      classGroup: UNIFIO_CLASS_GROUPS.cg6A,
      changes: [{
        id: 'chg-mod-102',
        scheduleId: 'sch-mod-102-c',
        type: OperationalChangeType.CANCELLATION,
        destinationEnvironmentId: null,
        reason: 'Simpósio acadêmico',
        startsAt: WIN_START,
        endsAt: WIN_END,
        createdByUserId: 'usr-admin-es',
        isActive: true,
        createdAt: WIN_START,
        destinationEnvironment: null,
      }],
    });
    const next102 = buildOfficialScheduleFixture({
      id: 'sch-mod-102-n',
      environment: base102,
      dayOfWeek: 1,
      startTime: '21:10',
      endTime: '22:50',
      subject: UNIFIO_SUBJECTS.vvs,
      professor: UNIFIO_PROFESSORS.rafael,
      classGroup: UNIFIO_CLASS_GROUPS.cg8A,
    });

    const evaluated = [
      evaluateEnvironmentPrecedence(buildUnifioBaseRoom('725', { officialSchedules: [sched725] }), MONDAY_SLOT_1),
      evaluateEnvironmentPrecedence(buildUnifioBaseRoom('102', { officialSchedules: [cancelled102, next102] }), MONDAY_SLOT_1),
      evaluateEnvironmentPrecedence(buildUnifioBaseRoom('208', {
        impediments: [buildImpedimentFixture({ id: 'imp-mod-208', environmentId: 'env-208', severity: ImpedimentSeverity.BLOCKED, reason: 'Manutenção no projetor', startsAt: WIN_START, endsAt: WIN_END })],
      }), MONDAY_SLOT_1),
      evaluateEnvironmentPrecedence(buildUnifioBaseRoom('210', { isActive: false }), MONDAY_SLOT_1),
    ];

    expect(matchesOccupancySearch(evaluated[0], 'ES-CCS')).toBe(true);
    expect(matchesOccupancySearch(evaluated[0], 'Matheus')).toBe(true);
    expect(matchesOccupancySearch(evaluated[1], 'Carlos Alberto Mendes')).toBe(true);
    expect(matchesOccupancySearch(evaluated[1], 'Rafael')).toBe(true);
    expect(matchesOccupancySearch(evaluated[2], 'Central 02')).toBe(true);
    expect(matchesOccupancySearch(evaluated[3], '725')).toBe(false);

    expect(filterEvaluatedEnvironments(evaluated, { search: '6º Termo B' }).map((e) => e.code)).toEqual(['725']);
    expect(filterEvaluatedEnvironments(evaluated, { status: 'FREE' }).map((e) => e.code)).toEqual(['102']);
    expect(filterEvaluatedEnvironments(evaluated, { search: 'Central 02', status: 'INACTIVE' }).map((e) => e.code)).toEqual(['210']);

    expect(summarizeEvaluatedEnvironments(evaluated)).toEqual({
      total: 4,
      FREE: 1,
      OCCUPIED: 1,
      BLOCKED: 1,
      INACTIVE: 1,
      UNUSABLE: 0,
    });
  });

  it('evaluateEnvironmentAllocationAvailability valida disponibilidade pura sem acesso a banco (CA-04)', () => {
    const slotParams = { dayOfWeek: 1, startTime: '19:15', endTime: '20:55', startsAt: WIN_START, endsAt: WIN_END };

    expect(evaluateEnvironmentAllocationAvailability(null, slotParams).available).toBe(false);

    const inactive210 = buildUnifioBaseRoom('210', { isActive: false });
    expect(evaluateEnvironmentAllocationAvailability(inactive210, slotParams)).toMatchObject({ available: false });
    expect(evaluateEnvironmentAllocationAvailability(inactive210, slotParams).reason).toContain('RN06');

    const blocked208 = buildUnifioBaseRoom('208', {
      impediments: [buildImpedimentFixture({ id: 'imp-pure-208', environmentId: 'env-208', severity: ImpedimentSeverity.BLOCKED, reason: 'Troca de lâmpada', startsAt: WIN_START, endsAt: WIN_END })],
    });
    expect(evaluateEnvironmentAllocationAvailability(blocked208, slotParams).reason).toContain('RN05');

    const base725 = buildUnifioBaseRoom('725');
    const sched725 = buildOfficialScheduleFixture({
      id: 'sch-pure-725',
      environment: base725,
      dayOfWeek: 1,
      startTime: '19:15',
      endTime: '20:55',
      subject: UNIFIO_SUBJECTS.ccs,
      professor: UNIFIO_PROFESSORS.matheus,
      classGroup: UNIFIO_CLASS_GROUPS.cg6B,
    });
    const occupied725 = buildUnifioBaseRoom('725', { officialSchedules: [sched725] });
    expect(evaluateEnvironmentAllocationAvailability(occupied725, slotParams).reason).toContain('RN10');

    const free102 = buildUnifioBaseRoom('102');
    expect(evaluateEnvironmentAllocationAvailability(free102, slotParams)).toEqual({ available: true, environment: free102 });
  });

  it('evaluateEnvironmentAllocationAvailability diferencia OFFICIAL_SCHEDULE e bloqueia Block.isActive = false (CA-02, CA-03)', () => {
    const semParams = { dayOfWeek: 4, startTime: '19:15', endTime: '20:55', startsAt: UNIFIO_VALID_FROM, endsAt: UNIFIO_VALID_UNTIL, allocationMode: 'OFFICIAL_SCHEDULE' as const };
    const inactiveBlock208 = buildUnifioBaseRoom('208', {
      floor: { ...UNIFIO_FLOORS.floor2_0, block: { ...UNIFIO_BLOCKS.block2, isActive: false } },
    });
    expect(evaluateEnvironmentAllocationAvailability(inactiveBlock208, semParams)).toMatchObject({ available: false, reason: expect.stringContaining('RN06') });

    const twoDayImp = buildImpedimentFixture({ id: 'imp-2d', environmentId: 'env-725', severity: ImpedimentSeverity.BLOCKED, reason: 'Manutenção 2 dias', startsAt: new Date('2026-11-16T08:00:00.000-03:00'), endsAt: new Date('2026-11-18T22:50:00.000-03:00') });
    const roomWithTwoDay = buildUnifioBaseRoom('725', { impediments: [twoDayImp] });
    expect(evaluateEnvironmentAllocationAvailability(roomWithTwoDay, semParams).available).toBe(true);
    expect(evaluateEnvironmentAllocationAvailability(roomWithTwoDay, { ...semParams, allocationMode: 'OPERATIONAL_TRANSFER' })).toMatchObject({ available: false, reason: expect.stringContaining('RN05') });

    const fullSpanImp = buildImpedimentFixture({ id: 'imp-full', environmentId: 'env-725', severity: ImpedimentSeverity.BLOCKED, reason: 'Obra anual', startsAt: UNIFIO_VALID_FROM, endsAt: UNIFIO_VALID_UNTIL });
    expect(evaluateEnvironmentAllocationAvailability(buildUnifioBaseRoom('725', { impediments: [fullSpanImp] }), semParams)).toMatchObject({ available: false, reason: expect.stringContaining('RN05') });

    const indefiniteImp = buildImpedimentFixture({ id: 'imp-inf', environmentId: 'env-725', severity: ImpedimentSeverity.UNUSABLE, reason: 'Interdição estrutural', startsAt: new Date('2026-11-16T08:00:00.000-03:00'), endsAt: null });
    expect(evaluateEnvironmentAllocationAvailability(buildUnifioBaseRoom('725', { impediments: [indefiniteImp] }), semParams)).toMatchObject({ available: false, reason: expect.stringContaining('RN07') });
  });

  it('isImpedimentActiveAt respeita janela [startsAt, endsAt], endsAt === null e releasedAt > ts (CA-05)', () => {
    const t0 = new Date('2026-11-16T08:00:00.000-03:00');
    const tRel = new Date('2026-11-16T19:30:00.000-03:00');
    const tEnd = new Date('2026-11-18T22:50:00.000-03:00');

    const openImp = { startsAt: t0, endsAt: null, releasedAt: null };
    expect(isImpedimentActiveAt(openImp, new Date(t0.getTime() - 1))).toBe(false);
    expect(isImpedimentActiveAt(openImp, t0)).toBe(true);
    expect(isImpedimentActiveAt(openImp, new Date(tEnd.getTime() + 1))).toBe(true);

    const boundedImp = { startsAt: t0, endsAt: tEnd, releasedAt: null };
    expect(isImpedimentActiveAt(boundedImp, t0)).toBe(true);
    expect(isImpedimentActiveAt(boundedImp, tEnd)).toBe(true);
    expect(isImpedimentActiveAt(boundedImp, new Date(tEnd.getTime() + 1))).toBe(false);

    const releasedImp = { startsAt: t0, endsAt: tEnd, releasedAt: tRel };
    expect(isImpedimentActiveAt(releasedImp, new Date(tRel.getTime() - 1))).toBe(true);
    expect(isImpedimentActiveAt(releasedImp, tRel)).toBe(false);
    expect(isImpedimentActiveAt(releasedImp, tEnd)).toBe(false);
  });
});
