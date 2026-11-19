import dotenv from 'dotenv';
import { z } from 'zod';
import {
  type AcademicTimeSlotDefinition,
  parseAcademicSlotsEnv,
  parseActiveDaysEnv,
  parseShiftTransitionsEnv,
  parseSimulationPresetsEnv,
  type ShiftTransitionDefinition,
  type SimulationPresetDefinition,
} from './academicShifts';

dotenv.config();

const DEV_DEFAULT_DATABASE_URL =
  'postgresql://unifio:unifio_secret_2026@localhost:5432/unifio_occupancy?schema=public';
const DEV_DEFAULT_JWT_SECRET = 'unifio_occupancy_jwt_super_secret_key_2026';

export interface EnvConfig {
  NODE_ENV: string;
  PORT: number;
  DATABASE_URL: string;
  CORS_ORIGIN: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  TZ: string;
  DEFAULT_OPERATION_DURATION_DAYS: number;
  DEFAULT_SCHEDULE_VALID_FROM?: string;
  DEFAULT_SCHEDULE_VALID_UNTIL?: string;
  SHIFT_TRANSITIONS: Record<string, ShiftTransitionDefinition>;
  SHIFT_ACTIVE_DAYS: number[];
  ACADEMIC_TIME_SLOTS: AcademicTimeSlotDefinition[];
  SIMULATION_PRESETS: SimulationPresetDefinition[];
}

const portSchema = z.number().int().min(1).max(65535);
const durationDaysSchema = z
  .number()
  .int('DEFAULT_OPERATION_DURATION_DAYS deve ser um inteiro')
  .min(1, 'DEFAULT_OPERATION_DURATION_DAYS deve ser >= 1')
  .max(365, 'DEFAULT_OPERATION_DURATION_DAYS deve ser <= 365');

function parsePositiveIntEnv(
  raw: string | undefined,
  envKey: string,
  fallback: number,
  schema: z.ZodNumber
): number {
  const trimmed = raw?.trim();
  if (!trimmed) return fallback;
  const parsed = /^\d+$/.test(trimmed) ? Number(trimmed) : Number.NaN;
  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`Variável de ambiente ${envKey} inválida: "${trimmed}"`);
  }
  return result.data;
}

function parseOptionalDateIsoEnv(raw: string | undefined, envKey: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Variável de ambiente ${envKey} contém data inválida: "${trimmed}"`);
  }
  return trimmed;
}

export function resolveEnvConfig(rawEnv: NodeJS.ProcessEnv = process.env): EnvConfig {
  const nodeEnv = rawEnv.NODE_ENV?.trim() || 'development';
  const isProduction = nodeEnv === 'production';
  const databaseUrl = rawEnv.DATABASE_URL?.trim();
  const jwtSecret = rawEnv.JWT_SECRET?.trim();

  if (isProduction) {
    const missing: string[] = [];
    if (!databaseUrl) missing.push('DATABASE_URL');
    if (!jwtSecret) missing.push('JWT_SECRET');
    if (missing.length > 0) {
      throw new Error(
        `Variáveis de ambiente obrigatórias ausentes ou vazias em NODE_ENV=production: ${missing.join(', ')}`
      );
    }
  }

  return {
    NODE_ENV: nodeEnv,
    PORT: parsePositiveIntEnv(rawEnv.PORT, 'PORT', 3333, portSchema),
    DATABASE_URL: databaseUrl || DEV_DEFAULT_DATABASE_URL,
    CORS_ORIGIN: rawEnv.CORS_ORIGIN?.trim() || 'http://localhost:5173',
    JWT_SECRET: jwtSecret || DEV_DEFAULT_JWT_SECRET,
    JWT_EXPIRES_IN: rawEnv.JWT_EXPIRES_IN?.trim() || '12h',
    TZ: rawEnv.TZ?.trim() || 'America/Sao_Paulo',
    DEFAULT_OPERATION_DURATION_DAYS: parsePositiveIntEnv(
      rawEnv.DEFAULT_OPERATION_DURATION_DAYS,
      'DEFAULT_OPERATION_DURATION_DAYS',
      7,
      durationDaysSchema
    ),
    DEFAULT_SCHEDULE_VALID_FROM: parseOptionalDateIsoEnv(
      rawEnv.DEFAULT_SCHEDULE_VALID_FROM,
      'DEFAULT_SCHEDULE_VALID_FROM'
    ),
    DEFAULT_SCHEDULE_VALID_UNTIL: parseOptionalDateIsoEnv(
      rawEnv.DEFAULT_SCHEDULE_VALID_UNTIL,
      'DEFAULT_SCHEDULE_VALID_UNTIL'
    ),
    SHIFT_TRANSITIONS: parseShiftTransitionsEnv(rawEnv.SHIFT_TRANSITIONS_JSON),
    SHIFT_ACTIVE_DAYS: parseActiveDaysEnv(rawEnv.SHIFT_ACTIVE_DAYS),
    ACADEMIC_TIME_SLOTS: parseAcademicSlotsEnv(rawEnv.ACADEMIC_SLOTS_JSON),
    SIMULATION_PRESETS: parseSimulationPresetsEnv(rawEnv.SIMULATION_PRESETS_JSON),
  };
}

export const env: EnvConfig = resolveEnvConfig();
