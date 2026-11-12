import { AuditOrigin, EnvironmentType } from '../../types/api';

export type HistoryCrudSubTab = 'AUDIT' | 'ENVIRONMENTS' | 'ACADEMIC';

export type ScheduleTimeSlot = '19:15-20:55' | '21:10-22:50';

export interface FlattenedFloorItem {
  id: string;
  level: number;
  name: string;
  blockId: string;
  blockCode: string;
  blockName: string;
}

export interface FlattenedEnvironmentItem {
  id: string;
  code: string;
  name: string;
  type: EnvironmentType;
  capacity: number | null;
  isActive: boolean;
  blockCode: string;
  blockName: string;
  floorLevel: number;
  floorName: string;
}

export const AUDIT_ORIGIN_FILTER_OPTIONS: {
  value: AuditOrigin | '';
  label: string;
}[] = [
  { value: '', label: 'Todos' },
  { value: 'MANUAL_ADMIN', label: 'Manual (Admin)' },
  { value: 'AUTOMATIC_ENGINE', label: 'Motor Automático' },
];

export const ENVIRONMENT_TYPE_OPTIONS: {
  value: EnvironmentType;
  label: string;
}[] = [
  { value: 'CLASSROOM', label: 'Sala de Aula (`CLASSROOM`)' },
  { value: 'LABORATORY', label: 'Laboratório (`LABORATORY`)' },
  { value: 'AUDITORIUM', label: 'Auditório (`AUDITORIUM`)' },
];

export const ACADEMIC_WEEKDAY_OPTIONS: {
  value: number;
  label: string;
}[] = [
  { value: 1, label: 'Segunda-feira' },
  { value: 2, label: 'Terça-feira' },
  { value: 3, label: 'Quarta-feira' },
  { value: 4, label: 'Quinta-feira' },
  { value: 5, label: 'Sexta-feira' },
];

export const UNIFIO_SCHEDULE_SLOT_OPTIONS: {
  value: ScheduleTimeSlot;
  label: string;
}[] = [
  { value: '19:15-20:55', label: '1º Horário (19:15 às 20:55)' },
  { value: '21:10-22:50', label: '2º Horário (21:10 às 22:50)' },
];

export function formatAuditTimestampBR(occurredAt: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(occurredAt));
}

