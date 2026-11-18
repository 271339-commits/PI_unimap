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
  /** @deprecated Será removido em T11; derivar aviso localmente a partir dos campos estruturados da alteração. */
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
  /** @deprecated Será removido em T11; derivar rótulo visual a partir de status. */
  statusLabel: string;
  /** @deprecated Será removido em T11; derivar cor visual a partir de status. */
  visualColor: VisualColorName;
  /** @deprecated Será removido em T11; derivar cor hexadecimal a partir de status. */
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
