import { EnvironmentType, OperationalChangeType } from '@prisma/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { academicRepository } from '../../src/repositories/academic.repository';
import { auditRepository } from '../../src/repositories/audit.repository';
import { infrastructureRepository } from '../../src/repositories/infrastructure.repository';
import { scheduleRepository, type ScheduleWithDetails } from '../../src/repositories/schedule.repository';
import { academicCrudService, infrastructureCrudService } from '../../src/services/crud';
import { occupancyEngineService } from '../../src/services/OccupancyEngineService';
import { createOfficialSchedule, deactivateOfficialSchedule, getScheduleAgenda } from '../../src/services/schedules';
import * as socketModule from '../../src/websocket/socket';
import {
  buildOfficialScheduleFixture,
  buildUnifioBaseRoom,
  buildUnifioEnvironment,
  UNIFIO_BLOCKS,
  UNIFIO_CLASS_GROUPS,
  UNIFIO_COURSE_ES,
  UNIFIO_PROFESSORS,
  UNIFIO_SUBJECTS,
} from '../helpers/unifioFixtures';

const ADMIN_ID = 'usr-admin-es';
const MON_1930_ISO = '2026-11-16T19:30:00.000-03:00';
const SUN_1400_ISO = '2026-11-15T14:00:00.000-03:00';
const WIN_START = new Date('2026-11-01T00:00:00.000-03:00');
const WIN_END = new Date('2026-11-30T23:59:59.000-03:00');
const BLOCK_3 = { id: 'blk-3', code: '3', name: 'Bloco 3 - Central 03', description: 'Central 03', isActive: true };
const FLOOR_3_0 = { id: 'flr-3-0', level: 0, name: 'Térreo (Central 03)', blockId: BLOCK_3.id, block: BLOCK_3 };
const env208 = buildUnifioBaseRoom('208');
const env210 = buildUnifioBaseRoom('210');
const env725 = buildUnifioBaseRoom('725');
const env305 = buildUnifioEnvironment({ id: 'env-305', code: '305', name: 'Sala de Aula 305 | Central 03', capacity: 50, floor: FLOOR_3_0 });

function makeAgendaSchedule(params: {
  id: string;
  env: typeof env208;
  startTime: string;
  endTime: string;
  classGroup: typeof UNIFIO_CLASS_GROUPS.cg6A;
  subject: typeof UNIFIO_SUBJECTS.vvs;
  professor: (typeof UNIFIO_PROFESSORS)[keyof typeof UNIFIO_PROFESSORS];
  change?: { id: string; type: OperationalChangeType; destEnv: typeof env210 | null; reason: string };
}): ScheduleWithDetails {
  const base = buildOfficialScheduleFixture({
    id: params.id, environment: params.env, dayOfWeek: 1, startTime: params.startTime, endTime: params.endTime,
    subject: params.subject, professor: params.professor as typeof UNIFIO_PROFESSORS.rafael, classGroup: params.classGroup,
  });
  const changes: ScheduleWithDetails['changes'] = params.change ? [{
    id: params.change.id, scheduleId: params.id, type: params.change.type,
    destinationEnvironmentId: params.change.destEnv?.id ?? null, reason: params.change.reason,
    startsAt: WIN_START, endsAt: WIN_END, createdByUserId: ADMIN_ID, isActive: true, createdAt: WIN_START,
    destinationEnvironment: params.change.destEnv,
    createdBy: { id: ADMIN_ID, name: 'Coordenação Engenharia de Software', email: 'coord.es@unifio.edu.br' },
  }] : [];
  return { ...base, environment: { ...base.environment, floor: params.env.floor }, changes };
}

