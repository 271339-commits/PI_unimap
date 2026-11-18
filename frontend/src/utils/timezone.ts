/**
 * Utilitário de fuso horário oficial da UNIFIO (`America/Sao_Paulo` — UTC-3).
 * Garante conversão determinística para cálculos de dia da semana e horário do simulador,
 * evitando a virada prematura de dia UTC nas aulas noturnas (após 21:00 BRT / 00:00 UTC).
 */

export const UNIFIO_TIMEZONE = 'America/Sao_Paulo';

const NAIVE_ISO_DATETIME_REGEX =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/;

export interface WeekdayOption {
  value: number;
  label: string;
}

export const WEEKDAY_OPTIONS_PT: WeekdayOption[] = [
  { value: 0, label: 'Domingo' },
  { value: 1, label: 'Segunda-feira' },
  { value: 2, label: 'Terça-feira' },
  { value: 3, label: 'Quarta-feira' },
  { value: 4, label: 'Quinta-feira' },
  { value: 5, label: 'Sexta-feira' },
  { value: 6, label: 'Sábado' },
];

export interface SaoPauloDateTimeParts {
  dateISO: string;
  timeHHmm: string;
  dayOfWeek: number;
  dayOfWeekLabel: string;
}

export interface SimulatorFieldsSP {
  simDate: string;
  simTime: string;
  dayOfWeek: number;
}

const WEEKDAY_INDEX_BY_SHORT_EN: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

const SAO_PAULO_FORMATTER = new Intl.DateTimeFormat('en-US', {
  timeZone: UNIFIO_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function parseSaoPauloDate(input?: Date | string | number): Date | null {
  if (input === undefined || input === null) {
    return new Date();
  }

  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : new Date(input.getTime());
  }

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    const parsed = new Date(input);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return null;
    // Strings ISO sem offset explícito assumem horário local oficial de Brasília (-03:00).
    const normalized = NAIVE_ISO_DATETIME_REGEX.test(trimmed)
      ? `${trimmed}-03:00`
      : trimmed;
    const parsed = new Date(normalized);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  return null;
}

function formatSaoPauloParts(date: Date): SaoPauloDateTimeParts {
  const partMap: Record<string, string> = {};
  for (const part of SAO_PAULO_FORMATTER.formatToParts(date)) {
    if (part.type !== 'literal') {
      partMap[part.type] = part.value;
    }
  }

  const year = partMap.year;
  const month = partMap.month.padStart(2, '0');
  const day = partMap.day.padStart(2, '0');
  const hour = (partMap.hour === '24' ? '00' : partMap.hour).padStart(2, '0');
  const minute = partMap.minute.padStart(2, '0');
  const dayOfWeek = WEEKDAY_INDEX_BY_SHORT_EN[partMap.weekday] ?? 1;

  return {
    dateISO: `${year}-${month}-${day}`,
    timeHHmm: `${hour}:${minute}`,
    dayOfWeek,
    dayOfWeekLabel: WEEKDAY_OPTIONS_PT[dayOfWeek]?.label ?? 'Dia útil',
  };
}

/**
 * Extrai data (`YYYY-MM-DD`), hora (`HH:mm`), índice e rótulo do dia da semana em `America/Sao_Paulo`.
 * Trata `input === 0` como timestamp válido (epoch 0) e normaliza strings ISO ingênuas com `-03:00`.
 */
export function extractSaoPauloParts(
  input?: Date | string | number
): SaoPauloDateTimeParts {
  const parsed = parseSaoPauloDate(input);
  if (!parsed) {
    throw new Error(
      `Timestamp inválido fornecido para ${UNIFIO_TIMEZONE}: ${String(input)}`
    );
  }
  return formatSaoPauloParts(parsed);
}

/**
 * Retorna o dia da semana (`0` Domingo a `6` Sábado) em `America/Sao_Paulo`.
 * Em entradas `undefined`, vazias ou inválidas, faz fallback seguro para o dia atual em `America/Sao_Paulo`.
 */
export function getSaoPauloDayOfWeek(input?: Date | string | number): number {
  const parsed = parseSaoPauloDate(input) ?? new Date();
  return formatSaoPauloParts(parsed).dayOfWeek;
}

/**
 * Retorna a data de hoje no formato `YYYY-MM-DD` em `America/Sao_Paulo`.
 */
export function getTodayDateStringSP(): string {
  return formatSaoPauloParts(new Date()).dateISO;
}

/**
 * Resolve `simDate`, `simTime` e `dayOfWeek` a partir de `simulatedAt` em `America/Sao_Paulo`.
 * Nunca lança exceção; retorna `null` quando `simulatedAt` é `undefined`, vazio ou inválido.
 */
export function resolveSimulatorFieldsSP(
  simulatedAt?: string
): SimulatorFieldsSP | null {
  if (typeof simulatedAt !== 'string' || !simulatedAt.trim()) {
    return null;
  }

  const parsed = parseSaoPauloDate(simulatedAt);
  if (!parsed) {
    return null;
  }

  const parts = formatSaoPauloParts(parsed);
  return {
    simDate: parts.dateISO,
    simTime: parts.timeHHmm,
    dayOfWeek: parts.dayOfWeek,
  };
}
