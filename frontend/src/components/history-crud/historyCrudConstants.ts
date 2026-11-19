import { AcademicTimeSlotConfig, AuditOrigin, EnvironmentType } from '../../types/api';

export type HistoryCrudSubTab = 'AUDIT' | 'ENVIRONMENTS' | 'ACADEMIC';

export type ScheduleTimeSlot = string;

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

export const AUDIT_ORIGIN_FILTER_OPTIONS: { value: AuditOrigin | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'MANUAL_ADMIN', label: 'Manual (Admin)' },
  { value: 'AUTOMATIC_ENGINE', label: 'Motor Automático' },
];

export const ENVIRONMENT_TYPE_OPTIONS: { value: EnvironmentType; label: string }[] = [
  { value: 'CLASSROOM', label: 'Sala de Aula (`CLASSROOM`)' },
  { value: 'LABORATORY', label: 'Laboratório (`LABORATORY`)' },
  { value: 'AUDITORIUM', label: 'Auditório (`AUDITORIUM`)' },
];

export const ACADEMIC_WEEKDAY_OPTIONS: { value: number; label: string }[] = [
  { value: 1, label: 'Segunda-feira' },
  { value: 2, label: 'Terça-feira' },
  { value: 3, label: 'Quarta-feira' },
  { value: 4, label: 'Quinta-feira' },
  { value: 5, label: 'Sexta-feira' },
];

const SLOT_RANGE_REGEX = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;

export const DEFAULT_SCHEDULE_SLOT_OPTIONS: AcademicTimeSlotConfig[] = [
  { value: '19:15-20:55', label: '1º Horário (19:15 às 20:55)' },
  { value: '21:10-22:50', label: '2º Horário (21:10 às 22:50)' },
];

function normalizeSlotOption(item: unknown): AcademicTimeSlotConfig | null {
  if (!item || typeof item !== 'object') return null;
  const { value, label } = item as Partial<AcademicTimeSlotConfig>;
  if (typeof value !== 'string' || typeof label !== 'string') return null;
  const cleanValue = value.trim();
  const cleanLabel = label.trim();
  if (!SLOT_RANGE_REGEX.test(cleanValue) || !cleanLabel) return null;
  const [start, end] = cleanValue.split('-');
  return start < end ? { value: cleanValue, label: cleanLabel } : null;
}

function dedupeSlotOptions(items: AcademicTimeSlotConfig[]): AcademicTimeSlotConfig[] {
  const seen = new Set<string>();
  const unique: AcademicTimeSlotConfig[] = [];
  for (const opt of items) {
    if (!seen.has(opt.value)) {
      seen.add(opt.value);
      unique.push(opt);
    }
  }
  return unique;
}

export function parseScheduleSlotOptions(
  rawJson: string | undefined = import.meta.env?.VITE_SCHEDULE_SLOTS_JSON
): AcademicTimeSlotConfig[] {
  const trimmed = rawJson?.trim();
  if (!trimmed) return DEFAULT_SCHEDULE_SLOT_OPTIONS.map((opt) => ({ ...opt }));
  try {
    const parsed: unknown = JSON.parse(trimmed);
    const valid = Array.isArray(parsed)
      ? dedupeSlotOptions(parsed.map(normalizeSlotOption).filter((s): s is AcademicTimeSlotConfig => s !== null))
      : [];
    return valid.length > 0 ? valid : DEFAULT_SCHEDULE_SLOT_OPTIONS.map((opt) => ({ ...opt }));
  } catch {
    return DEFAULT_SCHEDULE_SLOT_OPTIONS.map((opt) => ({ ...opt }));
  }
}

export function mergeScheduleSlotOptions(
  apiSlots?: AcademicTimeSlotConfig[]
): AcademicTimeSlotConfig[] {
  const validApi = Array.isArray(apiSlots)
    ? apiSlots.map(normalizeSlotOption).filter((s): s is AcademicTimeSlotConfig => s !== null)
    : [];
  const rawEnv = import.meta.env?.VITE_SCHEDULE_SLOTS_JSON?.trim();
  const envSlots = rawEnv ? parseScheduleSlotOptions(rawEnv) : [];
  if (validApi.length === 0) {
    return envSlots.length > 0 ? envSlots : parseScheduleSlotOptions();
  }
  return dedupeSlotOptions([...validApi, ...envSlots]);
}

export const UNIFIO_SCHEDULE_SLOT_OPTIONS: AcademicTimeSlotConfig[] = parseScheduleSlotOptions();

export function formatAuditTimestampBR(occurredAt: string): string {
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).format(new Date(occurredAt));
}

