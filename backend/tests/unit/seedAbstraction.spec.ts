import { describe, expect, it } from 'vitest';
import {
  floorNaturalKey,
  SEED_ACTIVE_OPERATIONAL_SCENARIO,
  SEED_BLOCKS,
  SEED_CLASS_GROUPS,
  SEED_COURSES,
  SEED_ENVIRONMENTS,
  SEED_FLOORS,
  SEED_PROFESSORS,
  SEED_SCHEDULE_PAGES,
  SEED_SUBJECTS,
  SEED_USERS,
  SEED_VALID_FROM,
  SEED_VALID_UNTIL,
  SPATIAL_POSITION_BY_CODE,
} from '../../prisma/seed/index';
import { isValidSvgMapPosition } from '../../src/services/crud/environmentSpatialResolver';

describe('seedAbstraction (Spec 004 - Catálogos Declarativos UNIFIO)', () => {
  it('mantém contagens oficiais exatas e as 9 turmas de Engenharia de Software', () => {
    const totalAllocations = SEED_SCHEDULE_PAGES.reduce((acc, p) => acc + p.allocations.length, 0);
    const totalSlots = SEED_SCHEDULE_PAGES.reduce(
      (acc, p) => acc + p.allocations.reduce((s, a) => s + a.slots.length, 0),
      0
    );

    expect(SEED_USERS).toHaveLength(4);
    expect(SEED_BLOCKS).toHaveLength(9);
    expect(SEED_FLOORS).toHaveLength(12);
    expect(SEED_ENVIRONMENTS).toHaveLength(23);
    expect(SEED_BLOCKS.map((b) => b.code)).toEqual(['1', '2', '3', '4', '5', '6', '7', 'CONVIVENCIA', 'LASP']);
    expect(SEED_COURSES).toHaveLength(1);
    expect(SEED_CLASS_GROUPS).toHaveLength(9);
    expect(SEED_PROFESSORS).toHaveLength(17);
    expect(SEED_SUBJECTS).toHaveLength(22);
    expect(SEED_SCHEDULE_PAGES).toHaveLength(9);
    expect(totalAllocations).toBe(61);
    expect(totalSlots).toBe(90);

    for (const page of SEED_SCHEDULE_PAGES) {
      const pageSlots = page.allocations.reduce((s, a) => s + a.slots.length, 0);
      expect(pageSlots).toBe(10);
    }
    expect(floorNaturalKey('7', 3)).toBe('7:3');
  });

  it('garante unicidade de todas as chaves naturais dos catálogos', () => {
    const assertUnique = (values: readonly (string | number)[]) => {
      expect(new Set(values).size).toBe(values.length);
    };

    assertUnique(SEED_USERS.map((u) => u.email));
    assertUnique(SEED_BLOCKS.map((b) => b.code));
    assertUnique(SEED_FLOORS.map((f) => floorNaturalKey(f.blockCode, f.level)));
    assertUnique(SEED_ENVIRONMENTS.map((e) => e.code));
    assertUnique(SEED_COURSES.map((c) => c.code));
    assertUnique(SEED_CLASS_GROUPS.map((cg) => cg.name));
    assertUnique(SEED_PROFESSORS.map((p) => p.registration));
    assertUnique(SEED_SUBJECTS.map((s) => s.code));
    assertUnique(SEED_SCHEDULE_PAGES.map((p) => p.pageNumber));
    assertUnique(SEED_SCHEDULE_PAGES.map((p) => p.classGroupName));
  });

  it('valida integridade referencial cruzada entre catálogos e cenário operacional', () => {
    const userEmails = new Set(SEED_USERS.map((u) => u.email));
    const blockCodes = new Set(SEED_BLOCKS.map((b) => b.code));
    const floorKeys = new Set(SEED_FLOORS.map((f) => floorNaturalKey(f.blockCode, f.level)));
    const envCodes = new Set(SEED_ENVIRONMENTS.map((e) => e.code));
    const courseCodes = new Set(SEED_COURSES.map((c) => c.code));
    const classGroupNames = new Set(SEED_CLASS_GROUPS.map((cg) => cg.name));
    const profRegistrations = new Set(SEED_PROFESSORS.map((p) => p.registration));
    const subjectCodes = new Set(SEED_SUBJECTS.map((s) => s.code));

    for (const floor of SEED_FLOORS) expect(blockCodes.has(floor.blockCode)).toBe(true);
    for (const env of SEED_ENVIRONMENTS) {
      expect(blockCodes.has(env.blockCode)).toBe(true);
      expect(floorKeys.has(floorNaturalKey(env.blockCode, env.floorLevel))).toBe(true);
    }
    for (const cg of SEED_CLASS_GROUPS) expect(courseCodes.has(cg.courseCode)).toBe(true);
    for (const prof of SEED_PROFESSORS) {
      if (prof.userEmail) expect(userEmails.has(prof.userEmail)).toBe(true);
    }

    for (const page of SEED_SCHEDULE_PAGES) {
      expect(classGroupNames.has(page.classGroupName)).toBe(true);
      expect(envCodes.has(page.defaultEnvironmentCode)).toBe(true);
      for (const alloc of page.allocations) {
        expect(subjectCodes.has(alloc.subjectCode)).toBe(true);
        expect(profRegistrations.has(alloc.professorRegistration)).toBe(true);
        expect(alloc.dayOfWeek).toBeGreaterThanOrEqual(1);
        expect(alloc.dayOfWeek).toBeLessThanOrEqual(5);
      }
    }

    expect(envCodes.has(SEED_ACTIVE_OPERATIONAL_SCENARIO.sourceEnvironmentCode)).toBe(true);
    expect(envCodes.has(SEED_ACTIVE_OPERATIONAL_SCENARIO.destinationEnvironmentCode)).toBe(true);
    expect(envCodes.has(SEED_ACTIVE_OPERATIONAL_SCENARIO.shiftStartEnvironmentCode)).toBe(true);
    expect(classGroupNames.has(SEED_ACTIVE_OPERATIONAL_SCENARIO.affectedClassGroupName)).toBe(true);
    expect(userEmails.has(SEED_ACTIVE_OPERATIONAL_SCENARIO.createdByUserEmail)).toBe(true);
  });

  it('impede conflitos de sala e turma em todos os horários e restringe docente compartilhado à sexta unificada [EA]/D1-', () => {
    const subjectsByCode = new Map(SEED_SUBJECTS.map((s) => [s.code, s.name]));
    const roomSlotKeys = new Set<string>();
    const classSlotKeys = new Set<string>();
    const profSlots = new Map<string, { dayOfWeek: number; subjectCode: string }[]>();

    for (const page of SEED_SCHEDULE_PAGES) {
      for (const alloc of page.allocations) {
        for (const slot of alloc.slots) {
          const roomKey = `${page.defaultEnvironmentCode}|${alloc.dayOfWeek}|${slot}`;
          const classKey = `${page.classGroupName}|${alloc.dayOfWeek}|${slot}`;
          expect(roomSlotKeys.has(roomKey)).toBe(false);
          expect(classSlotKeys.has(classKey)).toBe(false);
          roomSlotKeys.add(roomKey);
          classSlotKeys.add(classKey);

          const profKey = `${alloc.professorRegistration}|${alloc.dayOfWeek}|${slot}`;
          const entries = profSlots.get(profKey) ?? [];
          entries.push({ dayOfWeek: alloc.dayOfWeek, subjectCode: alloc.subjectCode });
          profSlots.set(profKey, entries);
        }
      }
    }

    for (const entries of profSlots.values()) {
      if (entries.length <= 1) continue;
      expect(entries[0].dayOfWeek).toBe(5);
      const uniqueSubjects = new Set(entries.map((e) => e.subjectCode));
      expect(uniqueSubjects.size).toBe(1);
      const subjectName = subjectsByCode.get(entries[0].subjectCode) ?? '';
      expect(subjectName.startsWith('[EA]') || subjectName.startsWith('D1-')).toBe(true);
    }
  });

  it('preserva explicitamente o offset -03:00 (America/Sao_Paulo) na vigência anual', () => {
    expect(SEED_VALID_FROM.endsWith('-03:00')).toBe(true);
    expect(SEED_VALID_UNTIL.endsWith('-03:00')).toBe(true);

    const validFrom = new Date(SEED_VALID_FROM);
    const validUntil = new Date(SEED_VALID_UNTIL);
    expect(Number.isNaN(validFrom.getTime())).toBe(false);
    expect(Number.isNaN(validUntil.getTime())).toBe(false);
    expect(validFrom.toISOString()).toBe('2026-01-01T03:00:00.000Z');
    expect(validUntil.toISOString()).toBe('2027-01-01T02:59:59.999Z');
    expect(validFrom.getTime()).toBeLessThan(validUntil.getTime());
  });

  it('persiste coordenadas SVG reais, waypoints e os 11 pontos físicos sem colisões no mesmo bloco', () => {
    const physicalCodes = ['b1-sec', 'b3-anfiteatro', 'b3-apoio', 'b4-biblio', 'b4-402', 'b5-lab', 'b5-502', 'giovanelli', 'b6-odonto', 'b6-602', 'lasp'];
    const envCodes = new Set(SEED_ENVIRONMENTS.map((e) => e.code));
    for (const code of physicalCodes) expect(envCodes.has(code)).toBe(true);
    expect(Object.keys(SPATIAL_POSITION_BY_CODE)).toHaveLength(23);

    const byBlock = new Map<string, Array<{ code: string; localX: number; localY: number }>>();
    for (const env of SEED_ENVIRONMENTS) {
      const pos = env.mapPosition;
      expect(pos).toEqual(SPATIAL_POSITION_BY_CODE[env.code]);
      expect(isValidSvgMapPosition(pos)).toBe(true);
      expect(pos.routeWaypoints.length).toBeGreaterThanOrEqual(2);
      expect(pos.routeWaypoints[0]).toEqual([1465, 1170]);
      expect(pos.shortLabel.length).toBeGreaterThan(0);
      expect(pos.blockFilterKey.length).toBeGreaterThan(0);
      expect(pos.walkTime.length).toBeGreaterThan(0);
      expect(pos.sector.length).toBeGreaterThan(0);
      const group = byBlock.get(pos.blockFilterKey) ?? [];
      for (const peer of group) {
        expect(Math.hypot(pos.localX - peer.localX, pos.localY - peer.localY)).toBeGreaterThanOrEqual(38);
      }
      group.push({ code: env.code, localX: pos.localX, localY: pos.localY });
      byBlock.set(pos.blockFilterKey, group);
    }
  });
});
