import type { AgendaItemDTO } from '../../types/api';

export interface AgendaWeekdayOption {
  value: number;
  label: string;
}

export const AGENDA_WEEKDAYS: readonly AgendaWeekdayOption[] = [
  { value: 1, label: 'Segunda-feira' },
  { value: 2, label: 'Terça-feira' },
  { value: 3, label: 'Quarta-feira' },
  { value: 4, label: 'Quinta-feira' },
  { value: 5, label: 'Sexta-feira' },
];

/**
 * Agrupa os itens da agenda em ordem de ocorrencia por faixa horaria ("HH:mm - HH:mm").
 */
export function groupAgendaItemsBySlot(
  items: AgendaItemDTO[]
): [string, AgendaItemDTO[]][] {
  const map = new Map<string, AgendaItemDTO[]>();

  for (const item of items) {
    const slot = `${item.startTime} - ${item.endTime}`;
    const existing = map.get(slot) ?? [];
    existing.push(item);
    map.set(slot, existing);
  }

  return Array.from(map.entries());
}
