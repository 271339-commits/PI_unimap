import { describe, expect, it } from 'vitest';
import { buildSpatialNodes } from '../../../constants/spatial/buildSpatialNodes';
import type { EvaluatedEnvironmentDTO } from '../../../types/api';
import {
  filterSpatialNodesForSearch,
  findStudentTargetRoomCode,
  resolveStudentSmartGuide,
} from '../mapSearchAndGuideUtils';

function makeEnvDto(
  overrides: Partial<EvaluatedEnvironmentDTO> & { code: string; name: string }
): EvaluatedEnvironmentDTO {
  return {
    id: `env-${overrides.code}`,
    type: 'CLASSROOM',
    capacity: 45,
    isActive: true,
    block: { id: 'blk-2', code: '2', name: 'Bloco 2 - Central 02' },
    floor: { id: 'flr-2-0', level: 0, name: 'Térreo (Central 02)' },
    mapPosition: { block: 2, slot: 1 },
    status: 'FREE',
    precedenceLevel: 6,
    currentOccupation: null,
    activeChange: null,
    activeImpediment: null,
    nextScheduledOccupation: null,
    ...overrides,
  };
}

describe('mapSearchAndGuideUtils — Busca Espacial e Guia do Estudante (CA-05)', () => {
  const dto208 = makeEnvDto({
    code: '208',
    name: 'Sala de Aula 208 | Central 02',
    status: 'BLOCKED',
    precedenceLevel: 3,
    activeImpediment: {
      id: 'imp-208', severity: 'BLOCKED', reason: 'Manutenção no projetor',
      startsAt: '2026-11-18T19:00:00-03:00', endsAt: null, createdByName: 'Coordenação ES',
    },
    activeChange: {
      id: 'chg-208', scheduleId: 'sch-208', type: 'ROOM_TRANSFER', direction: 'OUTGOING_TRANSFER',
      reason: 'Manutenção no projetor', originEnvironmentCode: '208', originEnvironmentName: 'Sala 208',
      destinationEnvironmentCode: '210', destinationEnvironmentName: 'Sala 210',
      subjectName: 'Verificação e Validação de Software', professorName: 'Rafael Abrantes Silveira',
      classGroupName: '6º Termo A', startTime: '19:15', endTime: '20:55',
      startsAt: '2026-11-18T19:00:00-03:00', endsAt: '2026-11-18T23:00:00-03:00',
    },
  });

  const dto210 = makeEnvDto({
    code: '210',
    name: 'Sala de Aula 210 | Central 02',
    status: 'OCCUPIED',
    precedenceLevel: 4,
    currentOccupation: {
      scheduleId: 'sch-208', lessonId: 'lsn-vvs', subjectCode: 'ES-VVS',
      subjectName: 'Verificação e Validação de Software', professorId: 'prof-rafael',
      professorName: 'Rafael Abrantes Silveira', classGroupId: 'cg-6a', classGroupName: '6º Termo A',
      courseName: 'Engenharia de Software', semester: 6, shift: 'NOTURNO', dayOfWeek: 3,
      startTime: '19:15', endTime: '20:55', originEnvironmentCode: '208',
      originEnvironmentName: 'Sala 208', currentEnvironmentCode: '210',
      currentEnvironmentName: 'Sala 210', isTransferred: true,
    },
  });

  const dto102 = makeEnvDto({
    code: '102',
    name: 'Sala de Aula 102 | Central 01',
    block: { id: 'blk-1', code: '1', name: 'Bloco 1 - Central 01' },
    floor: { id: 'flr-1-0', level: 0, name: 'Térreo (Central 01)' },
    nextScheduledOccupation: {
      scheduleId: 'sch-102-2', subjectName: 'Trabalho de Graduação',
      professorName: 'Fernanda Lacerda Campos', classGroupName: '8º Termo',
      startTime: '21:10', endTime: '22:50', isIncomingTransfer: false,
    },
  });

  const dto714 = makeEnvDto({
    code: '714',
    name: 'Sala Nova 714 | Central 07',
    block: { id: 'blk-7', code: '7', name: 'Bloco 7 - Central 07' },
    floor: { id: 'flr-7-1', level: 1, name: '1º Andar (Central 07)' },
    activeChange: {
      id: 'chg-714', scheduleId: 'sch-714', type: 'CANCELLATION', direction: 'CANCELLATION',
      reason: 'Atividade externa da turma', originEnvironmentCode: '714',
      originEnvironmentName: 'Sala Nova 714 | Central 07', destinationEnvironmentCode: null,
      destinationEnvironmentName: null, subjectName: '[PR] Computação Cognitiva e Semântica',
      professorName: 'Matheus Farias Coutinho', classGroupName: '6º Termo B',
      startTime: '19:15', endTime: '20:55',
      startsAt: '2026-11-18T19:00:00-03:00', endsAt: '2026-11-18T23:00:00-03:00',
    },
  });

  const environments = [dto208, dto210, dto102, dto714];
  const spatialNodes = buildSpatialNodes(environments);

  it('filterSpatialNodesForSearch encontra 208, 714, subjectCode ES-VVS, docente, nextScheduledOccupation e activeChange', () => {
    expect(filterSpatialNodesForSearch(spatialNodes, '   ')).toEqual({
      results: [],
      highlightedCodes: new Set<string>(),
    });

    const by208 = filterSpatialNodesForSearch(spatialNodes, '208');
    expect(by208.results.some((n) => n.code === '208')).toBe(true);
    expect(by208.highlightedCodes).toEqual(new Set(by208.results.map((n) => n.code)));

    const by714 = filterSpatialNodesForSearch(spatialNodes, '714');
    expect(by714.results.map((n) => n.code)).toEqual(['714']);
    expect(by714.highlightedCodes).toEqual(new Set(['714']));

    const bySubjectCode = filterSpatialNodesForSearch(spatialNodes, 'es-vvs');
    expect(bySubjectCode.results.map((n) => n.code)).toEqual(['210']);
    expect(bySubjectCode.highlightedCodes).toEqual(new Set(['210']));

    const byProfessor = filterSpatialNodesForSearch(spatialNodes, 'Rafael Abrantes Silveira');
    expect(byProfessor.highlightedCodes.has('208')).toBe(true);
    expect(byProfessor.highlightedCodes.has('210')).toBe(true);

    const byNext = filterSpatialNodesForSearch(spatialNodes, 'Trabalho de Graduação');
    expect(byNext.results.some((n) => n.code === '102')).toBe(true);
    expect(byNext.highlightedCodes.has('102')).toBe(true);

    const byActiveChange = filterSpatialNodesForSearch(spatialNodes, 'Matheus Farias Coutinho');
    expect(byActiveChange.results.map((n) => n.code)).toEqual(['714']);
    expect(byActiveChange.highlightedCodes).toEqual(new Set(['714']));
  });

  it('resolveStudentSmartGuide resolve HAPPENING_NOW (208 -> 210), UPCOMING_TODAY e null', () => {
    const nowGuide = resolveStudentSmartGuide(environments, '6º Termo A');
    expect(nowGuide).toEqual({
      mode: 'HAPPENING_NOW',
      environment: dto210,
      subjectName: 'Verificação e Validação de Software',
      professorName: 'Rafael Abrantes Silveira',
      startTime: '19:15',
      endTime: '20:55',
      isTransferred: true,
      originRoomCode: '208',
    });

    const upcomingGuide = resolveStudentSmartGuide(environments, '8º Termo');
    expect(upcomingGuide).toEqual({
      mode: 'UPCOMING_TODAY',
      environment: dto102,
      subjectName: 'Trabalho de Graduação',
      professorName: 'Fernanda Lacerda Campos',
      startTime: '21:10',
      endTime: '22:50',
      isTransferred: false,
      originRoomCode: '102',
    });

    const upcomingTransfer = makeEnvDto({
      code: '725',
      name: 'Sala 725',
      nextScheduledOccupation: {
        scheduleId: 'sch-725-next', subjectName: 'Projeto Integrador VI',
        professorName: 'Carlos Alberto Mendes', classGroupName: '2º Termo A',
        startTime: '21:10', endTime: '22:50', isIncomingTransfer: true, originEnvironmentCode: '208',
      },
    });
    expect(resolveStudentSmartGuide([...environments, upcomingTransfer], '2º Termo A')).toMatchObject({
      mode: 'UPCOMING_TODAY', isTransferred: true, originRoomCode: '208',
    });

    expect(resolveStudentSmartGuide(environments, '')).toBeNull();
    expect(resolveStudentSmartGuide(environments, '2º Termo A')).toBeNull();
  });

  it('findStudentTargetRoomCode retorna código da sala efetiva ou null', () => {
    expect(findStudentTargetRoomCode(environments, '6º Termo A')).toBe('210');
    expect(findStudentTargetRoomCode(environments, '8º Termo')).toBe('102');
    expect(findStudentTargetRoomCode(environments, '2º Termo A')).toBeNull();
    expect(findStudentTargetRoomCode(environments, '  ')).toBeNull();
  });
});
