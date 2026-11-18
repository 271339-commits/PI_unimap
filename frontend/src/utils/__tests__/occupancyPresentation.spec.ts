import { describe, expect, it } from 'vitest';
import { STATUS_RING_COLORS } from '../../constants/mapConfig';
import { buildSpatialNodes } from '../../constants/spatial/buildSpatialNodes';
import type { EnvironmentPhysicalStatus, EvaluatedEnvironmentDTO } from '../../types/api';
import {
  STATUS_PRESENTATION_MAP,
  formatOperationalChangeNotice,
  getEnvironmentStatusPresentation,
  resolveFallbackRoomPresentation,
  resolveLiveRoomPresentation,
} from '../occupancyPresentation';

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

describe('occupancyPresentation e independência de campos @deprecated (CA-04)', () => {
  it('resolve os 5 estados em getEnvironmentStatusPresentation e mantém paridade com STATUS_RING_COLORS', () => {
    const expected: Record<EnvironmentPhysicalStatus, { statusLabel: string; hexColor: string; dotClass: string }> = {
      FREE: { statusLabel: 'Livre', hexColor: '#22c55e', dotClass: 'bg-emerald-400' },
      OCCUPIED: { statusLabel: 'Ocupado', hexColor: '#3b82f6', dotClass: 'bg-sky-400' },
      BLOCKED: { statusLabel: 'Impedido', hexColor: '#eab308', dotClass: 'bg-amber-400' },
      UNUSABLE: { statusLabel: 'Inutilizável', hexColor: '#ef4444', dotClass: 'bg-red-500' },
      INACTIVE: { statusLabel: 'Inativo', hexColor: '#6b7280', dotClass: 'bg-slate-500' },
    };

    for (const [status, style] of Object.entries(expected) as Array<[EnvironmentPhysicalStatus, (typeof expected)['FREE']]>) {
      expect(getEnvironmentStatusPresentation(status)).toEqual(style);
      expect(STATUS_PRESENTATION_MAP[status]).toEqual(style);
      expect(STATUS_RING_COLORS[status]).toBe(style.hexColor);
    }

    expect(getEnvironmentStatusPresentation('UNKNOWN' as EnvironmentPhysicalStatus)).toEqual(expected.INACTIVE);
  });

  it('formata avisos operacionais de ROOM_TRANSFER (208 -> 210) e CANCELLATION sem depender de campos legados', () => {
    expect(formatOperationalChangeNotice({
      type: 'ROOM_TRANSFER', originEnvironmentCode: '208',
      destinationEnvironmentCode: '210', reason: 'Manutenção no projetor',
    })).toBe('Aula transferida da sala 208 para a sala 210. Motivo: Manutenção no projetor');

    expect(formatOperationalChangeNotice({
      type: 'CANCELLATION', originEnvironmentCode: '208',
      destinationEnvironmentCode: null, reason: 'Interdição preventiva do laboratório',
    })).toBe('Aula cancelada na sala 208. Motivo: Interdição preventiva do laboratório');

    expect(formatOperationalChangeNotice({
      type: 'ROOM_TRANSFER', originEnvironmentCode: '713',
      destinationEnvironmentCode: null, reason: 'Sem sala destino informada',
    })).toBe('Aula cancelada na sala 713. Motivo: Sem sala destino informada');
  });

  it('resolveLiveRoomPresentation e resolveFallbackRoomPresentation cobrem todos os cenários operacionais', () => {
    const occupied210 = makeEnvDto({
      code: '210', name: 'Sala de Aula 210 | Central 02', status: 'OCCUPIED', precedenceLevel: 4,
      currentOccupation: {
        scheduleId: 'sch-208', lessonId: 'lsn-vvs', subjectCode: 'ES-VVS',
        subjectName: 'Verificação e Validação de Software', professorId: 'prof-rafael',
        professorName: 'Rafael Abrantes Silveira', classGroupId: 'cg-6a', classGroupName: '6º Termo A',
        courseName: 'Engenharia de Software', semester: 6, shift: 'NOTURNO', dayOfWeek: 1,
        startTime: '19:15', endTime: '20:55', originEnvironmentCode: '208',
        originEnvironmentName: 'Sala 208', currentEnvironmentCode: '210',
        currentEnvironmentName: 'Sala 210', isTransferred: true,
      },
    });
    expect(resolveLiveRoomPresentation(occupied210)).toEqual({
      subjectName: 'Verificação e Validação de Software', professorName: 'Rafael Abrantes Silveira',
      classGroupName: '6º Termo A', scheduleLabel: '19:15 - 20:55',
    });

    const unusable713 = makeEnvDto({
      code: '713', name: 'Lab. Inf. 713 | Central 07', status: 'UNUSABLE', precedenceLevel: 2,
      activeImpediment: {
        id: 'imp-713', severity: 'UNUSABLE', reason: 'Falha elétrica no quadro',
        startsAt: '2026-11-18T19:00:00-03:00', endsAt: null, createdByName: 'Coordenação ES',
      },
    });
    expect(resolveLiveRoomPresentation(unusable713)).toEqual({
      subjectName: 'Impedido: Falha elétrica no quadro', professorName: 'Coordenação / Manutenção',
      classGroupName: 'Impedido', scheduleLabel: 'Temporariamente indisponível',
    });

    const freeWithNext = makeEnvDto({
      code: '102', name: 'Sala 102',
      nextScheduledOccupation: {
        scheduleId: 'sch-102', subjectName: 'Trabalho de Graduação', professorName: 'Fernanda Lacerda Campos',
        classGroupName: '8º Termo', startTime: '21:10', endTime: '22:50', isIncomingTransfer: false,
      },
    });
    expect(resolveLiveRoomPresentation(freeWithNext)).toEqual({
      subjectName: 'Livre agora • Próx: Trabalho de Graduação', professorName: 'Fernanda Lacerda Campos',
      classGroupName: '8º Termo', scheduleLabel: 'Próxima às 21:10',
    });

    expect(resolveLiveRoomPresentation(makeEnvDto({ code: '305', name: 'Sala 305' }))).toEqual({
      subjectName: 'Ambiente Livre no Horário Atual', professorName: '—',
      classGroupName: 'Disponível', scheduleLabel: 'Livre neste turno',
    });

    expect(resolveFallbackRoomPresentation({
      fallbackStatus: 'FREE', fallbackSubject: 'Ambiente Livre no Horário Atual',
      fallbackTeacher: '—', fallbackClassGroup: 'Disponível', fallbackSchedule: 'Livre neste turno',
    })).toEqual({
      statusLabel: 'Livre', hexColor: '#22c55e', dotClass: 'bg-emerald-400',
      subjectName: 'Ambiente Livre no Horário Atual', professorName: '—',
      classGroupName: 'Disponível', scheduleLabel: 'Livre neste turno',
    });

    expect(resolveFallbackRoomPresentation({
      fallbackStatus: 'OCCUPIED', fallbackSubject: 'Atendimento Discente',
      fallbackTeacher: 'Secretaria Acadêmica', fallbackClassGroup: 'Campus UNIFIO', fallbackSchedule: '19:00 - 22:30',
    })).toEqual({
      statusLabel: 'Ocupado', hexColor: '#3b82f6', dotClass: 'bg-sky-400',
      subjectName: 'Atendimento Discente', professorName: 'Secretaria Acadêmica',
      classGroupName: 'Campus UNIFIO', scheduleLabel: '19:00 - 22:30',
    });
  });

  it('buildSpatialNodes ignora propriedades @deprecated eventualmente presentes em runtime no JSON do servidor', () => {
    const runtimePayload208 = {
      ...makeEnvDto({
        code: '208', name: 'Sala de Aula 208 | Central 02', status: 'BLOCKED', precedenceLevel: 3,
        activeImpediment: { id: 'imp-208', severity: 'BLOCKED', reason: 'Manutenção no projetor', startsAt: '2026-11-18T19:00:00-03:00', endsAt: null, createdByName: 'Coordenação' },
        activeChange: {
          id: 'chg-208', scheduleId: 'sch-208', type: 'ROOM_TRANSFER', direction: 'OUTGOING_TRANSFER',
          reason: 'Manutenção no projetor', originEnvironmentCode: '208', originEnvironmentName: 'Sala 208',
          destinationEnvironmentCode: '210', destinationEnvironmentName: 'Sala 210',
          subjectName: 'Verificação e Validação de Software', professorName: 'Rafael Abrantes Silveira',
          classGroupName: '6º Termo A', startTime: '19:15', endTime: '20:55',
          startsAt: '2026-11-18T19:00:00-03:00', endsAt: '2026-11-18T23:00:00-03:00',
          formattedNotice: 'AVISO LEGADO QUE DEVE SER IGNORADO',
        } as unknown as EvaluatedEnvironmentDTO['activeChange'],
      }),
      statusLabel: 'RÓTULO LEGADO ERRADO', hexColor: '#000000', visualColor: 'gray',
    } as unknown as EvaluatedEnvironmentDTO;

    const runtimePayload714 = {
      ...makeEnvDto({
        code: '714', name: 'Sala Nova 714 | Central 07', status: 'OCCUPIED', precedenceLevel: 5,
        block: { id: 'blk-7', code: '7', name: 'Bloco 7 - Central 07' },
        floor: { id: 'flr-7-1', level: 1, name: '1º Andar (Central 07)' },
      }),
      statusLabel: 'LEGADO INATIVO', hexColor: '#111111', visualColor: 'red',
    } as unknown as EvaluatedEnvironmentDTO;

    const nodes = buildSpatialNodes([runtimePayload208, runtimePayload714]);
    const node208 = nodes.find((n) => n.code === '208')!;
    const node714 = nodes.find((n) => n.code === '714')!;

    expect(node208.statusLabel).toBe('Impedido');
    expect(node208.hexColor).toBe('#eab308');
    expect(node714.statusLabel).toBe('Ocupado');
    expect(node714.hexColor).toBe('#3b82f6');
    expect(formatOperationalChangeNotice(node208.evaluatedEnv!.activeChange!)).toBe(
      'Aula transferida da sala 208 para a sala 210. Motivo: Manutenção no projetor'
    );
  });
});
