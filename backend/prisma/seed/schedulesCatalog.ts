import { ImpedimentSeverity, OperationalChangeType } from '@prisma/client';
import type {
  SeedClassGroupSchedulePage,
  SeedOperationalTransferScenario,
} from './types';

/** Vigência anual da grade oficial no fuso horário America/Sao_Paulo (-03:00). */
export const SEED_VALID_FROM = '2026-01-01T00:00:00.000-03:00';
export const SEED_VALID_UNTIL = '2026-12-31T23:59:59.999-03:00';

const DOUBLE_SLOT = ['19:15-20:55', '21:10-22:50'] as const;
const FIRST_SLOT = ['19:15-20:55'] as const;
const SECOND_SLOT = ['21:10-22:50'] as const;

/** 9 páginas oficiais da grade horária UNIFIO (61 alocações / 90 slots semanais). */
export const SEED_SCHEDULE_PAGES: readonly SeedClassGroupSchedulePage[] = [
  {
    pageNumber: 1,
    classGroupName: '2º Termo A',
    defaultEnvironmentCode: '709',
    allocations: [
      { dayOfWeek: 1, subjectCode: 'ES-REQ', professorRegistration: 'DOC-2001', slots: DOUBLE_SLOT },
      { dayOfWeek: 2, subjectCode: 'ES-PI2', professorRegistration: 'DOC-2002', slots: DOUBLE_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-LPC', professorRegistration: 'DOC-2003', slots: DOUBLE_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-RDP', professorRegistration: 'DOC-2004', slots: DOUBLE_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-EMP', professorRegistration: 'DOC-2005', slots: FIRST_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-DIR', professorRegistration: 'DOC-2006', slots: SECOND_SLOT },
    ],
  },
  {
    pageNumber: 2,
    classGroupName: '2º Termo B',
    defaultEnvironmentCode: '712',
    allocations: [
      { dayOfWeek: 1, subjectCode: 'ES-LPC', professorRegistration: 'DOC-2003', slots: DOUBLE_SLOT },
      { dayOfWeek: 2, subjectCode: 'ES-REQ', professorRegistration: 'DOC-2001', slots: DOUBLE_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-PI2', professorRegistration: 'DOC-2002', slots: DOUBLE_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-RDP', professorRegistration: 'DOC-2007', slots: DOUBLE_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-EMP', professorRegistration: 'DOC-2005', slots: FIRST_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-DIR', professorRegistration: 'DOC-2006', slots: SECOND_SLOT },
    ],
  },
  {
    pageNumber: 3,
    classGroupName: '2º Termo C',
    defaultEnvironmentCode: '711',
    allocations: [
      { dayOfWeek: 1, subjectCode: 'ES-PI2', professorRegistration: 'DOC-2002', slots: DOUBLE_SLOT },
      { dayOfWeek: 2, subjectCode: 'ES-RDP', professorRegistration: 'DOC-2008', slots: DOUBLE_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-REQ', professorRegistration: 'DOC-2009', slots: DOUBLE_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-LPC', professorRegistration: 'DOC-2003', slots: DOUBLE_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-EMP', professorRegistration: 'DOC-2005', slots: FIRST_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-DIR', professorRegistration: 'DOC-2006', slots: SECOND_SLOT },
    ],
  },
  {
    pageNumber: 4,
    classGroupName: '4º Termo A',
    defaultEnvironmentCode: '104',
    allocations: [
      { dayOfWeek: 1, subjectCode: 'ES-PDW', professorRegistration: 'DOC-2010', slots: DOUBLE_SLOT },
      { dayOfWeek: 2, subjectCode: 'ES-PI4', professorRegistration: 'DOC-2011', slots: DOUBLE_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-ABD', professorRegistration: 'DOC-2012', slots: DOUBLE_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-FRS', professorRegistration: 'DOC-2012', slots: FIRST_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-CAP', professorRegistration: 'DOC-2013', slots: SECOND_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-CAP', professorRegistration: 'DOC-2013', slots: FIRST_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-FRS', professorRegistration: 'DOC-2012', slots: SECOND_SLOT },
    ],
  },
  {
    pageNumber: 5,
    classGroupName: '4º Termo B',
    defaultEnvironmentCode: '730',
    allocations: [
      { dayOfWeek: 1, subjectCode: 'ES-ABD', professorRegistration: 'DOC-2012', slots: DOUBLE_SLOT },
      { dayOfWeek: 2, subjectCode: 'ES-FRS', professorRegistration: 'DOC-2012', slots: FIRST_SLOT },
      { dayOfWeek: 2, subjectCode: 'ES-CAP', professorRegistration: 'DOC-2013', slots: SECOND_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-PDW', professorRegistration: 'DOC-2010', slots: DOUBLE_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-PI4', professorRegistration: 'DOC-2011', slots: DOUBLE_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-CAP', professorRegistration: 'DOC-2013', slots: FIRST_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-FRS', professorRegistration: 'DOC-2012', slots: SECOND_SLOT },
    ],
  },
  {
    pageNumber: 6,
    classGroupName: '4º Termo C',
    defaultEnvironmentCode: '705',
    allocations: [
      { dayOfWeek: 1, subjectCode: 'ES-PI4', professorRegistration: 'DOC-2011', slots: DOUBLE_SLOT },
      { dayOfWeek: 2, subjectCode: 'ES-PDW', professorRegistration: 'DOC-2010', slots: DOUBLE_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-ABD', professorRegistration: 'DOC-2014', slots: DOUBLE_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-CAP', professorRegistration: 'DOC-2013', slots: FIRST_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-FRS', professorRegistration: 'DOC-2012', slots: SECOND_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-CAP', professorRegistration: 'DOC-2013', slots: FIRST_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-FRS', professorRegistration: 'DOC-2012', slots: SECOND_SLOT },
    ],
  },
  {
    pageNumber: 7,
    classGroupName: '6º Termo A',
    defaultEnvironmentCode: '208',
    allocations: [
      { dayOfWeek: 1, subjectCode: 'ES-VVS', professorRegistration: 'DOC-2009', slots: DOUBLE_SLOT },
      { dayOfWeek: 2, subjectCode: 'ES-CCS', professorRegistration: 'DOC-2014', slots: DOUBLE_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-GCE', professorRegistration: 'DOC-2013', slots: FIRST_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-PI6', professorRegistration: 'DOC-2015', slots: SECOND_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-SCD', professorRegistration: 'DOC-2001', slots: FIRST_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-PI6', professorRegistration: 'DOC-2015', slots: SECOND_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-SCD', professorRegistration: 'DOC-2001', slots: FIRST_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-GCE', professorRegistration: 'DOC-2013', slots: SECOND_SLOT },
    ],
  },
  {
    pageNumber: 8,
    classGroupName: '6º Termo B',
    defaultEnvironmentCode: '725',
    allocations: [
      { dayOfWeek: 1, subjectCode: 'ES-CCS', professorRegistration: 'DOC-2014', slots: DOUBLE_SLOT },
      { dayOfWeek: 2, subjectCode: 'ES-VVS', professorRegistration: 'DOC-2009', slots: DOUBLE_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-PI6', professorRegistration: 'DOC-2015', slots: FIRST_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-GCE', professorRegistration: 'DOC-2013', slots: SECOND_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-PI6', professorRegistration: 'DOC-2015', slots: FIRST_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-SCD', professorRegistration: 'DOC-2001', slots: SECOND_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-SCD', professorRegistration: 'DOC-2001', slots: FIRST_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-GCE', professorRegistration: 'DOC-2013', slots: SECOND_SLOT },
    ],
  },
  {
    pageNumber: 9,
    classGroupName: '8º Termo',
    defaultEnvironmentCode: '102',
    allocations: [
      { dayOfWeek: 1, subjectCode: 'ES-TG', professorRegistration: 'DOC-2008', slots: DOUBLE_SLOT },
      { dayOfWeek: 2, subjectCode: 'ES-PI8', professorRegistration: 'DOC-2003', slots: DOUBLE_SLOT },
      { dayOfWeek: 3, subjectCode: 'ES-SDC', professorRegistration: 'DOC-2011', slots: DOUBLE_SLOT },
      { dayOfWeek: 4, subjectCode: 'ES-OPT', professorRegistration: 'DOC-2002', slots: DOUBLE_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-FIL', professorRegistration: 'DOC-2016', slots: FIRST_SLOT },
      { dayOfWeek: 5, subjectCode: 'ES-MET', professorRegistration: 'DOC-2017', slots: SECOND_SLOT },
    ],
  },
];

/** 6. Cenário Operacional Ativo: Sala 208 (6º Termo A) bloqueada -> Transferida para Sala 210. */
export const SEED_ACTIVE_OPERATIONAL_SCENARIO: SeedOperationalTransferScenario = {
  sourceEnvironmentCode: '208',
  destinationEnvironmentCode: '210',
  affectedClassGroupName: '6º Termo A',
  impedimentSeverity: ImpedimentSeverity.BLOCKED,
  changeType: OperationalChangeType.ROOM_TRANSFER,
  reason: 'Manutenção no projetor',
  createdByUserEmail: 'coord.es@unifio.edu.br',
  startsOffsetDays: -7,
  endsOffsetDays: 14,
  shiftStartEnvironmentCode: '709',
  shiftStartDescription:
    '19:15 [Em Aula] Transição Automática: início da grade oficial de Engenharia de Software (Salas 102, 104, 208/210, 705, 709, 711, 712, 725, 730)',
  impedimentAuditDescription:
    '21:05 [Impedido] Registro Manual (Admin): Sala 208 bloqueada temporariamente. Motivo: Manutenção no projetor',
  transferAuditDescription:
    '21:05 [Transferência] Registro Manual (Admin): 208 -> 210 (6º Termo A). Motivo: Manutenção no projetor',
};
