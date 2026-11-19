import type { EnvironmentType } from './occupancy';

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

export interface AcademicTimeSlotConfig {
  value: string;
  label: string;
}

export interface SimulationPresetConfig {
  time: string;
  label: string;
  hasPlayIcon: boolean;
}

export interface ScheduleConfigResponse {
  timezone: string;
  timeSlots: AcademicTimeSlotConfig[];
  simulationPresets: SimulationPresetConfig[];
  shiftTransitions: Record<string, { actionType: string; description: string }>;
  activeDaysOfWeek: number[];
}
