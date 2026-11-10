import { EvaluatedEnvironmentDTO } from '../types/api';

export interface SpatialLandmarkInfo {
  id: string;
  code: string;
  shortLabel: string;
  name: string;
  blockName: string;
  blockFilterKey: string;
  sector: string;
  floorName: string;
  isAcademicBackendRoom: boolean;
  status: 'FREE' | 'OCCUPIED' | 'BLOCKED' | 'INACTIVE' | 'UNUSABLE';
  statusLabel: string;
  hexColor: string;
  subjectName: string;
  professorName: string;
  classGroupName: string;
  scheduleLabel: string;
  capacityLabel: string;
  walkTime: string;
  routeWaypoints: Array<[number, number]>;
  blockOrigin: [number, number, number];
  localCenter: [number, number];
  targetX: number;
  targetY: number;
  evaluatedEnv?: EvaluatedEnvironmentDTO;
}

export interface RawSpatialRoomDef {
  code: string;
  shortLabel: string;
  fallbackName: string;
  blockName: string;
  blockFilterKey: string;
  sector: string;
  fallbackFloor: string;
  isAcademicBackendRoom: boolean;
  fallbackStatus: 'FREE' | 'OCCUPIED';
  fallbackSubject: string;
  fallbackTeacher: string;
  fallbackClassGroup: string;
  fallbackSchedule: string;
  fallbackCapacity: string;
  blockOrigin: [number, number, number];
  localCenter: [number, number];
  walkTime: string;
  routeWaypoints: Array<[number, number]>;
}

// Converte coordenadas locais de uma bolinha dentro de um bloco rotacionado para coordenadas globais do SVG
export function toWorldCoords(
  blockX: number,
  blockY: number,
  deg: number,
  localX: number,
  localY: number
): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    x: Math.round(blockX + (localX * cos - localY * sin)),
    y: Math.round(blockY + (localX * sin + localY * cos)),
  };
}