describe('Submódulos de CrudService e ScheduleService — Isolado com Mocks', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('infrastructureCrudService valida regra D10/D11 (3 dígitos), audita e emite socket CRUD_UPDATE', async () => {
    const createEnvSpy = vi.spyOn(infrastructureRepository, 'createEnvironment').mockResolvedValue(env305 as never);
    vi.spyOn(infrastructureRepository, 'findFloorWithBlockAndSiblingPositions').mockResolvedValue({ ...FLOOR_3_0, environments: [] } as never);
    const updateBlockSpy = vi.spyOn(infrastructureRepository, 'updateBlockActive').mockResolvedValue({ ...UNIFIO_BLOCKS.block2, isActive: false });
    const updateEnvSpy = vi.spyOn(infrastructureRepository, 'updateEnvironmentActive').mockResolvedValue({ ...env208, isActive: true });
    const auditSpy = vi.spyOn(auditRepository, 'create').mockResolvedValue({ id: 'aud-crud' } as never);
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);

    for (const invalidCode of ['20', '2088', '20A']) {
      await expect(infrastructureCrudService.createEnvironment({
        code: invalidCode, name: 'Sala Inválida', type: EnvironmentType.CLASSROOM, floorId: FLOOR_3_0.id,
      }, ADMIN_ID)).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_ENVIRONMENT_CODE' });
    }
    expect(createEnvSpy).not.toHaveBeenCalled();

    await infrastructureCrudService.createEnvironment({
      code: ' 305 ', name: ' Sala de Aula 305 | Central 03 ', type: EnvironmentType.CLASSROOM, capacity: 50, floorId: FLOOR_3_0.id,
    }, ADMIN_ID);
    expect(createEnvSpy).toHaveBeenCalledWith(expect.objectContaining({ code: '305', name: 'Sala de Aula 305 | Central 03' }));
    expect(auditSpy).toHaveBeenCalledWith(expect.objectContaining({ actionType: 'ENVIRONMENT_CREATED', entityId: env305.id }));

    await infrastructureCrudService.toggleBlockActive(UNIFIO_BLOCKS.block2.id, false, ADMIN_ID);
    expect(updateBlockSpy).toHaveBeenCalledWith(UNIFIO_BLOCKS.block2.id, false);
    expect(auditSpy).toHaveBeenCalledWith(expect.objectContaining({ actionType: 'BLOCK_DEACTIVATED' }));

    await infrastructureCrudService.toggleEnvironmentActive(env208.id, true, ADMIN_ID);
    expect(updateEnvSpy).toHaveBeenCalledWith(env208.id, true);
    expect(auditSpy).toHaveBeenCalledWith(expect.objectContaining({ actionType: 'ENVIRONMENT_ACTIVATED' }));
    expect(socketSpy).toHaveBeenCalledTimes(3);
    expect(socketSpy).toHaveBeenLastCalledWith(expect.objectContaining({ trigger: 'CRUD_UPDATE' }));
  });

  it('academicCrudService normaliza códigos/turnos acadêmicos e grava auditoria administrativa', async () => {
    const catalogStub = { courses: [UNIFIO_COURSE_ES], professors: [UNIFIO_PROFESSORS.carlos], subjects: [UNIFIO_SUBJECTS.pi6], classGroups: [UNIFIO_CLASS_GROUPS.cg6A], lessons: [] };
    vi.spyOn(academicRepository, 'findAcademicCatalog').mockResolvedValue(catalogStub as never);
    const profSpy = vi.spyOn(academicRepository, 'createProfessor').mockResolvedValue(UNIFIO_PROFESSORS.carlos);
    const subjSpy = vi.spyOn(academicRepository, 'createSubject').mockResolvedValue(UNIFIO_SUBJECTS.pi6);
    const cgSpy = vi.spyOn(academicRepository, 'createClassGroup').mockResolvedValue(UNIFIO_CLASS_GROUPS.cg6A);
    const lessonSpy = vi.spyOn(academicRepository, 'createLesson').mockResolvedValue({
      id: 'lsn-pi6', subject: UNIFIO_SUBJECTS.pi6, professor: UNIFIO_PROFESSORS.carlos, classGroup: UNIFIO_CLASS_GROUPS.cg6A,
    } as never);
    const auditSpy = vi.spyOn(auditRepository, 'create').mockResolvedValue({ id: 'aud-acad' } as never);

    expect(await academicCrudService.listAcademicCatalog()).toEqual(catalogStub);
    await academicCrudService.createProfessor({ name: ' Carlos Alberto Mendes ', email: '  ', registration: ' DOC-2015 ' }, ADMIN_ID);
    expect(profSpy).toHaveBeenCalledWith({ name: 'Carlos Alberto Mendes', email: null, registration: 'DOC-2015' });

    await academicCrudService.createSubject({ code: ' es-pi6 ', name: ' [PR] Projeto Integrador VI ' }, ADMIN_ID);
    expect(subjSpy).toHaveBeenCalledWith({ code: 'ES-PI6', name: '[PR] Projeto Integrador VI' });

    await academicCrudService.createClassGroup({ name: ' 6º Termo A ', semester: 6, shift: ' noturno ', year: 2026, courseId: UNIFIO_COURSE_ES.id }, ADMIN_ID);
    expect(cgSpy).toHaveBeenCalledWith({ name: '6º Termo A', semester: 6, shift: 'NOTURNO', year: 2026, courseId: UNIFIO_COURSE_ES.id });

    await academicCrudService.createLesson({ subjectId: UNIFIO_SUBJECTS.pi6.id, professorId: UNIFIO_PROFESSORS.carlos.id, classGroupId: UNIFIO_CLASS_GROUPS.cg6A.id }, ADMIN_ID);
    expect(lessonSpy).toHaveBeenCalled();
    expect(auditSpy).toHaveBeenCalledTimes(4);
    expect(auditSpy.mock.calls.map((c) => c[0].actionType)).toEqual(['PROFESSOR_CREATED', 'SUBJECT_CREATED', 'CLASS_GROUP_CREATED', 'LESSON_CREATED']);
  });

  it('scheduleAgendaService projeta TRANSFERRED/CANCELLED com deduplicação de alertas e aplica fallback de Domingo -> Segunda (1)', async () => {
    const sched208Slot1 = makeAgendaSchedule({
      id: 'sch-208-1', env: env208, startTime: '19:15', endTime: '20:55', classGroup: UNIFIO_CLASS_GROUPS.cg6A,
      subject: UNIFIO_SUBJECTS.vvs, professor: UNIFIO_PROFESSORS.rafael,
      change: { id: 'chg-tr-1', type: OperationalChangeType.ROOM_TRANSFER, destEnv: env210, reason: 'Manutenção no projetor' },
    });
    const sched208Slot2 = makeAgendaSchedule({
      id: 'sch-208-2', env: env208, startTime: '21:10', endTime: '22:50', classGroup: UNIFIO_CLASS_GROUPS.cg6A,
      subject: UNIFIO_SUBJECTS.vvs, professor: UNIFIO_PROFESSORS.rafael,
      change: { id: 'chg-tr-2', type: OperationalChangeType.ROOM_TRANSFER, destEnv: env210, reason: 'Manutenção no projetor' },
    });
    const sched725Cancel = makeAgendaSchedule({
      id: 'sch-725-1', env: env725, startTime: '19:15', endTime: '20:55', classGroup: UNIFIO_CLASS_GROUPS.cg6B,
      subject: UNIFIO_SUBJECTS.ccs, professor: UNIFIO_PROFESSORS.matheus,
      change: { id: 'chg-can-1', type: OperationalChangeType.CANCELLATION, destEnv: null, reason: 'Simpósio acadêmico' },
    });
    const findAgendaSpy = vi.spyOn(scheduleRepository, 'findSchedulesForAgenda').mockResolvedValueOnce([sched208Slot1, sched208Slot2, sched725Cancel]);

    const agendaMon = await getScheduleAgenda({ at: MON_1930_ISO });
    expect(findAgendaSpy).toHaveBeenCalledWith(expect.objectContaining({ dayOfWeek: 1, activeOnly: true }));
    expect(agendaMon.items).toHaveLength(3);
    expect(agendaMon.items[0]).toMatchObject({ operationalStatus: 'TRANSFERRED', isHappeningNow: true, effectiveEnvironment: { code: '210' } });
    expect(agendaMon.items[1]).toMatchObject({ operationalStatus: 'TRANSFERRED', isHappeningNow: false, effectiveEnvironment: { code: '210' } });
    expect(agendaMon.items[2]).toMatchObject({ operationalStatus: 'CANCELLED', isHappeningNow: true, effectiveEnvironment: { code: '725' } });
    expect(agendaMon.activeAlerts).toHaveLength(2);
    expect(agendaMon.activeAlerts.map((a) => a.type)).toEqual([OperationalChangeType.ROOM_TRANSFER, OperationalChangeType.CANCELLATION]);

    findAgendaSpy.mockResolvedValueOnce([]);
    const agendaSun = await getScheduleAgenda({ at: SUN_1400_ISO });
    expect(findAgendaSpy).toHaveBeenLastCalledWith(expect.objectContaining({ dayOfWeek: 1 }));
    expect(agendaSun.evaluatedAt.dayOfWeek).toBe(0);
    expect(agendaSun.selectedDayOfWeek).toBe(1);
    expect(agendaSun.selectedDayLabel).toBe('Segunda-feira');
  });

  it('scheduleManagementService valida horários/vigência, usa OFFICIAL_SCHEDULE e trata SCHEDULE_NOT_FOUND', async () => {
    const engineSpy = vi.spyOn(occupancyEngineService, 'validateEnvironmentAvailabilityForAllocation').mockResolvedValue({ available: true, environment: env725 });
    const createSchedSpy = vi.spyOn(scheduleRepository, 'create').mockResolvedValue({
      id: 'sch-new-725', dayOfWeek: 4, startTime: '19:15', endTime: '20:55', environment: env725,
      lesson: { classGroup: UNIFIO_CLASS_GROUPS.cg6B, subject: UNIFIO_SUBJECTS.pi6, professor: UNIFIO_PROFESSORS.carlos },
    } as never);
    const auditSpy = vi.spyOn(auditRepository, 'create').mockResolvedValue({ id: 'aud-sch' } as never);
    const socketSpy = vi.spyOn(socketModule, 'emitOccupancyUpdated').mockImplementation(() => undefined);

    await expect(createOfficialSchedule({
      lessonId: 'lsn-1', environmentId: env725.id, dayOfWeek: 4, startTime: '21:10', endTime: '20:55',
    }, ADMIN_ID)).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_SCHEDULE_TIME' });

    await expect(createOfficialSchedule({
      lessonId: 'lsn-1', environmentId: env725.id, dayOfWeek: 4, startTime: '19:15', endTime: '20:55',
      validFrom: '2026-12-31T00:00:00.000-03:00', validUntil: '2026-01-01T00:00:00.000-03:00',
    }, ADMIN_ID)).rejects.toMatchObject({ statusCode: 400, code: 'INVALID_SCHEDULE_VALIDITY' });

    await createOfficialSchedule({ lessonId: 'lsn-1', environmentId: env725.id, dayOfWeek: 4, startTime: '19:15', endTime: '20:55' }, ADMIN_ID);
    expect(engineSpy).toHaveBeenCalledWith(expect.objectContaining({ environmentId: env725.id, allocationMode: 'OFFICIAL_SCHEDULE' }));
    expect(createSchedSpy).toHaveBeenCalled();
    expect(auditSpy).toHaveBeenCalledWith(expect.objectContaining({ actionType: 'OFFICIAL_SCHEDULE_CREATED', entityId: 'sch-new-725' }));
    expect(socketSpy).toHaveBeenCalledWith(expect.objectContaining({ trigger: 'CRUD_UPDATE' }));

    const findSpy = vi.spyOn(scheduleRepository, 'findByIdWithDetails').mockResolvedValueOnce(null).mockResolvedValueOnce(makeAgendaSchedule({
      id: 'sch-725-deact', env: env725, startTime: '19:15', endTime: '20:55',
      classGroup: UNIFIO_CLASS_GROUPS.cg6B, subject: UNIFIO_SUBJECTS.pi6, professor: UNIFIO_PROFESSORS.carlos,
    }));
    const deactSpy = vi.spyOn(scheduleRepository, 'deactivate').mockResolvedValue({ id: 'sch-725-deact', isActive: false } as never);

    await expect(deactivateOfficialSchedule('sch-missing', ADMIN_ID)).rejects.toMatchObject({ statusCode: 404, code: 'SCHEDULE_NOT_FOUND' });
    expect(findSpy).toHaveBeenCalledTimes(1);
    await deactivateOfficialSchedule('sch-725-deact', ADMIN_ID);
    expect(deactSpy).toHaveBeenCalledWith('sch-725-deact');
    expect(auditSpy).toHaveBeenLastCalledWith(expect.objectContaining({ actionType: 'OFFICIAL_SCHEDULE_DEACTIVATED', entityId: 'sch-725-deact' }));
  });
});
