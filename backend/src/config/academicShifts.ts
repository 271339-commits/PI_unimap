import { z } from 'zod';

export interface ShiftTransitionDefinition {
  actionType: string;
  description: string;
}

export interface AcademicTimeSlotDefinition {
  value: string;
  label: string;
}

export interface SimulationPresetDefinition {
  time: string;
  label: string;
  hasPlayIcon: boolean;
}

const HH_MM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const TIME_SLOT_RANGE_REGEX = /^([01]\d|2[0-3]):[0-5]\d-([01]\d|2[0-3]):[0-5]\d$/;

export const DEFAULT_SHIFT_TRANSITIONS: Record<string, ShiftTransitionDefinition> = {
  '19:15': {
    actionType: 'SHIFT_START_1',
    description: '19:15 [Em Aula] Transição Automática: início da grade oficial do 1º horário noturno (19:15 às 20:55)',
  },
  '20:55': {
    actionType: 'SHIFT_INTERVAL',
    description: '20:55 [Intervalo] Transição Automática: término do 1º horário noturno e início do intervalo acadêmico',
  },
  '21:10': {
    actionType: 'SHIFT_START_2',
    description: '21:10 [Em Aula] Transição Automática: início da grade oficial do 2º horário noturno (21:10 às 22:50)',
  },
  '22:50': {
    actionType: 'SHIFT_END',
    description: '22:50 [Livre] Transição Automática: término do turno letivo noturno e liberação automática dos ambientes',
  },
};

export const DEFAULT_SHIFT_ACTIVE_DAYS: number[] = [1, 2, 3, 4, 5, 6];

export const DEFAULT_ACADEMIC_TIME_SLOTS: AcademicTimeSlotDefinition[] = [
  { value: '19:15-20:55', label: '1º Horário (19:15 às 20:55)' },
  { value: '21:10-22:50', label: '2º Horário (21:10 às 22:50)' },
];

export const DEFAULT_SIMULATION_PRESETS: SimulationPresetDefinition[] = [
  { time: '19:30', label: '1º Horário (19:30)', hasPlayIcon: true },
  { time: '21:00', label: 'Intervalo (21:00)', hasPlayIcon: false },
  { time: '21:30', label: '2º Horário (21:30)', hasPlayIcon: true },
  { time: '23:00', label: 'Pós-Aula (23:00)', hasPlayIcon: false },
];

const shiftTransitionsSchema = z
  .record(
    z.string().regex(HH_MM_REGEX, 'Horário de transição deve seguir HH:mm'),
    z.object({
      actionType: z.string().trim().min(1, 'actionType é obrigatório'),
      description: z.string().trim().min(1, 'description é obrigatória'),
    })
  )
  .refine((t) => Object.keys(t).length > 0, 'SHIFT_TRANSITIONS_JSON deve ter ao menos 1 transição');

const activeDaysSchema = z.array(z.number().int().min(0).max(6)).min(1);

const academicSlotsSchema = z
  .array(
    z.object({
      value: z
        .string()
        .trim()
        .regex(TIME_SLOT_RANGE_REGEX, 'Slot deve seguir o padrão HH:mm-HH:mm')
        .refine((v) => v.split('-')[0] < v.split('-')[1], 'Início do slot deve ser menor que término'),
      label: z.string().trim().min(1, 'label do slot é obrigatória'),
    })
  )
  .min(1, 'ACADEMIC_SLOTS_JSON deve conter ao menos um slot');

const simulationPresetsSchema = z
  .array(
    z.object({
      time: z.string().trim().regex(HH_MM_REGEX, 'time do preset deve seguir HH:mm'),
      label: z.string().trim().min(1, 'label do preset é obrigatória'),
      hasPlayIcon: z.boolean(),
    })
  )
  .min(1, 'SIMULATION_PRESETS_JSON deve conter ao menos um preset');

function parseJsonAndValidate<T>(raw: string, envKey: string, schema: z.ZodType<T>): T {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch (err) {
    throw new Error(`Variável ${envKey} contém JSON inválido: ${err instanceof Error ? err.message : String(err)}`);
  }
  const result = schema.safeParse(payload);
  if (!result.success) {
    const details = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Variável ${envKey} inválida: ${details}`);
  }
  return result.data;
}

export function parseShiftTransitionsEnv(raw?: string): Record<string, ShiftTransitionDefinition> {
  const trimmed = raw?.trim();
  if (!trimmed) {
    return Object.fromEntries(Object.entries(DEFAULT_SHIFT_TRANSITIONS).map(([k, v]) => [k, { ...v }]));
  }
  return parseJsonAndValidate(trimmed, 'SHIFT_TRANSITIONS_JSON', shiftTransitionsSchema);
}

export function parseActiveDaysEnv(raw?: string): number[] {
  const trimmed = raw?.trim();
  if (!trimmed) return [...DEFAULT_SHIFT_ACTIVE_DAYS];
  const rawList: unknown = trimmed.startsWith('[')
    ? parseJsonAndValidate(trimmed, 'SHIFT_ACTIVE_DAYS', activeDaysSchema)
    : trimmed.split(',').map((token) => (/^\d+$/.test(token.trim()) ? Number(token.trim()) : Number.NaN));
  const result = activeDaysSchema.safeParse(rawList);
  if (!result.success) {
    throw new Error(`Variável SHIFT_ACTIVE_DAYS inválida: ${result.error.issues.map((i) => i.message).join('; ')}`);
  }
  return Array.from(new Set(result.data));
}

export function parseAcademicSlotsEnv(raw?: string): AcademicTimeSlotDefinition[] {
  const trimmed = raw?.trim();
  if (!trimmed) return DEFAULT_ACADEMIC_TIME_SLOTS.map((slot) => ({ ...slot }));
  return parseJsonAndValidate(trimmed, 'ACADEMIC_SLOTS_JSON', academicSlotsSchema);
}

export function parseSimulationPresetsEnv(raw?: string): SimulationPresetDefinition[] {
  const trimmed = raw?.trim();
  if (!trimmed) return DEFAULT_SIMULATION_PRESETS.map((preset) => ({ ...preset }));
  return parseJsonAndValidate(trimmed, 'SIMULATION_PRESETS_JSON', simulationPresetsSchema);
}
