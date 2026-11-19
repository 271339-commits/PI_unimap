/**
 * Utilitário de Fuso Horário Oficial da UNIFIO (America/Sao_Paulo - UTC-3).
 *
 * Diretriz de Engenharia #4:
 * Todas as operações de data/hora devem converter explicitamente o timestamp avaliado
 * para o fuso horário `America/Sao_Paulo` antes de extrair `dayOfWeek` e `HH:mm`,
 * evitando o bug de virada de dia UTC nas aulas do segundo horário noturno (21:10 às 22:50).
 */

import { AppError } from './errors';

export const UNIFIO_TIMEZONE = 'America/Sao_Paulo';

const NAIVE_ISO_DATETIME_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;

export interface SaoPauloDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dayOfWeek: number; // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado
  dayOfWeekLabel: string;
  timeHHmm: string; // Ex: "19:15", "21:10"
  dateISO: string; // Ex: "2026-11-09"
  formattedBR: string; // Ex: "09/11/2026 21:15:00"
  originalTimestamp: Date;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const WEEKDAY_LABELS_PT: Record<number, string> = {
  0: 'Domingo',
  1: 'Segunda-feira',
  2: 'Terça-feira',
  3: 'Quarta-feira',
  4: 'Quinta-feira',
  5: 'Sexta-feira',
  6: 'Sábado',
};

export function extractSaoPauloParts(input?: Date | string | number): SaoPauloDateTimeParts {
  const date = input ? new Date(input) : new Date();
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Timestamp inválido fornecido para conversão de fuso horário: ${String(input)}`);
  }

  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: UNIFIO_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const partMap: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      partMap[part.type] = part.value;
    }
  }

  const year = Number(partMap.year);
  const month = Number(partMap.month);
  const day = Number(partMap.day);
  // Intl com hour12: false pode retornar "24" à meia-noite em algumas engines V8
  const rawHour = Number(partMap.hour);
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(partMap.minute);
  const second = Number(partMap.second);

  const weekdayShort = partMap.weekday || 'Mon';
  const dayOfWeek = WEEKDAY_MAP[weekdayShort] ?? 1;

  const pad = (n: number): string => String(n).padStart(2, '0');
  const timeHHmm = `${pad(hour)}:${pad(minute)}`;
  const dateISO = `${year}-${pad(month)}-${pad(day)}`;
  const formattedBR = `${pad(day)}/${pad(month)}/${year} ${pad(hour)}:${pad(minute)}:${pad(second)}`;

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dayOfWeek,
    dayOfWeekLabel: WEEKDAY_LABELS_PT[dayOfWeek] || 'Dia útil',
    timeHHmm,
    dateISO,
    formattedBR,
    originalTimestamp: date,
  };
}

/**
 * Converte uma data YYYY-MM-DD e um horário HH:mm no fuso America/Sao_Paulo (-03:00) para Date.
 */
export function buildSaoPauloDate(dateISO: string, timeHHmm: string, seconds = '00'): Date {
  return new Date(`${dateISO}T${timeHHmm}:${seconds}-03:00`);
}

/**
 * Retorna o início (00:00:00) e o fim (23:59:59.999) do dia em America/Sao_Paulo para o timestamp informado.
 */
export function getSaoPauloDayBounds(input?: Date | string): { startOfDay: Date; endOfDay: Date; dateISO: string } {
  const { dateISO } = extractSaoPauloParts(input);
  const startOfDay = new Date(`${dateISO}T00:00:00.000-03:00`);
  const endOfDay = new Date(`${dateISO}T23:59:59.999-03:00`);
  return { startOfDay, endOfDay, dateISO };
}

/**
 * Verifica se dois intervalos de horário no formato "HH:mm" se sobrepõem.
 */
export function doTimesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA < endB && startB < endA;
}

/**
 * Resolve um timestamp de referência no fuso America/Sao_Paulo.
 * Retorna `new Date()` quando omitido/vazio e lança AppError (400 INVALID_REFERENCE_TIME) quando inválido.
 */
export function resolveSaoPauloReferenceDate(referenceAt?: Date | string | null): Date {
  if (referenceAt === undefined || referenceAt === null) {
    return new Date();
  }

  let candidate: Date | null = null;

  if (typeof referenceAt === 'string') {
    const trimmed = referenceAt.trim();
    if (!trimmed) return new Date();
    const normalized = NAIVE_ISO_DATETIME_REGEX.test(trimmed) ? `${trimmed}-03:00` : trimmed;
    candidate = new Date(normalized);
  } else if (referenceAt instanceof Date) {
    candidate = new Date(referenceAt.getTime());
  }

  if (!candidate || Number.isNaN(candidate.getTime())) {
    throw new AppError(
      `Timestamp de referência inválido para ${UNIFIO_TIMEZONE}: ${String(referenceAt)}`,
      400,
      'INVALID_REFERENCE_TIME'
    );
  }

  return candidate;
}

export interface SaoPauloYearBounds {
  year: number;
  validFrom: Date;
  validUntil: Date;
}

/**
 * Retorna os limites anuais do ano letivo (01/01 00:00:00.000-03:00 até 31/12 23:59:59.999-03:00) em America/Sao_Paulo.
 */
export function buildSaoPauloYearBounds(referenceAt?: Date | string): SaoPauloYearBounds {
  const { year } = extractSaoPauloParts(resolveSaoPauloReferenceDate(referenceAt));
  return {
    year,
    validFrom: new Date(`${year}-01-01T00:00:00.000-03:00`),
    validUntil: new Date(`${year}-12-31T23:59:59.999-03:00`),
  };
}

