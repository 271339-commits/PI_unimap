import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  WEEKDAY_OPTIONS_PT,
  extractSaoPauloParts,
  getSaoPauloDayOfWeek,
  getTodayDateStringSP,
  resolveSimulatorFieldsSP,
} from '../timezone';

describe('Utilitário de Fuso Horário America/Sao_Paulo (Spec 007 — CA-01 / CA-02)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('extractSaoPauloParts preserva Terça após 21:00 -03:00 mesmo sendo Quarta em UTC (00:15Z)', () => {
    expect(extractSaoPauloParts('2026-11-17T21:15:00-03:00')).toEqual({
      dateISO: '2026-11-17',
      timeHHmm: '21:15',
      dayOfWeek: 2,
      dayOfWeekLabel: 'Terça-feira',
    });

    expect(extractSaoPauloParts('2026-11-18T00:15:00.000Z')).toEqual({
      dateISO: '2026-11-17',
      timeHHmm: '21:15',
      dayOfWeek: 2,
      dayOfWeekLabel: 'Terça-feira',
    });
  });

  it('extractSaoPauloParts calcula Quarta, Domingo, meia-noite h23 ("00:00"), ISO ingênua e timestamp 0', () => {
    expect(extractSaoPauloParts('2026-11-18T19:30:00-03:00')).toEqual({
      dateISO: '2026-11-18',
      timeHHmm: '19:30',
      dayOfWeek: 3,
      dayOfWeekLabel: 'Quarta-feira',
    });

    expect(extractSaoPauloParts('2026-11-15T14:00:00-03:00')).toEqual({
      dateISO: '2026-11-15',
      timeHHmm: '14:00',
      dayOfWeek: 0,
      dayOfWeekLabel: 'Domingo',
    });

    // Meia-noite em São Paulo (03:00 UTC) deve formatar "00:00" e nunca "24:00"
    expect(extractSaoPauloParts('2026-11-18T03:00:00.000Z')).toEqual({
      dateISO: '2026-11-18',
      timeHHmm: '00:00',
      dayOfWeek: 3,
      dayOfWeekLabel: 'Quarta-feira',
    });

    // Strings ISO ingênuas sem offset assumem -03:00
    expect(extractSaoPauloParts('2026-11-17T21:15:00')).toEqual({
      dateISO: '2026-11-17',
      timeHHmm: '21:15',
      dayOfWeek: 2,
      dayOfWeekLabel: 'Terça-feira',
    });
    expect(extractSaoPauloParts('2026-11-18T00:00')).toEqual({
      dateISO: '2026-11-18',
      timeHHmm: '00:00',
      dayOfWeek: 3,
      dayOfWeekLabel: 'Quarta-feira',
    });

    // Epoch 0 (1970-01-01T00:00:00.000Z = 1969-12-31 21:00 -03:00) não deve cair no fallback new Date()
    expect(extractSaoPauloParts(0)).toEqual({
      dateISO: '1969-12-31',
      timeHHmm: '21:00',
      dayOfWeek: 3,
      dayOfWeekLabel: 'Quarta-feira',
    });

    expect(() => extractSaoPauloParts('data-invalida')).toThrow();
  });

  it('getSaoPauloDayOfWeek retorna o dia correto e faz fallback seguro em undefined, vazio ou inválido', () => {
    expect(getSaoPauloDayOfWeek('2026-11-17T21:15:00-03:00')).toBe(2);
    expect(getSaoPauloDayOfWeek('2026-11-18T00:15:00.000Z')).toBe(2);
    expect(getSaoPauloDayOfWeek('2026-11-18T19:30:00-03:00')).toBe(3);
    expect(getSaoPauloDayOfWeek('2026-11-15T14:00:00-03:00')).toBe(0);
    expect(getSaoPauloDayOfWeek('2026-11-17T22:50:00')).toBe(2);
    expect(getSaoPauloDayOfWeek(0)).toBe(3);

    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-18T00:15:00.000Z')); // Terça 21:15 em SP

    expect(getTodayDateStringSP()).toBe('2026-11-17');
    expect(getSaoPauloDayOfWeek(undefined)).toBe(2);
    expect(getSaoPauloDayOfWeek('')).toBe(2);
    expect(getSaoPauloDayOfWeek('   ')).toBe(2);
    expect(getSaoPauloDayOfWeek('invalido')).toBe(2);
    expect(getSaoPauloDayOfWeek(Number.NaN)).toBe(2);
    expect(getSaoPauloDayOfWeek(new Date('invalid'))).toBe(2);
  });

  it('resolveSimulatorFieldsSP sincroniza campos válidos e retorna null sem lançar exceção quando vazio/inválido', () => {
    expect(resolveSimulatorFieldsSP('2026-11-17T21:15:00-03:00')).toEqual({
      simDate: '2026-11-17',
      simTime: '21:15',
      dayOfWeek: 2,
    });

    expect(resolveSimulatorFieldsSP('2026-11-18T00:15:00.000Z')).toEqual({
      simDate: '2026-11-17',
      simTime: '21:15',
      dayOfWeek: 2,
    });

    expect(resolveSimulatorFieldsSP('2026-11-18T19:30:00-03:00')).toEqual({
      simDate: '2026-11-18',
      simTime: '19:30',
      dayOfWeek: 3,
    });

    expect(resolveSimulatorFieldsSP('2026-11-15T14:00:00-03:00')).toEqual({
      simDate: '2026-11-15',
      simTime: '14:00',
      dayOfWeek: 0,
    });

    expect(resolveSimulatorFieldsSP('2026-11-18T03:00:00.000Z')).toEqual({
      simDate: '2026-11-18',
      simTime: '00:00',
      dayOfWeek: 3,
    });

    expect(resolveSimulatorFieldsSP('2026-11-17T21:15:00')).toEqual({
      simDate: '2026-11-17',
      simTime: '21:15',
      dayOfWeek: 2,
    });

    expect(resolveSimulatorFieldsSP(undefined)).toBeNull();
    expect(resolveSimulatorFieldsSP('')).toBeNull();
    expect(resolveSimulatorFieldsSP('   ')).toBeNull();
    expect(resolveSimulatorFieldsSP('data-invalida')).toBeNull();
  });

  it('WEEKDAY_OPTIONS_PT lista os 7 dias da semana de 0 (Domingo) a 6 (Sábado)', () => {
    expect(WEEKDAY_OPTIONS_PT).toHaveLength(7);
    expect(WEEKDAY_OPTIONS_PT[0]).toEqual({ value: 0, label: 'Domingo' });
    expect(WEEKDAY_OPTIONS_PT[6]).toEqual({ value: 6, label: 'Sábado' });
  });
});
