import type {
  EnvironmentPhysicalStatus,
  EvaluatedEnvironmentDTO,
  OperationalChangeType,
} from '../types/occupancy';

export interface StatusPresentationStyle {
  statusLabel: string;
  hexColor: string;
  dotClass: string;
}

export interface RoomTextPresentation {
  subjectName: string;
  professorName: string;
  classGroupName: string;
  scheduleLabel: string;
}

export interface FallbackRoomPresentationInput {
  fallbackStatus: 'FREE' | 'OCCUPIED';
  fallbackSubject: string;
  fallbackTeacher: string;
  fallbackClassGroup: string;
  fallbackSchedule: string;
}

export interface OperationalChangeNoticeInput {
  type: OperationalChangeType;
  originEnvironmentCode: string;
  destinationEnvironmentCode: string | null;
  reason: string;
}

export const STATUS_PRESENTATION_MAP: Record<
  EnvironmentPhysicalStatus,
  StatusPresentationStyle
> = {
  FREE: {
    statusLabel: 'Livre',
    hexColor: '#22c55e',
    dotClass: 'bg-emerald-400',
  },
  OCCUPIED: {
    statusLabel: 'Ocupado',
    hexColor: '#3b82f6',
    dotClass: 'bg-sky-400',
  },
  BLOCKED: {
    statusLabel: 'Impedido',
    hexColor: '#eab308',
    dotClass: 'bg-amber-400',
  },
  UNUSABLE: {
    statusLabel: 'Inutilizável',
    hexColor: '#ef4444',
    dotClass: 'bg-red-500',
  },
  INACTIVE: {
    statusLabel: 'Inativo',
    hexColor: '#6b7280',
    dotClass: 'bg-slate-500',
  },
};

/**
 * Resolve rótulo, cor hexadecimal e classe de ponto para o status físico do ambiente.
 */
export function getEnvironmentStatusPresentation(
  status: EnvironmentPhysicalStatus
): StatusPresentationStyle {
  return STATUS_PRESENTATION_MAP[status] ?? STATUS_PRESENTATION_MAP.INACTIVE;
}

/**
 * Formata o aviso textual de transferência ou cancelamento usando apenas os campos estruturados.
 */
export function formatOperationalChangeNotice(
  change: OperationalChangeNoticeInput
): string {
  if (change.type === 'ROOM_TRANSFER' && change.destinationEnvironmentCode) {
    return `Aula transferida da sala ${change.originEnvironmentCode} para a sala ${change.destinationEnvironmentCode}. Motivo: ${change.reason}`;
  }
  return `Aula cancelada na sala ${change.originEnvironmentCode}. Motivo: ${change.reason}`;
}

/**
 * Resolve os textos de aula/impedimento exibidos no mapa para um ambiente avaliado pelo motor.
 */
export function resolveLiveRoomPresentation(
  liveEnv: EvaluatedEnvironmentDTO
): RoomTextPresentation {
  const occ = liveEnv.currentOccupation;
  const imp = liveEnv.activeImpediment;
  const chg = liveEnv.activeChange;
  const next = liveEnv.nextScheduledOccupation;

  if (occ) {
    return {
      subjectName: occ.subjectName,
      professorName: occ.professorName,
      classGroupName: occ.classGroupName,
      scheduleLabel: `${occ.startTime} - ${occ.endTime}`,
    };
  }

  if (imp) {
    return {
      subjectName:
        chg && chg.destinationEnvironmentCode
          ? `Transferida p/ Sala ${chg.destinationEnvironmentCode}: ${chg.subjectName}`
          : `Impedido: ${imp.reason}`,
      professorName: chg ? chg.professorName : 'Coordenação / Manutenção',
      classGroupName: chg ? chg.classGroupName : 'Impedido',
      scheduleLabel:
        chg && chg.destinationEnvironmentCode
          ? `${chg.startTime} - ${chg.endTime} (➔ Sala ${chg.destinationEnvironmentCode})`
          : 'Temporariamente indisponível',
    };
  }

  if (next) {
    return {
      subjectName: `Livre agora • Próx: ${next.subjectName}`,
      professorName: next.professorName,
      classGroupName: next.classGroupName,
      scheduleLabel: `Próxima às ${next.startTime}`,
    };
  }

  return {
    subjectName: 'Ambiente Livre no Horário Atual',
    professorName: '—',
    classGroupName: 'Disponível',
    scheduleLabel: 'Livre neste turno',
  };
}

/**
 * Resolve apresentação completa (status + textos) para ambientes espaciais estáticos em fallback.
 */
export function resolveFallbackRoomPresentation(
  fallback: FallbackRoomPresentationInput
): StatusPresentationStyle & RoomTextPresentation {
  const statusStyle = getEnvironmentStatusPresentation(fallback.fallbackStatus);

  return {
    ...statusStyle,
    subjectName: fallback.fallbackSubject,
    professorName: fallback.fallbackTeacher,
    classGroupName: fallback.fallbackClassGroup,
    scheduleLabel: fallback.fallbackSchedule,
  };
}
