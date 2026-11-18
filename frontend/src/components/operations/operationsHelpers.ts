import type {
  AgendaItemDTO,
  EvaluatedEnvironmentDTO,
  ImpedimentSeverity,
  OperationalChangeType,
} from '../../types/api';

export type ImpedimentMode = 'NONE' | ImpedimentSeverity;

export interface OperationTypeOption {
  value: OperationalChangeType;
  label: string;
  description: string;
  activeClassName: string;
  inactiveClassName: string;
  radioClassName: string;
}

export interface ImpedimentModeOption {
  value: ImpedimentMode;
  label: string;
  activeClassName: string;
  inactiveClassName: string;
  radioClassName: string;
}

export const OPERATION_TYPE_OPTIONS: readonly OperationTypeOption[] = [
  {
    value: 'ROOM_TRANSFER',
    label: 'Transferência de Sala (`ROOM_TRANSFER`)',
    description:
      'Realoca a turma para outra sala disponível mantendo a grade oficial intacta (RN02, RN04).',
    activeClassName: 'border-blue-600 bg-blue-50/60',
    inactiveClassName: 'border-slate-200 hover:border-slate-300',
    radioClassName: 'mt-1 accent-blue-600',
  },
  {
    value: 'CANCELLATION',
    label: 'Cancelamento de Aula (`CANCELLATION`)',
    description:
      'Libera a sala para `FREE` (Verde) e exibe alerta de cancelamento na agenda (RN11).',
    activeClassName: 'border-blue-600 bg-blue-50/60',
    inactiveClassName: 'border-slate-200 hover:border-slate-300',
    radioClassName: 'mt-1 accent-blue-600',
  },
];

export const IMPEDIMENT_MODE_OPTIONS: readonly ImpedimentModeOption[] = [
  {
    value: 'BLOCKED',
    label: 'Impedido (Amarelo - RN05)',
    activeClassName: 'border-amber-500 bg-amber-50 text-amber-950',
    inactiveClassName: 'border-slate-200 text-slate-700',
    radioClassName: 'accent-amber-600',
  },
  {
    value: 'UNUSABLE',
    label: 'Inutilizável (Vermelho - RN07)',
    activeClassName: 'border-red-500 bg-red-50 text-red-950',
    inactiveClassName: 'border-slate-200 text-slate-700',
    radioClassName: 'accent-red-600',
  },
  {
    value: 'NONE',
    label: 'Sem Bloqueio (Livre)',
    activeClassName: 'border-emerald-500 bg-emerald-50 text-emerald-950',
    inactiveClassName: 'border-slate-200 text-slate-700',
    radioClassName: 'accent-emerald-600',
  },
];

/**
 * Seleciona a sala de origem padrão priorizando a Sala 208, depois a 709 e por fim a primeira da lista.
 */
export function pickDefaultOriginEnvironment(
  environments: readonly EvaluatedEnvironmentDTO[]
): EvaluatedEnvironmentDTO | undefined {
  return (
    environments.find((e) => e.code === '208') ||
    environments.find((e) => e.code === '709') ||
    environments[0]
  );
}

/**
 * Seleciona a sala de destino padrão priorizando a Sala 210 livre, depois qualquer sala livre ou a primeira candidata.
 */
export function pickDefaultDestinationCandidate(
  destinationCandidates: readonly EvaluatedEnvironmentDTO[]
): EvaluatedEnvironmentDTO | undefined {
  return (
    destinationCandidates.find((r) => r.code === '210' && r.status === 'FREE') ||
    destinationCandidates.find((r) => r.status === 'FREE') ||
    destinationCandidates[0]
  );
}

/**
 * Filtra os horários da grade oficial cuja sala planejada corresponde ao ambiente de origem selecionado.
 */
export function filterOriginSchedules(
  schedules: readonly AgendaItemDTO[],
  originEnvironmentId: string
): AgendaItemDTO[] {
  if (!originEnvironmentId) return [];
  return schedules.filter((s) => s.plannedEnvironment.id === originEnvironmentId);
}

/**
 * Filtra ambientes ativos elegíveis como destino de transferência (excluindo a sala de origem).
 */
export function filterDestinationCandidates(
  environments: readonly EvaluatedEnvironmentDTO[],
  originEnvironmentId: string
): EvaluatedEnvironmentDTO[] {
  return environments.filter(
    (e) => e.id !== originEnvironmentId && e.isActive
  );
}
