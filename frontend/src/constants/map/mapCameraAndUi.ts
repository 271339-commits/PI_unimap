import type { SimulationPresetConfig } from '../../types/catalog';
import type { EnvironmentPhysicalStatus } from '../../types/occupancy';
import { STATUS_PRESENTATION_MAP } from '../../utils/occupancyPresentation';

export type { SimulationPresetConfig };

export interface CampusMap2DHandle {
  focusNode: (codeOrId: string) => void;
  recenterCampus: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  traceRouteToNode: (codeOrId: string) => void;
  clearRoute: () => void;
}

export interface FilterChipConfig {
  key: string;
  label: string;
  dotClass?: string;
}

export const FILTER_CHIPS: FilterChipConfig[] = [
  { key: 'all', label: 'Todos' },
  {
    key: 'OCCUPIED',
    label: 'Ocupadas',
    dotClass: STATUS_PRESENTATION_MAP.OCCUPIED.dotClass,
  },
  {
    key: 'FREE',
    label: 'Livres',
    dotClass: STATUS_PRESENTATION_MAP.FREE.dotClass,
  },
  {
    key: 'BLOCKED',
    label: 'Impedidas',
    dotClass: STATUS_PRESENTATION_MAP.BLOCKED.dotClass,
  },
  { key: 'Bloco 1', label: 'Bloco 1' },
  { key: 'Bloco 2', label: 'Bloco 2' },
  { key: 'Bloco 3', label: 'Bloco 3' },
  { key: 'Bloco 7', label: 'Bloco 7' },
  { key: 'Bloco 4', label: 'Bloco 4' },
  { key: 'Bloco 5', label: 'Bloco 5' },
  { key: 'Bloco 6', label: 'Bloco 6' },
];

const PRESET_HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export const DEFAULT_SIMULATION_PRESETS: SimulationPresetConfig[] = [
  { time: '19:30', label: '1º Horário (19:30)', hasPlayIcon: true },
  { time: '21:00', label: 'Intervalo (21:00)', hasPlayIcon: false },
  { time: '21:30', label: '2º Horário (21:30)', hasPlayIcon: true },
  { time: '23:00', label: 'Pós-Aula (23:00)', hasPlayIcon: false },
];

function normalizePreset(item: unknown): SimulationPresetConfig | null {
  if (!item || typeof item !== 'object') return null;
  const { time, label, hasPlayIcon } = item as Partial<SimulationPresetConfig>;
  if (typeof time !== 'string' || typeof label !== 'string' || typeof hasPlayIcon !== 'boolean') {
    return null;
  }
  const cleanTime = time.trim();
  const cleanLabel = label.trim();
  return PRESET_HHMM_REGEX.test(cleanTime) && cleanLabel
    ? { time: cleanTime, label: cleanLabel, hasPlayIcon }
    : null;
}

export function parseSimulationPresets(
  rawJson: string | undefined = import.meta.env?.VITE_SIMULATION_PRESETS_JSON
): SimulationPresetConfig[] {
  const trimmed = rawJson?.trim();
  if (!trimmed) return DEFAULT_SIMULATION_PRESETS.map((p) => ({ ...p }));
  try {
    const parsed: unknown = JSON.parse(trimmed);
    const valid = Array.isArray(parsed)
      ? parsed.map(normalizePreset).filter((p): p is SimulationPresetConfig => p !== null)
      : [];
    return valid.length > 0 ? valid : DEFAULT_SIMULATION_PRESETS.map((p) => ({ ...p }));
  } catch {
    return DEFAULT_SIMULATION_PRESETS.map((p) => ({ ...p }));
  }
}

export const SIMULATION_PRESETS: SimulationPresetConfig[] = parseSimulationPresets();

export interface LegendItemConfig {
  dotClass: string;
  label: string;
}

export const MAP_LEGEND_ITEMS: LegendItemConfig[] = [
  { dotClass: STATUS_PRESENTATION_MAP.OCCUPIED.dotClass, label: 'Em Aula / Ocupado' },
  { dotClass: STATUS_PRESENTATION_MAP.FREE.dotClass, label: 'Disponível / Livre' },
  { dotClass: STATUS_PRESENTATION_MAP.BLOCKED.dotClass, label: 'Impedido / Transferido' },
  { dotClass: STATUS_PRESENTATION_MAP.UNUSABLE.dotClass, label: 'Inutilizável' },
];

export const STATUS_RING_COLORS: Record<EnvironmentPhysicalStatus, string> = {
  FREE: STATUS_PRESENTATION_MAP.FREE.hexColor,
  OCCUPIED: STATUS_PRESENTATION_MAP.OCCUPIED.hexColor,
  BLOCKED: STATUS_PRESENTATION_MAP.BLOCKED.hexColor,
  UNUSABLE: STATUS_PRESENTATION_MAP.UNUSABLE.hexColor,
  INACTIVE: STATUS_PRESENTATION_MAP.INACTIVE.hexColor,
};

export const MAP_CAMERA_CONFIG = {
  centerPoint: { x: 1140, y: 680 },
  mainEntrancePoint: { x: 1465, y: 1170 },
  minScale: 0.22,
  maxScale: 2.6,
  maxRouteScale: 1.05,
  mobileBreakpoint: 768,
  defaultScale: { mobile: 0.46, desktop: 0.72 },
  focusScale: { mobile: 1.15, desktop: 1.38 },
  blockFilterScale: { mobile: 0.85, desktop: 1.08 },
  routeScale: { mobile: 0.5, desktop: 0.72 },
  zoomInFactor: 1.25,
  zoomOutFactor: 0.8,
  wheelZoomInFactor: 1.15,
  wheelZoomOutFactor: 0.85,
} as const;
