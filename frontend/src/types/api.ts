export type Role = 'STUDENT' | 'PROFESSOR' | 'ADMIN';

export type EnvironmentType = 'CLASSROOM' | 'LABORATORY' | 'AUDITORIUM' | 'OTHER';

export type EnvironmentPhysicalStatus =
  | 'FREE'
  | 'OCCUPIED'
  | 'BLOCKED'
  | 'INACTIVE'
  | 'UNUSABLE';

export type VisualColorName = 'GREEN' | 'BLUE' | 'YELLOW' | 'GRAY' | 'RED';

export type ImpedimentSeverity = 'BLOCKED' | 'UNUSABLE';

export type OperationalChangeType = 'ROOM_TRANSFER' | 'CANCELLATION';

export type AuditOrigin = 'MANUAL_ADMIN' | 'AUTOMATIC_ENGINE';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  professorId: string | null;
}

export interface OccupationContextDTO {
  scheduleId: string;
  lessonId: string;
  subjectCode: string;
  subjectName: string;
  professorId: string;
  professorName: string;
  classGroupId: string;
  classGroupName: string;
  courseName: string;
  semester: number;
  shift: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  originEnvironmentCode: string;
  originEnvironmentName: string;
  currentEnvironmentCode: string;
  currentEnvironmentName: string;
  isTransferred: boolean;
}

export interface ActiveOperationalChangeDTO {
  id: string;
  scheduleId: string;
  type: OperationalChangeType;
  direction: 'INCOMING_TRANSFER' | 'OUTGOING_TRANSFER' | 'CANCELLATION';
  reason: string;
  originEnvironmentCode: string;
  originEnvironmentName: string;
  destinationEnvironmentCode: string | null;
  destinationEnvironmentName: string | null;
  subjectName: string;
  professorName: string;
  classGroupName: string;
  startTime: string;
  endTime: string;
  startsAt: string;
  endsAt: string;
  formattedNotice: string;
}

export interface ActiveImpedimentDTO {
  id: string;
  severity: ImpedimentSeverity;
  reason: string;
  startsAt: string;
  endsAt: string | null;
  createdByName: string;
}

export interface NextScheduledOccupationDTO {
  scheduleId: string;
  subjectName: string;
  professorName: string;
  classGroupName: string;
  startTime: string;
  endTime: string;
  isIncomingTransfer: boolean;
  originEnvironmentCode?: string;
}

export interface EvaluatedEnvironmentDTO {
  id: string;
  code: string;
  name: string;
  type: EnvironmentType;
  capacity: number | null;
  isActive: boolean;
  block: {
    id: string;
    code: string;
    name: string;
  };
  floor: {
    id: string;
    level: number;
    name: string;
  };
  mapPosition: Record<string, number> | null;
  status: EnvironmentPhysicalStatus;
  statusLabel: string;
  visualColor: VisualColorName;
  hexColor: string;
  precedenceLevel: 1 | 2 | 3 | 4 | 5 | 6;
  currentOccupation: OccupationContextDTO | null;
  activeChange: ActiveOperationalChangeDTO | null;
  activeImpediment: ActiveImpedimentDTO | null;
  nextScheduledOccupation: NextScheduledOccupationDTO | null;
}

export interface OccupancyEvaluationResponse {
  evaluatedAt: {
    iso: string;
    timezone: string;
    formattedBR: string;
    dateISO: string;
    timeHHmm: string;
    dayOfWeek: number;
    dayOfWeekLabel: string;
  };
  summary: {
    total: number;
    FREE: number;
    OCCUPIED: number;
    BLOCKED: number;
    INACTIVE: number;
    UNUSABLE: number;
  };
  environments: EvaluatedEnvironmentDTO[];
}

export interface AgendaAlertDTO {
  id: string;
  type: OperationalChangeType;
  title: string;
  description: string;
  classGroupName: string;
  subjectName: string;
  professorName: string;
  originEnvironmentCode: string;
  destinationEnvironmentCode: string | null;
  reason: string;
  startTime: string;
  endTime: string;
}

export interface AgendaItemDTO {
  id: string;
  dayOfWeek: number;
  dayOfWeekLabel: string;
  startTime: string;
  endTime: string;
  timeSlotLabel: string;
  isHappeningNow: boolean;
  operationalStatus: 'NORMAL' | 'TRANSFERRED' | 'CANCELLED';
  plannedEnvironment: {
    id: string;
    code: string;
    name: string;
    blockCode: string;
    floorLevel: number;
  };
  effectiveEnvironment: {
    code: string;
    name: string;
  };
  lesson: {
    id: string;
    subject: {
      id: string;
      code: string;
      name: string;
    };
    professor: {
      id: string;
      name: string;
      email: string | null;
    };
    classGroup: {
      id: string;
      name: string;
      semester: number;
      shift: string;
      courseName: string;
    };
  };
  activeChange: {
    id: string;
    type: OperationalChangeType;
    reason: string;
    originEnvironmentCode: string;
    destinationEnvironmentCode: string | null;
    startsAt: string;
    endsAt: string;
  } | null;
}

export interface AgendaResponse {
  evaluatedAt: {
    iso: string;
    formattedBR: string;
    timeHHmm: string;
    dayOfWeek: number;
  };
  selectedDayOfWeek: number;
  selectedDayLabel: string;
  activeAlerts: AgendaAlertDTO[];
  items: AgendaItemDTO[];
}

export interface AuditLogItem {
  id: string;
  origin: AuditOrigin;
  actionType: string;
  entityName: string;
  entityId: string;
  description: string;
  metadata: Record<string, unknown> | null;
  userId: string | null;
  occurredAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  } | null;
}

export interface BlockItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  floors: {
    id: string;
    level: number;
    name: string;
    blockId: string;
    environments: {
      id: string;
      code: string;
      name: string;
      type: EnvironmentType;
      capacity: number | null;
      isActive: boolean;
    }[];
  }[];
}

export interface AcademicCatalogResponse {
  courses: {
    id: string;
    code: string;
    name: string;
    isActive: boolean;
  }[];
  professors: {
    id: string;
    name: string;
    email: string | null;
    registration: string | null;
    isActive: boolean;
  }[];
  subjects: {
    id: string;
    code: string;
    name: string;
    isActive: boolean;
  }[];
  classGroups: {
    id: string;
    name: string;
    semester: number;
    shift: string;
    year: number;
    courseId: string;
    course: { id: string; name: string; code: string };
  }[];
  lessons: {
    id: string;
    subjectId: string;
    professorId: string;
    classGroupId: string;
    subject: { id: string; code: string; name: string };
    professor: { id: string; name: string };
    classGroup: { id: string; name: string; semester: number; shift: string };
  }[];
}

export interface ActiveOperationsResponse {
  activeImpediments: {
    id: string;
    environmentId: string;
    severity: ImpedimentSeverity;
    reason: string;
    startsAt: string;
    endsAt: string | null;
    environment: {
      id: string;
      code: string;
      name: string;
      floor: { level: number; name: string; block: { code: string; name: string } };
    };
    createdBy: { id: string; name: string; email: string };
  }[];
  activeChanges: {
    id: string;
    scheduleId: string;
    type: OperationalChangeType;
    reason: string;
    startsAt: string;
    endsAt: string;
    destinationEnvironment: { id: string; code: string; name: string } | null;
    schedule: {
      id: string;
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      environment: { id: string; code: string; name: string };
      lesson: {
        subject: { code: string; name: string };
        professor: { name: string };
        classGroup: { name: string };
      };
    };
    createdBy: { id: string; name: string; email: string };
  }[];
}

