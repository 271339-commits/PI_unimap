import { describe, expect, it } from 'vitest';
import {
  buildSaoPauloDate,
  doTimesOverlap,
  extractSaoPauloParts,
  getSaoPauloDayBounds,
  UNIFIO_TIMEZONE,
} from '../../src/utils/timezone';

describe('timezone utils (America/Sao_Paulo - CA-01)', () => {
  it('converte corretamente timestamp UTC na virada de dia para Segunda-feira 22:30 em São Paulo', () => {
    const parts = extractSaoPauloParts('2026-11-10T01:30:00.000Z');

    expect(UNIFIO_TIMEZONE).toBe('America/Sao_Paulo');
    expect(parts.year).toBe(2026);
    expect(parts.month).toBe(11);
    expect(parts.day).toBe(9);
    expect(parts.hour).toBe(22);
    expect(parts.minute).toBe(30);
    expect(parts.second).toBe(0);
    expect(parts.dayOfWeek).toBe(1);
    expect(parts.dayOfWeekLabel).toBe('Segunda-feira');
    expect(parts.timeHHmm).toBe('22:30');
    expect(parts.dateISO).toBe('2026-11-09');
    expect(parts.formattedBR).toBe('09/11/2026 22:30:00');
  });

  it('normaliza hora 00:00 à meia-noite de São Paulo sem retornar 24:00', () => {
    const parts = extractSaoPauloParts('2026-11-10T03:00:00.000Z');

    expect(parts.hour).toBe(0);
    expect(parts.minute).toBe(0);
    expect(parts.timeHHmm).toBe('00:00');
    expect(parts.dateISO).toBe('2026-11-10');
    expect(parts.dayOfWeek).toBe(2);
    expect(parts.dayOfWeekLabel).toBe('Terça-feira');
  });

  it('lança erro ao receber timestamp inválido', () => {
    expect(() => extractSaoPauloParts('invalid-date')).toThrow(
      'Timestamp inválido fornecido para conversão de fuso horário'
    );
  });

  it('constrói Date UTC equivalente via buildSaoPauloDate para o 1º turno noturno (19:15)', () => {
    const date = buildSaoPauloDate('2026-11-09', '19:15');
    expect(date.toISOString()).toBe('2026-11-09T22:15:00.000Z');

    const withSeconds = buildSaoPauloDate('2026-11-09', '22:50', '59');
    expect(withSeconds.toISOString()).toBe('2026-11-10T01:50:59.000Z');
  });

  it('calcula os limites exatos do dia (00:00:00.000 até 23:59:59.999) em America/Sao_Paulo', () => {
    const bounds = getSaoPauloDayBounds('2026-11-10T01:30:00.000Z');

    expect(bounds.dateISO).toBe('2026-11-09');
    expect(bounds.startOfDay.toISOString()).toBe('2026-11-09T03:00:00.000Z');
    expect(bounds.endOfDay.toISOString()).toBe('2026-11-10T02:59:59.999Z');
  });

  it('verifica sobreposição de horários nos turnos oficiais 19:15-20:55 e 21:10-22:50', () => {
    expect(doTimesOverlap('19:15', '20:55', '21:10', '22:50')).toBe(false);
    expect(doTimesOverlap('19:15', '20:55', '20:55', '22:50')).toBe(false);
    expect(doTimesOverlap('19:15', '20:55', '20:00', '21:10')).toBe(true);
    expect(doTimesOverlap('21:10', '22:50', '21:10', '22:50')).toBe(true);
  });
});