export const RAW_SPATIAL_DEFINITIONS: RawSpatialRoomDef[] = [
  // =====================================================
  // BLOCO 1 (Central 01 - Leste/Nordeste) -> Salas 102, 104 e Secretaria
  // =====================================================
  {
    code: '102',
    shortLabel: '102',
    fallbackName: 'Sala de Aula 102',
    blockName: 'Bloco 1 (Central 01)',
    blockFilterKey: 'Bloco 1',
    sector: 'Central 01 • Térreo',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: true,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Qualidade de Software / Gestão de Projetos',
    fallbackTeacher: 'Docente Eng. Software',
    fallbackClassGroup: '8º Termo',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '50 lugares',
    blockOrigin: [1435, 625, -32],
    localCenter: [-76, -12],
    walkTime: '~2 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1315, 675],
    ],
  },
  {
    code: '104',
    shortLabel: '104',
    fallbackName: 'Lab. de Informática 104',
    blockName: 'Bloco 1 (Central 01)',
    blockFilterKey: 'Bloco 1',
    sector: 'Central 01 • Térreo',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: true,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Programação Orientada a Objetos / Estrutura de Dados',
    fallbackTeacher: 'Prof. Roberto Teixeira / Prof. Daniel Cavalcanti',
    fallbackClassGroup: '4º Termo A',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '40 computadores',
    blockOrigin: [1435, 625, -32],
    localCenter: [0, 22],
    walkTime: '~2 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1315, 675],
    ],
  },
  {
    code: 'b1-sec',
    shortLabel: 'SEC',
    fallbackName: 'Secretaria & Central do Aluno',
    blockName: 'Bloco 1 (Central 01)',
    blockFilterKey: 'Bloco 1',
    sector: 'Ala Leste • Atendimento Geral',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'FREE',
    fallbackSubject: 'Atendimento Acadêmico, Matrículas e Financeiro',
    fallbackTeacher: 'Equipe Administrativa UNIFIO',
    fallbackClassGroup: 'Atendimento',
    fallbackSchedule: '08:00 - 22:00',
    fallbackCapacity: 'Atendimento ativo',
    blockOrigin: [1435, 625, -32],
    localCenter: [76, -12],
    walkTime: '~2 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1315, 675],
    ],
  },

  // =====================================================
  // BLOCO 2 (Central 02 - Norte/Nordeste) -> Salas 208 e 210
  // Dispostas como bolinhas alternadas (esquerda/direita) igual ao esboço!
  // =====================================================
  {
    code: '208',
    shortLabel: '208',
    fallbackName: 'Sala de Aula 208',
    blockName: 'Bloco 2 (Central 02)',
    blockFilterKey: 'Bloco 2',
    sector: 'Central 02 • Térreo',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: true,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Prática Integradora Desenv. de Apps II',
    fallbackTeacher: 'Prof. Carlos Alberto Mendes',
    fallbackClassGroup: '6º Termo A',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '48 lugares',
    blockOrigin: [1240, 455, 12],
    localCenter: [-28, -58],
    walkTime: '~3 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1205, 595],
    ],
  },
  {
    code: '210',
    shortLabel: '210',
    fallbackName: 'Sala de Aula 210',
    blockName: 'Bloco 2 (Central 02)',
    blockFilterKey: 'Bloco 2',
    sector: 'Central 02 • Térreo',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: true,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Sala de Contingência / Transferência Operacional',
    fallbackTeacher: 'Coordenação Eng. de Software',
    fallbackClassGroup: '6º Termo A',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '50 lugares',
    blockOrigin: [1240, 455, 12],
    localCenter: [28, 36],
    walkTime: '~3 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1205, 595],
    ],
  },

  // =====================================================
  // BLOCO 3 (Central 03 - Noroeste) -> Anfiteatro, Sala 305 e Apoio
  // =====================================================
  {
    code: 'b3-anfiteatro',
    shortLabel: 'ANF',
    fallbackName: 'Anfiteatro do Bloco 3',
    blockName: 'Bloco 3 (Central 03)',
    blockFilterKey: 'Bloco 3',
    sector: 'Anexo Superior Noroeste',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Eventos Acadêmicos & Palestras UNIFIO',
    fallbackTeacher: 'Comissão Organizadora UNIFIO',
    fallbackClassGroup: 'Comunidade Acadêmica',
    fallbackSchedule: '19:15 - 22:30',
    fallbackCapacity: '160 lugares',
    blockOrigin: [1005, 515, -35],
    localCenter: [0, -172],
    walkTime: '~4 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1070, 635],
    ],
  },
  {
    code: '305',
    shortLabel: '305',
    fallbackName: 'Sala Multiuso 305',
    blockName: 'Bloco 3 (Central 03)',
    blockFilterKey: 'Bloco 3',
    sector: 'Central 03 • Térreo',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: true,
    fallbackStatus: 'FREE',
    fallbackSubject: 'Ambiente Livre para Alocação / Metodologias Ativas',
    fallbackTeacher: '—',
    fallbackClassGroup: 'Livre',
    fallbackSchedule: 'Disponível no turno atual',
    fallbackCapacity: '55 lugares',
    blockOrigin: [1005, 515, -35],
    localCenter: [-26, -48],
    walkTime: '~3 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1070, 635],
    ],
  },
  {
    code: 'b3-apoio',
    shortLabel: '302',
    fallbackName: 'Sala 302 • Apoio Bloco 3',
    blockName: 'Bloco 3 (Central 03)',
    blockFilterKey: 'Bloco 3',
    sector: 'Setor Noroeste',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'FREE',
    fallbackSubject: 'Apoio Docente e Atendimento Pedagógico',
    fallbackTeacher: 'Equipe Pedagógica UNIFIO',
    fallbackClassGroup: 'Institucional',
    fallbackSchedule: '18:30 - 22:50',
    fallbackCapacity: '45 lugares',
    blockOrigin: [1005, 515, -35],
    localCenter: [26, 44],
    walkTime: '~3 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1070, 635],
    ],
  },

  // =====================================================
  // BLOCOS DE CONTEXTO DO CAMPUS (4, 5, 6, LASP, GIOVANELLI)
  // =====================================================
  {
    code: 'b4-biblio',
    shortLabel: 'BIB',
    fallbackName: 'Biblioteca Central UNIFIO',
    blockName: 'Bloco 4',
    blockFilterKey: 'Bloco 4',
    sector: 'Setor Oeste • Acervo & Estudo',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'FREE',
    fallbackSubject: 'Acervo Geral (81 mil volumes) e Cabines de Estudo',
    fallbackTeacher: 'Bibliotecária Responsável',
    fallbackClassGroup: 'Todos os Cursos',
    fallbackSchedule: 'Aberta até 22:30',
    fallbackCapacity: 'Mesas e cabines livres',
    blockOrigin: [860, 725, 11],
    localCenter: [-56, -8],
    walkTime: '~4 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1005, 740],
    ],
  },
  {
    code: 'b4-402',
    shortLabel: '402',
    fallbackName: 'Sala 402 (Bloco 4)',
    blockName: 'Bloco 4',
    blockFilterKey: 'Bloco 4',
    sector: 'Setor Oeste • Graduação',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Licenciaturas & Humanidades',
    fallbackTeacher: 'Docentes UNIFIO',
    fallbackClassGroup: 'Graduação',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '45 lugares',
    blockOrigin: [860, 725, 11],
    localCenter: [56, 16],
    walkTime: '~3 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1005, 740],
    ],
  },
  {
    code: 'b5-lab',
    shortLabel: '501',
    fallbackName: 'Lab. Engenharias (Bloco 5)',
    blockName: 'Bloco 5',
    blockFilterKey: 'Bloco 5',
    sector: 'Setor Sudoeste • Engenharias',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Física Experimental, Elétrica & Hidráulica',
    fallbackTeacher: 'Coordenação de Engenharias',
    fallbackClassGroup: 'Engenharias',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '30 bancadas',
    blockOrigin: [895, 985, -33],
    localCenter: [-56, -8],
    walkTime: '~3 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1005, 915],
    ],
  },
  {
    code: 'b5-502',
    shortLabel: '502',
    fallbackName: 'Sala 502 (Bloco 5)',
    blockName: 'Bloco 5',
    blockFilterKey: 'Bloco 5',
    sector: 'Setor Sudoeste • Exatas',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'FREE',
    fallbackSubject: 'Sala Teórica • Ciclo Básico de Exatas',
    fallbackTeacher: '—',
    fallbackClassGroup: 'Livre',
    fallbackSchedule: 'Disponível',
    fallbackCapacity: '50 lugares',
    blockOrigin: [895, 985, -33],
    localCenter: [56, 16],
    walkTime: '~3 min',
    routeWaypoints: [
      [1465, 1170],
      [1362, 1030],
      [1245, 875],
      [1150, 730],
      [1005, 915],
    ],
  },
  {
    code: 'giovanelli',
    shortLabel: 'CANT',
    fallbackName: 'Giovanelli Express • Cantina',
    blockName: 'Convivência',
    blockFilterKey: 'Convivência',
    sector: 'Anel Viário Sudoeste (Ao lado do Bloco 5)',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'FREE',
    fallbackSubject: 'Praça de Alimentação, Lanches e Cafeteria',
    fallbackTeacher: 'Atendimento Giovanelli Express',
    fallbackClassGroup: 'Convivência',
    fallbackSchedule: 'Aberto no intervalo (20:55 - 21:10) e aulas',
    fallbackCapacity: 'Mesas disponíveis',
    blockOrigin: [650, 995, -20],
    localCenter: [0, 8],
    walkTime: '~4 min (via Anel Sul)',
    routeWaypoints: [
      [1465, 1170],
      [1310, 1225],
      [1150, 1250],
      [970, 1215],
      [810, 1095],
      [690, 1015],
    ],
  },
  {
    code: 'b6-odonto',
    shortLabel: '601',
    fallbackName: 'Clínica Odontológica & Saúde',
    blockName: 'Bloco 6',
    blockFilterKey: 'Bloco 6',
    sector: 'Setor Sudoeste Externo • Saúde',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Clínica Integrada e Diagnóstico por Imagem',
    fallbackTeacher: 'Coordenação de Odontologia UNIFIO',
    fallbackClassGroup: 'Odontologia',
    fallbackSchedule: '19:00 - 22:30',
    fallbackCapacity: '30 boxes clínicos',
    blockOrigin: [465, 1245, -35],
    localCenter: [-64, -8],
    walkTime: '~6 min (via Av. Bloco 6)',
    routeWaypoints: [
      [1465, 1170],
      [1310, 1225],
      [1150, 1250],
      [970, 1215],
      [805, 1085],
      [535, 1275],
    ],
  },
  {
    code: 'b6-602',
    shortLabel: '602',
    fallbackName: 'Sala 602 • Saúde (Bloco 6)',
    blockName: 'Bloco 6',
    blockFilterKey: 'Bloco 6',
    sector: 'Setor Sudoeste Externo • Saúde',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'FREE',
    fallbackSubject: 'Biomedicina, Enfermagem & Farmácia',
    fallbackTeacher: '—',
    fallbackClassGroup: 'Saúde',
    fallbackSchedule: 'Livre no momento',
    fallbackCapacity: '45 lugares',
    blockOrigin: [465, 1245, -35],
    localCenter: [64, 16],
    walkTime: '~6 min (via Av. Bloco 6)',
    routeWaypoints: [
      [1465, 1170],
      [1310, 1225],
      [1150, 1250],
      [970, 1215],
      [805, 1085],
      [580, 1240],
    ],
  },
  {
    code: 'lasp',
    shortLabel: 'LASP',
    fallbackName: 'LASP • Laboratório de Solos',
    blockName: 'LASP',
    blockFilterKey: 'LASP',
    sector: 'Anel Viário Noroeste',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: false,
    fallbackStatus: 'FREE',
    fallbackSubject: 'Laboratório de Análises de Solos e Plantas',
    fallbackTeacher: 'Equipe Técnica LASP',
    fallbackClassGroup: 'Pesquisa',
    fallbackSchedule: '08:00 - 18:00 / Pesquisa',
    fallbackCapacity: 'Bancadas técnicas',
    blockOrigin: [830, 265, 0],
    localCenter: [0, 8],
    walkTime: '~5 min (via Anel Viário)',
    routeWaypoints: [
      [1465, 1170],
      [1595, 985],
      [1655, 750],
      [1595, 515],
      [1440, 340],
      [1220, 250],
      [1000, 270],
      [860, 315],
    ],
  },

  // =====================================================
  // BLOCO 7 (Central 07 - Externo Norte) -> 7 Bolinhas Oficiais Eng. Software
  // 705 (Térreo), 709 (Térreo), 711 (1º And), 712 (1º And), 713 (1º And), 725 (2º And), 730 (3º And)
  // =====================================================
  {
    code: '705',
    shortLabel: '705',
    fallbackName: 'Lab. Didático 705',
    blockName: 'Bloco 7 (Central 07)',
    blockFilterKey: 'Bloco 7',
    sector: 'Central 07 • Térreo',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: true,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Engenharia de Software (4º Termo C)',
    fallbackTeacher: 'Docente Eng. Software',
    fallbackClassGroup: '4º Termo C',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '40 lugares',
    blockOrigin: [1275, 125, 10],
    localCenter: [-135, -18],
    walkTime: '~5 min (via Anel Leste/Norte)',
    routeWaypoints: [
      [1465, 1170],
      [1595, 985],
      [1655, 750],
      [1595, 515],
      [1440, 340],
      [1265, 250],
      [1140, 160],
    ],
  },
  {
    code: '709',
    shortLabel: '709',
    fallbackName: 'Lab. de Informática 709',
    blockName: 'Bloco 7 (Central 07)',
    blockFilterKey: 'Bloco 7',
    sector: 'Central 07 • Térreo',
    fallbackFloor: 'Térreo',
    isAcademicBackendRoom: true,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Engenharia de Software (2º Termo A)',
    fallbackTeacher: 'Docente Eng. Software',
    fallbackClassGroup: '2º Termo A',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '40 computadores',
    blockOrigin: [1275, 125, 10],
    localCenter: [-45, -18],
    walkTime: '~5 min (via Anel Leste/Norte)',
    routeWaypoints: [
      [1465, 1170],
      [1595, 985],
      [1655, 750],
      [1595, 515],
      [1440, 340],
      [1265, 250],
      [1215, 165],
    ],
  },
  {
    code: '711',
    shortLabel: '711',
    fallbackName: 'Lab. de Informática 711',
    blockName: 'Bloco 7 (Central 07)',
    blockFilterKey: 'Bloco 7',
    sector: 'Central 07 • 1º Andar',
    fallbackFloor: '1º Andar',
    isAcademicBackendRoom: true,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Engenharia de Software (2º Termo C)',
    fallbackTeacher: 'Docente Eng. Software',
    fallbackClassGroup: '2º Termo C',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '40 computadores',
    blockOrigin: [1275, 125, 10],
    localCenter: [45, -18],
    walkTime: '~5 min (via Anel Leste/Norte)',
    routeWaypoints: [
      [1465, 1170],
      [1595, 985],
      [1655, 750],
      [1595, 515],
      [1440, 340],
      [1265, 250],
      [1330, 175],
    ],
  },
  {
    code: '712',
    shortLabel: '712',
    fallbackName: 'Lab. de Informática 712',
    blockName: 'Bloco 7 (Central 07)',
    blockFilterKey: 'Bloco 7',
    sector: 'Central 07 • 1º Andar',
    fallbackFloor: '1º Andar',
    isAcademicBackendRoom: true,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Engenharia de Software (2º Termo B)',
    fallbackTeacher: 'Docente Eng. Software',
    fallbackClassGroup: '2º Termo B',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '40 computadores',
    blockOrigin: [1275, 125, 10],
    localCenter: [135, -18],
    walkTime: '~5 min (via Anel Leste/Norte)',
    routeWaypoints: [
      [1465, 1170],
      [1595, 985],
      [1655, 750],
      [1595, 515],
      [1440, 340],
      [1265, 250],
      [1440, 185],
    ],
  },
  {
    code: '713',
    shortLabel: '713',
    fallbackName: 'Lab. de Informática 713',
    blockName: 'Bloco 7 (Central 07)',
    blockFilterKey: 'Bloco 7',
    sector: 'Central 07 • 1º Andar',
    fallbackFloor: '1º Andar',
    isAcademicBackendRoom: true,
    fallbackStatus: 'FREE',
    fallbackSubject: 'Laboratório Reserva p/ Práticas e Reposição',
    fallbackTeacher: 'Monitoria de TI UNIFIO',
    fallbackClassGroup: 'Livre',
    fallbackSchedule: 'Livre no turno atual',
    fallbackCapacity: '36 computadores',
    blockOrigin: [1275, 125, 10],
    localCenter: [-95, 42],
    walkTime: '~5 min (via Anel Leste/Norte)',
    routeWaypoints: [
      [1465, 1170],
      [1595, 985],
      [1655, 750],
      [1595, 515],
      [1440, 340],
      [1265, 250],
      [1150, 210],
    ],
  },
  {
    code: '725',
    shortLabel: '725',
    fallbackName: 'Sala de Aula 725',
    blockName: 'Bloco 7 (Central 07)',
    blockFilterKey: 'Bloco 7',
    sector: 'Central 07 • 2º Andar',
    fallbackFloor: '2º Andar',
    isAcademicBackendRoom: true,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Engenharia de Software (6º Termo B)',
    fallbackTeacher: 'Docente Eng. Software',
    fallbackClassGroup: '6º Termo B',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '48 lugares',
    blockOrigin: [1275, 125, 10],
    localCenter: [0, 42],
    walkTime: '~5 min (via Anel Leste/Norte)',
    routeWaypoints: [
      [1465, 1170],
      [1595, 985],
      [1655, 750],
      [1595, 515],
      [1440, 340],
      [1265, 250],
      [1275, 215],
    ],
  },
  {
    code: '730',
    shortLabel: '730',
    fallbackName: 'Lab. de Informática 730',
    blockName: 'Bloco 7 (Central 07)',
    blockFilterKey: 'Bloco 7',
    sector: 'Central 07 • 3º Andar',
    fallbackFloor: '3º Andar',
    isAcademicBackendRoom: true,
    fallbackStatus: 'OCCUPIED',
    fallbackSubject: 'Engenharia de Software (4º Termo B)',
    fallbackTeacher: 'Docente Eng. Software',
    fallbackClassGroup: '4º Termo B',
    fallbackSchedule: '19:15 - 22:50',
    fallbackCapacity: '40 computadores',
    blockOrigin: [1275, 125, 10],
    localCenter: [95, 42],
    walkTime: '~5 min (via Anel Leste/Norte)',
    routeWaypoints: [
      [1465, 1170],
      [1595, 985],
      [1655, 750],
      [1595, 515],
      [1440, 340],
      [1265, 250],
      [1410, 220],
    ],
  },
];

