import {
  EnvironmentType,
  ImpedimentSeverity,
  OperationalChangeType,
  Prisma,
} from '@prisma/client';
import { EnvironmentWithOccupancyRelations } from '../../src/repositories/environment.repository';

export const UNIFIO_VALID_FROM = new Date('2026-01-01T00:00:00.000-03:00');
export const UNIFIO_VALID_UNTIL = new Date('2026-12-31T23:59:59.999-03:00');

export const UNIFIO_COURSE_ES = { id: 'course-es-unifio', code: 'ES', name: 'Engenharia de Software', isActive: true };

export const UNIFIO_BLOCKS = {
  block1: { id: 'blk-1', code: '1', name: 'Bloco 1 - Central 01', description: 'Central 01', isActive: true },
  block2: { id: 'blk-2', code: '2', name: 'Bloco 2 - Central 02', description: 'Central 02', isActive: true },
  block7: { id: 'blk-7', code: '7', name: 'Bloco 7 - Central 07', description: 'Central 07', isActive: true },
};

export const UNIFIO_FLOORS = {
  floor1_0: { id: 'flr-1-0', level: 0, name: 'Térreo (Central 01)', blockId: UNIFIO_BLOCKS.block1.id, block: UNIFIO_BLOCKS.block1 },
  floor2_0: { id: 'flr-2-0', level: 0, name: 'Térreo (Central 02)', blockId: UNIFIO_BLOCKS.block2.id, block: UNIFIO_BLOCKS.block2 },
  floor7_2: { id: 'flr-7-2', level: 2, name: '2º Andar (Central 07)', blockId: UNIFIO_BLOCKS.block7.id, block: UNIFIO_BLOCKS.block7 },
};

export const UNIFIO_PROFESSORS = {
  rafael: { id: 'prof-rafael', name: 'Rafael Abrantes Silveira', email: null, registration: 'DOC-2009', isActive: true, userId: null },
  matheus: { id: 'prof-matheus', name: 'Matheus Farias Coutinho', email: null, registration: 'DOC-2014', isActive: true, userId: null },
  carlos: { id: 'prof-carlos', name: 'Carlos Alberto Mendes', email: 'carlos.mendes@unifio.edu.br', registration: 'DOC-2015', isActive: true, userId: 'usr-carlos' },
  fernanda: { id: 'prof-fernanda', name: 'Fernanda Lacerda Campos', email: null, registration: 'DOC-2008', isActive: true, userId: null },
};

export const UNIFIO_SUBJECTS = {
  vvs: { id: 'subj-vvs', code: 'ES-VVS', name: 'Verificação e Validação de Software', isActive: true },
  ccs: { id: 'subj-ccs', code: 'ES-CCS', name: '[PR] Computação Cognitiva e Semântica', isActive: true },
  pi6: { id: 'subj-pi6', code: 'ES-PI6', name: '[PR] Projeto Integrador VI', isActive: true },
  tg: { id: 'subj-tg', code: 'ES-TG', name: 'Trabalho de Graduação', isActive: true },
};

export const UNIFIO_CLASS_GROUPS = {
  cg6A: { id: 'cg-6a', name: '6º Termo A', semester: 6, shift: 'NOTURNO', year: 2026, isActive: true, courseId: UNIFIO_COURSE_ES.id, course: UNIFIO_COURSE_ES },
  cg6B: { id: 'cg-6b', name: '6º Termo B', semester: 6, shift: 'NOTURNO', year: 2026, isActive: true, courseId: UNIFIO_COURSE_ES.id, course: UNIFIO_COURSE_ES },
  cg8A: { id: 'cg-8a', name: '8º Termo', semester: 8, shift: 'NOTURNO', year: 2026, isActive: true, courseId: UNIFIO_COURSE_ES.id, course: UNIFIO_COURSE_ES },
};

type FloorWithBlock = EnvironmentWithOccupancyRelations['floor'];
type OfficialScheduleItem = EnvironmentWithOccupancyRelations['officialSchedules'][number];
type ImpedimentItem = EnvironmentWithOccupancyRelations['impediments'][number];
type TransferredChangeItem = EnvironmentWithOccupancyRelations['transferredChanges'][number];

export interface BaseEnvInput {
  id: string;
  code: string;
  name: string;
  type?: EnvironmentType;
  capacity?: number | null;
  isActive?: boolean;
  floor?: FloorWithBlock;
  mapPosition?: Prisma.JsonValue;
  impediments?: ImpedimentItem[];
  officialSchedules?: OfficialScheduleItem[];
  transferredChanges?: TransferredChangeItem[];
}

