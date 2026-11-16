import {
  EvaluatedEnvironmentDTO,
  OccupancyEvaluationResponse,
  OccupancyQueryFilters,
} from '../../types/occupancy.types';

const containsNormalized = (value: string, term: string): boolean =>
  value.toLowerCase().includes(term);

/**
 * Verifica se um ambiente avaliado corresponde ao termo de busca textual em
 * sala, bloco, ocupação atual, alteração operacional ativa ou próxima aula.
 */
export function matchesOccupancySearch(
  item: EvaluatedEnvironmentDTO,
  rawSearch: string
): boolean {
  const term = rawSearch.trim().toLowerCase();
  if (!term) return true;

  const matchesRoom =
    containsNormalized(item.code, term) ||
    containsNormalized(item.name, term) ||
    containsNormalized(item.block.name, term);

  const matchesCurrentOccupation = Boolean(
    item.currentOccupation &&
      (containsNormalized(item.currentOccupation.subjectName, term) ||
        containsNormalized(item.currentOccupation.subjectCode, term) ||
        containsNormalized(item.currentOccupation.professorName, term) ||
        containsNormalized(item.currentOccupation.classGroupName, term))
  );

  const matchesActiveChange = Boolean(
    item.activeChange &&
      (containsNormalized(item.activeChange.subjectName, term) ||
        containsNormalized(item.activeChange.professorName, term) ||
        containsNormalized(item.activeChange.classGroupName, term))
  );

  const matchesNextOccupation = Boolean(
    item.nextScheduledOccupation &&
      (containsNormalized(item.nextScheduledOccupation.subjectName, term) ||
        containsNormalized(item.nextScheduledOccupation.professorName, term) ||
        containsNormalized(item.nextScheduledOccupation.classGroupName, term))
  );

  return (
    matchesRoom ||
    matchesCurrentOccupation ||
    matchesActiveChange ||
    matchesNextOccupation
  );
}

/**
 * Aplica filtros em memória de busca textual (`search`) e estado físico (`status`).
 */
export function filterEvaluatedEnvironments(
  environments: EvaluatedEnvironmentDTO[],
  filters?: Pick<OccupancyQueryFilters, 'search' | 'status'>
): EvaluatedEnvironmentDTO[] {
  let filtered = environments;

  if (filters?.search && filters.search.trim().length > 0) {
    const searchTerm = filters.search;
    filtered = filtered.filter((item) => matchesOccupancySearch(item, searchTerm));
  }

  if (filters?.status) {
    filtered = filtered.filter((item) => item.status === filters.status);
  }

  return filtered;
}

/**
 * Gera o resumo quantitativo por estado físico a partir da lista filtrada.
 */
export function summarizeEvaluatedEnvironments(
  environments: EvaluatedEnvironmentDTO[]
): OccupancyEvaluationResponse['summary'] {
  const summary: OccupancyEvaluationResponse['summary'] = {
    total: environments.length,
    FREE: 0,
    OCCUPIED: 0,
    BLOCKED: 0,
    INACTIVE: 0,
    UNUSABLE: 0,
  };

  for (const env of environments) {
    summary[env.status] += 1;
  }

  return summary;
}