export function buildSpatialNodes(
  environments: EvaluatedEnvironmentDTO[]
): SpatialLandmarkInfo[] {
  const envByCode = new Map<string, EvaluatedEnvironmentDTO>();
  for (const env of environments) {
    envByCode.set(env.code, env);
  }

  return RAW_SPATIAL_DEFINITIONS.map((def) => {
    const [bx, by, deg] = def.blockOrigin;
    const [lx, ly] = def.localCenter;
    const world = toWorldCoords(bx, by, deg, lx, ly);

    const liveEnv = envByCode.get(def.code);

    if (liveEnv) {
      const occ = liveEnv.currentOccupation;
      const imp = liveEnv.activeImpediment;
      const chg = liveEnv.activeChange;
      const next = liveEnv.nextScheduledOccupation;

      let subjectName = 'Ambiente Livre no Horário Atual';
      let professorName = '—';
      let classGroupName = 'Disponível';
      let scheduleLabel = 'Livre neste turno';

      if (occ) {
        subjectName = occ.subjectName;
        professorName = occ.professorName;
        classGroupName = occ.classGroupName;
        scheduleLabel = `${occ.startTime} - ${occ.endTime}`;
      } else if (imp) {
        subjectName =
          chg && chg.destinationEnvironmentCode
            ? `Transferida p/ Sala ${chg.destinationEnvironmentCode}: ${chg.subjectName}`
            : `Impedido: ${imp.reason}`;
        professorName = chg ? chg.professorName : 'Coordenação / Manutenção';
        classGroupName = chg ? chg.classGroupName : 'Impedido';
        scheduleLabel =
          chg && chg.destinationEnvironmentCode
            ? `${chg.startTime} - ${chg.endTime} (➔ Sala ${chg.destinationEnvironmentCode})`
            : 'Temporariamente indisponível';
      } else if (next) {
        subjectName = `Livre agora • Próx: ${next.subjectName}`;
        professorName = next.professorName;
        classGroupName = next.classGroupName;
        scheduleLabel = `Próxima às ${next.startTime}`;
      }

      return {
        id: liveEnv.id,
        code: def.code,
        shortLabel: def.shortLabel,
        name: liveEnv.name,
        blockName: liveEnv.block.name,
        blockFilterKey: def.blockFilterKey,
        sector: `${liveEnv.block.name} • ${liveEnv.floor.name}`,
        floorName: liveEnv.floor.name,
        isAcademicBackendRoom: true,
        status: liveEnv.status,
        statusLabel: liveEnv.statusLabel,
        hexColor: liveEnv.hexColor,
        subjectName,
        professorName,
        classGroupName,
        scheduleLabel,
        capacityLabel: `${liveEnv.capacity} lugares`,
        walkTime: def.walkTime,
        routeWaypoints: def.routeWaypoints,
        blockOrigin: def.blockOrigin,
        localCenter: def.localCenter,
        targetX: world.x,
        targetY: world.y,
        evaluatedEnv: liveEnv,
      };
    }

    const isOccupied = def.fallbackStatus === 'OCCUPIED';
    return {
      id: def.code,
      code: def.code,
      shortLabel: def.shortLabel,
      name: def.fallbackName,
      blockName: def.blockName,
      blockFilterKey: def.blockFilterKey,
      sector: def.sector,
      floorName: def.fallbackFloor,
      isAcademicBackendRoom: def.isAcademicBackendRoom,
      status: def.fallbackStatus,
      statusLabel: isOccupied ? 'Em Atividade' : 'Disponível',
      hexColor: isOccupied ? '#3b82f6' : '#22c55e',
      subjectName: def.fallbackSubject,
      professorName: def.fallbackTeacher,
      classGroupName: def.fallbackClassGroup,
      scheduleLabel: def.fallbackSchedule,
      capacityLabel: def.fallbackCapacity,
      walkTime: def.walkTime,
      routeWaypoints: def.routeWaypoints,
      blockOrigin: def.blockOrigin,
      localCenter: def.localCenter,
      targetX: world.x,
      targetY: world.y,
    };
  });
}

