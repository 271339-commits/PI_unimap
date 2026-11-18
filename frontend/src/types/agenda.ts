import type { OperationalChangeType } from './occupancy';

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