export function buildUnifioEnvironment(input: BaseEnvInput): EnvironmentWithOccupancyRelations {
  const floor = input.floor ?? UNIFIO_FLOORS.floor2_0;
  return {
    id: input.id,
    code: input.code,
    name: input.name,
    type: input.type ?? EnvironmentType.CLASSROOM,
    capacity: input.capacity ?? 45,
    isActive: input.isActive ?? true,
    floorId: floor.id,
    mapPosition: input.mapPosition ?? { block: Number(floor.block.code), slot: 1 },
    floor,
    impediments: input.impediments ?? [],
    officialSchedules: input.officialSchedules ?? [],
    transferredChanges: input.transferredChanges ?? [],
  };
}

export function buildUnifioBaseRoom(
  room: '102' | '208' | '210' | '725',
  overrides?: Partial<BaseEnvInput>
): EnvironmentWithOccupancyRelations {
  const presets: Record<'102' | '208' | '210' | '725', BaseEnvInput> = {
    '102': { id: 'env-102', code: '102', name: 'Sala de Aula 102 | Central 01', floor: UNIFIO_FLOORS.floor1_0 },
    '208': { id: 'env-208', code: '208', name: 'Sala de Aula 208 | Central 02', floor: UNIFIO_FLOORS.floor2_0 },
    '210': { id: 'env-210', code: '210', name: 'Sala de Aula 210 | Central 02', floor: UNIFIO_FLOORS.floor2_0 },
    '725': { id: 'env-725', code: '725', name: 'Sala de Aula 725 | Central 07', capacity: 50, floor: UNIFIO_FLOORS.floor7_2 },
  };
  return buildUnifioEnvironment({ ...presets[room], ...overrides });
}

export function buildImpedimentFixture(params: {
  id: string;
  environmentId: string;
  severity: ImpedimentSeverity;
  reason: string;
  startsAt: Date;
  endsAt?: Date | null;
  releasedAt?: Date | null;
}): ImpedimentItem {
  return {
    id: params.id,
    environmentId: params.environmentId,
    severity: params.severity,
    reason: params.reason,
    startsAt: params.startsAt,
    endsAt: params.endsAt === undefined ? null : params.endsAt,
    releasedAt: params.releasedAt ?? null,
    createdByUserId: 'usr-admin-es',
    releasedByUserId: null,
    createdAt: params.startsAt,
    createdBy: { id: 'usr-admin-es', name: 'Coordenação Engenharia de Software', email: 'coord.es@unifio.edu.br' },
  };
}

export function buildOfficialScheduleFixture(params: {
  id: string;
  environment: EnvironmentWithOccupancyRelations;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  subject?: typeof UNIFIO_SUBJECTS.vvs;
  professor?: typeof UNIFIO_PROFESSORS.rafael;
  classGroup?: typeof UNIFIO_CLASS_GROUPS.cg6A;
  isActive?: boolean;
  changes?: OfficialScheduleItem['changes'];
}): OfficialScheduleItem {
  const subject = params.subject ?? UNIFIO_SUBJECTS.vvs;
  const professor = params.professor ?? UNIFIO_PROFESSORS.rafael;
  const classGroup = params.classGroup ?? UNIFIO_CLASS_GROUPS.cg6A;
  const { floor: _f, impediments: _i, officialSchedules: _o, transferredChanges: _t, ...rawEnv } = params.environment;
  return {
    id: params.id,
    lessonId: `lsn-${params.id}`,
    environmentId: params.environment.id,
    dayOfWeek: params.dayOfWeek,
    startTime: params.startTime,
    endTime: params.endTime,
    validFrom: UNIFIO_VALID_FROM,
    validUntil: UNIFIO_VALID_UNTIL,
    isActive: params.isActive ?? true,
    environment: rawEnv,
    lesson: { id: `lsn-${params.id}`, subjectId: subject.id, professorId: professor.id, classGroupId: classGroup.id, isActive: true, subject, professor, classGroup },
    changes: params.changes ?? [],
  };
}

export function buildTransferFixture(params: {
  id: string;
  schedule: OfficialScheduleItem;
  destination: EnvironmentWithOccupancyRelations;
  reason: string;
  startsAt: Date;
  endsAt: Date;
  type?: OperationalChangeType;
  isActive?: boolean;
}): TransferredChangeItem {
  const { floor: _f, impediments: _i, officialSchedules: _o, transferredChanges: _t, ...destEnv } = params.destination;
  const { changes: _c, ...baseSched } = params.schedule;
  return {
    id: params.id,
    scheduleId: params.schedule.id,
    type: params.type ?? OperationalChangeType.ROOM_TRANSFER,
    destinationEnvironmentId: params.destination.id,
    reason: params.reason,
    startsAt: params.startsAt,
    endsAt: params.endsAt,
    createdByUserId: 'usr-admin-es',
    isActive: params.isActive ?? true,
    createdAt: params.startsAt,
    destinationEnvironment: destEnv,
    schedule: baseSched,
  };
}
