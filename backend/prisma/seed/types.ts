import {
  EnvironmentType,
  ImpedimentSeverity,
  OperationalChangeType,
  Role,
} from '@prisma/client';

/** Faixas horárias oficiais do turno noturno UNIFIO. */
export type SeedTimeSlot = '19:15-20:55' | '21:10-22:50';

/** Definição declarativa de usuário semeado. */
export interface SeedUserDefinition {
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
}

/** Definição declarativa de bloco físico do campus. */
export interface SeedBlockDefinition {
  code: string;
  name: string;
  description: string;
  isActive: boolean;
}

/** Definição declarativa de andar referenciando o bloco por código natural. */
export interface SeedFloorDefinition {
  blockCode: string;
  level: number;
  name: string;
}

/** Coordenada SVG completa e metadados espaciais de posicionamento no mapa do campus. */
export interface SeedEnvironmentMapPosition {
  originX: number;
  originY: number;
  rotationDeg: number;
  localX: number;
  localY: number;
  routeWaypoints: Array<[number, number]>;
  shortLabel: string;
  blockFilterKey: string;
  walkTime: string;
  sector: string;
}

/** Definição declarativa de sala ou laboratório referenciando bloco e andar. */
export interface SeedEnvironmentDefinition {
  code: string;
  name: string;
  type: EnvironmentType;
  capacity: number;
  isActive: boolean;
  blockCode: string;
  floorLevel: number;
  mapPosition: SeedEnvironmentMapPosition;
}

/** Definição declarativa de curso acadêmico. */
export interface SeedCourseDefinition {
  code: string;
  name: string;
  isActive: boolean;
}

/** Definição declarativa de turma vinculada ao código do curso. */
export interface SeedClassGroupDefinition {
  name: string;
  semester: number;
  shift: string;
  year: number;
  courseCode: string;
}

/** Definição declarativa de docente com vínculo opcional por e-mail de usuário. */
export interface SeedProfessorDefinition {
  name: string;
  registration: string;
  email?: string;
  userEmail?: string;
}

/** Definição declarativa de disciplina acadêmica. */
export interface SeedSubjectDefinition {
  code: string;
  name: string;
}

/** Entrada declarativa de alocação de aula em um dia e faixas horárias. */
export interface SeedScheduleAllocationEntry {
  dayOfWeek: number;
  subjectCode: string;
  professorRegistration: string;
  slots: readonly SeedTimeSlot[];
}

/** Página declarativa da grade oficial por turma e sala padrão. */
export interface SeedClassGroupSchedulePage {
  pageNumber: number;
  classGroupName: string;
  defaultEnvironmentCode: string;
  allocations: readonly SeedScheduleAllocationEntry[];
}

/** Cenário operacional ativo e logs iniciais de auditoria do seed. */
export interface SeedOperationalTransferScenario {
  sourceEnvironmentCode: string;
  destinationEnvironmentCode: string;
  affectedClassGroupName: string;
  impedimentSeverity: ImpedimentSeverity;
  changeType: OperationalChangeType;
  reason: string;
  createdByUserEmail: string;
  startsOffsetDays: number;
  endsOffsetDays: number;
  shiftStartEnvironmentCode: string;
  shiftStartDescription: string;
  impedimentAuditDescription: string;
  transferAuditDescription: string;
}

/** Resumo quantitativo retornado ao final da execução do seed oficial. */
export interface SeedExecutionSummary {
  usersCount: number;
  blocksCount: number;
  floorsCount: number;
  environmentsCount: number;
  environmentCodes: string[];
  coursesCount: number;
  classGroupsCount: number;
  professorsCount: number;
  subjectsCount: number;
  schedulePagesCount: number;
  allocationsCount: number;
  schedulesCount: number;
  impedimentsCount: number;
  operationalChangesCount: number;
  auditHistoryCount: number;
}
