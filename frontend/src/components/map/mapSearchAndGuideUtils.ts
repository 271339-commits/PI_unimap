import { SpatialLandmarkInfo } from '../../constants/mapConfig';
import { EvaluatedEnvironmentDTO } from '../../types/api';

export interface StudentSmartGuideInfo {
  mode: 'HAPPENING_NOW' | 'UPCOMING_TODAY';
  environment: EvaluatedEnvironmentDTO;
  subjectName: string;
  professorName: string;
  startTime: string;
  endTime: string;
  isTransferred: boolean;
  originRoomCode: string | null;
}

export interface SpatialSearchFilterResult {
  results: SpatialLandmarkInfo[];
  highlightedCodes: Set<string>;
}

function containsNormalized(
  value: string | undefined | null,
  normalizedTerm: string
): boolean {
  return Boolean(value && value.toLowerCase().includes(normalizedTerm));
}

/**
 * Verifica se um nó espacial corresponde ao termo de busca normalizado,
 * incluindo dados básicos do nó, `currentOccupation.subjectCode`, próxima aula e alteração ativa.
 */
export function matchesSpatialNodeSearch(
  node: SpatialLandmarkInfo,
  normalizedTerm: string
): boolean {
  const term = normalizedTerm.trim().toLowerCase();
  if (!term) return false;

  const matchBasic =
    containsNormalized(node.code, term) ||
    containsNormalized(node.name, term) ||
    containsNormalized(node.blockName, term) ||
    containsNormalized(node.sector, term) ||
    containsNormalized(node.subjectName, term) ||
    containsNormalized(node.professorName, term) ||
    containsNormalized(node.classGroupName, term);

  if (matchBasic) return true;

  const env = node.evaluatedEnv;
  if (!env) return false;

  const occ = env.currentOccupation;
  const matchCurrent = Boolean(
    occ &&
      (containsNormalized(occ.subjectCode, term) ||
        containsNormalized(occ.subjectName, term) ||
        containsNormalized(occ.professorName, term) ||
        containsNormalized(occ.classGroupName, term))
  );
  if (matchCurrent) return true;

  const next = env.nextScheduledOccupation;
  const matchNext = Boolean(
    next &&
      (containsNormalized(next.subjectName, term) ||
        containsNormalized(next.professorName, term) ||
        containsNormalized(next.classGroupName, term))
  );
  if (matchNext) return true;

  const change = env.activeChange;
  return Boolean(
    change &&
      (containsNormalized(change.subjectName, term) ||
        containsNormalized(change.professorName, term) ||
        containsNormalized(change.classGroupName, term))
  );
}

/**
 * Filtra nós espaciais pelo termo de busca e retorna os resultados e códigos destacados.
 */
export function filterSpatialNodesForSearch(
  spatialNodes: SpatialLandmarkInfo[],
  searchTerm: string
): SpatialSearchFilterResult {
  const normalizedTerm = searchTerm.trim().toLowerCase();
  if (!normalizedTerm) {
    return { results: [], highlightedCodes: new Set<string>() };
  }

  const results = spatialNodes.filter((node) =>
    matchesSpatialNodeSearch(node, normalizedTerm)
  );
  const highlightedCodes = new Set<string>(results.map((node) => node.code));

  return { results, highlightedCodes };
}

/**
 * Resolve a aula atual ou próxima aula do dia da turma selecionada para o Guia do Estudante.
 */
export function resolveStudentSmartGuide(
  environments: EvaluatedEnvironmentDTO[],
  studentClassGroup: string
): StudentSmartGuideInfo | null {
  const normalizedGroup = studentClassGroup.trim();
  if (!normalizedGroup) return null;

  const activeNowEnv = environments.find(
    (env) =>
      env.currentOccupation &&
      env.currentOccupation.classGroupName === normalizedGroup
  );

  if (activeNowEnv?.currentOccupation) {
    const occ = activeNowEnv.currentOccupation;
    return {
      mode: 'HAPPENING_NOW',
      environment: activeNowEnv,
      subjectName: occ.subjectName,
      professorName: occ.professorName,
      startTime: occ.startTime,
      endTime: occ.endTime,
      isTransferred: occ.isTransferred,
      originRoomCode: occ.originEnvironmentCode,
    };
  }

  const nextEnv = environments.find(
    (env) =>
      env.nextScheduledOccupation &&
      env.nextScheduledOccupation.classGroupName === normalizedGroup
  );

  if (nextEnv?.nextScheduledOccupation) {
    const next = nextEnv.nextScheduledOccupation;
    return {
      mode: 'UPCOMING_TODAY',
      environment: nextEnv,
      subjectName: next.subjectName,
      professorName: next.professorName,
      startTime: next.startTime,
      endTime: next.endTime,
      isTransferred: next.isIncomingTransfer,
      originRoomCode: next.originEnvironmentCode ?? nextEnv.code,
    };
  }

  return null;
}

/**
 * Retorna o código da sala alvo da turma do estudante (aula em andamento ou próxima aula).
 */
export function findStudentTargetRoomCode(
  environments: EvaluatedEnvironmentDTO[],
  studentClassGroup: string
): string | null {
  return (
    resolveStudentSmartGuide(environments, studentClassGroup)?.environment.code ??
    null
  );
}
