import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Clock,
  GraduationCap,
  Layers,
  User,
  Users,
} from 'lucide-react';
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

export interface CampusMap2DHandle {
  focusNode: (codeOrId: string) => void;
  recenterCampus: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  traceRouteToNode: (codeOrId: string) => void;
  clearRoute: () => void;
}

interface CampusMap2DProps {
  environments: EvaluatedEnvironmentDTO[];
  selectedRoomCode: string | null;
  onSelectRoom: (codeOrId: string, node: SpatialLandmarkInfo) => void;
  studentTargetRoomCode?: string | null;
  activeFilter: string;
  highlightedSearchCodes?: Set<string>;
  activeRouteTargetCode: string | null;
}

interface RawSpatialRoomDef {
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

export const CampusMap2D = React.forwardRef<
  CampusMap2DHandle,
  CampusMap2DProps
>(
  (
    {
      environments,
      selectedRoomCode,
      onSelectRoom,
      studentTargetRoomCode,
      activeFilter,
      highlightedSearchCodes,
      activeRouteTargetCode,
    },
    ref
  ) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const viewportRef = useRef<SVGGElement | null>(null);

    const transformRef = useRef({
      scale: 0.72,
      translateX: 0,
      translateY: 0,
      isDragging: false,
      dragMoved: false,
      startX: 0,
      startY: 0,
      initialPinchDistance: null as number | null,
      initialScale: 0.72,
    });

    const [hoveredInfo, setHoveredInfo] = useState<{
      code: string;
      screenX: number;
      screenY: number;
    } | null>(null);

    const spatialNodes = useMemo(
      () => buildSpatialNodes(environments),
      [environments]
    );

    const nodeByCode = useMemo(() => {
      const m = new Map<string, SpatialLandmarkInfo>();
      for (const n of spatialNodes) {
        m.set(n.code, n);
      }
      return m;
    }, [spatialNodes]);

    const applyTransform = useCallback((smooth = false) => {
      const vp = viewportRef.current;
      if (!vp) return;
      if (smooth) {
        vp.classList.add('smooth-transition');
      } else {
        vp.classList.remove('smooth-transition');
      }
      const { translateX, translateY, scale } = transformRef.current;
      vp.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
    }, []);

    const recenterCampus = useCallback(() => {
      const screenW = window.innerWidth;
      const screenH = window.innerHeight;
      const scale = screenW < 768 ? 0.46 : 0.72;
      transformRef.current.scale = scale;
      // Centraliza no Pátio Central da UNIFIO (1140, 680)
      transformRef.current.translateX = screenW / 2 - 1140 * scale;
      transformRef.current.translateY = screenH / 2 - 680 * scale;
      applyTransform(true);
    }, [applyTransform]);

    const focusNode = useCallback(
      (codeOrId: string) => {
        const node = nodeByCode.get(codeOrId);
        if (!node) return;
        const screenW = window.innerWidth;
        const screenH = window.innerHeight;
        const scale = screenW < 768 ? 1.15 : 1.38;
        const verticalOffset = screenW < 768 ? screenH * 0.14 : 0;

        transformRef.current.scale = scale;
        transformRef.current.translateX = screenW / 2 - node.targetX * scale;
        transformRef.current.translateY =
          screenH / 2 - node.targetY * scale - verticalOffset;
        applyTransform(true);
      },
      [nodeByCode, applyTransform]
    );

    const zoomByFactor = useCallback(
      (
        factor: number,
        clientX = window.innerWidth / 2,
        clientY = window.innerHeight / 2,
        smooth = true
      ) => {
        const container = containerRef.current;
        if (!container) return;
        const minScale = 0.32;
        const maxScale = 2.6;
        const currentScale = transformRef.current.scale;
        const newScale = Math.min(
          Math.max(currentScale * factor, minScale),
          maxScale
        );
        if (newScale === currentScale) return;

        const rect = container.getBoundingClientRect();
        const mouseX = clientX - rect.left;
        const mouseY = clientY - rect.top;

        transformRef.current.translateX =
          mouseX -
          (mouseX - transformRef.current.translateX) *
            (newScale / currentScale);
        transformRef.current.translateY =
          mouseY -
          (mouseY - transformRef.current.translateY) *
            (newScale / currentScale);
        transformRef.current.scale = newScale;
        applyTransform(smooth);
      },
      [applyTransform]
    );

    const traceRouteToNode = useCallback(
      (codeOrId: string) => {
        const node = nodeByCode.get(codeOrId);
        if (!node) return;
        const screenW = window.innerWidth;
        const screenH = window.innerHeight;
        const scale = screenW < 768 ? 0.5 : 0.72;
        const midX = (1465 + node.targetX) / 2;
        const midY = (1170 + node.targetY) / 2;
        transformRef.current.scale = scale;
        transformRef.current.translateX = screenW / 2 - midX * scale;
        transformRef.current.translateY = screenH / 2 - midY * scale;
        applyTransform(true);
      },
      [nodeByCode, applyTransform]
    );

    useImperativeHandle(
      ref,
      () => ({
        focusNode,
        recenterCampus,
        zoomIn: () => zoomByFactor(1.25),
        zoomOut: () => zoomByFactor(0.8),
        traceRouteToNode,
        clearRoute: () => {},
      }),
      [focusNode, recenterCampus, zoomByFactor, traceRouteToNode]
    );

    // Inicializa posição centralizada no campus
    useEffect(() => {
      recenterCampus();
      const handleResize = () => recenterCampus();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }, [recenterCampus]);

    // Quando o filtro de Bloco muda, move suavemente a câmera para o bloco filtrado
    useEffect(() => {
      if (activeFilter.startsWith('Bloco ')) {
        const firstInBlock = spatialNodes.find(
          (n) => n.blockFilterKey === activeFilter
        );
        if (firstInBlock) {
          const screenW = window.innerWidth;
          const screenH = window.innerHeight;
          const scale = screenW < 768 ? 0.85 : 1.08;
          transformRef.current.scale = scale;
          transformRef.current.translateX =
            screenW / 2 - firstInBlock.targetX * scale;
          transformRef.current.translateY =
            screenH / 2 - firstInBlock.targetY * scale;
          applyTransform(true);
        }
      } else if (activeFilter === 'all') {
        recenterCampus();
      }
    }, [activeFilter, spatialNodes, applyTransform, recenterCampus]);

    // Eventos de Mouse e Touch (Pan & Pinch-to-Zoom)
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const onMouseDown = (e: MouseEvent) => {
        if (e.button !== 0) return;
        transformRef.current.isDragging = true;
        transformRef.current.dragMoved = false;
        transformRef.current.startX =
          e.clientX - transformRef.current.translateX;
        transformRef.current.startY =
          e.clientY - transformRef.current.translateY;
        setHoveredInfo(null);
        viewportRef.current?.classList.remove('smooth-transition');
      };

      const onMouseMove = (e: MouseEvent) => {
        if (!transformRef.current.isDragging) return;
        const nextX = e.clientX - transformRef.current.startX;
        const nextY = e.clientY - transformRef.current.startY;
        if (
          Math.abs(nextX - transformRef.current.translateX) > 4 ||
          Math.abs(nextY - transformRef.current.translateY) > 4
        ) {
          transformRef.current.dragMoved = true;
        }
        transformRef.current.translateX = nextX;
        transformRef.current.translateY = nextY;
        applyTransform(false);
      };

      const onMouseUp = () => {
        transformRef.current.isDragging = false;
      };

      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        setHoveredInfo(null);
        const factor = e.deltaY < 0 ? 1.15 : 0.85;
        zoomByFactor(factor, e.clientX, e.clientY, false);
      };

      const getDistance = (t1: Touch, t2: Touch) => {
        const dx = t1.clientX - t2.clientX;
        const dy = t1.clientY - t2.clientY;
        return Math.sqrt(dx * dx + dy * dy);
      };

      const getCenter = (t1: Touch, t2: Touch) => ({
        clientX: (t1.clientX + t2.clientX) / 2,
        clientY: (t1.clientY + t2.clientY) / 2,
      });

      const onTouchStart = (e: TouchEvent) => {
        setHoveredInfo(null);
        if (e.touches.length === 1) {
          transformRef.current.isDragging = true;
          transformRef.current.dragMoved = false;
          transformRef.current.startX =
            e.touches[0].clientX - transformRef.current.translateX;
          transformRef.current.startY =
            e.touches[0].clientY - transformRef.current.translateY;
          viewportRef.current?.classList.remove('smooth-transition');
        } else if (e.touches.length === 2) {
          transformRef.current.isDragging = false;
          transformRef.current.initialPinchDistance = getDistance(
            e.touches[0],
            e.touches[1]
          );
          transformRef.current.initialScale = transformRef.current.scale;
        }
      };

      const onTouchMove = (e: TouchEvent) => {
        if (transformRef.current.isDragging && e.touches.length === 1) {
          const nextX = e.touches[0].clientX - transformRef.current.startX;
          const nextY = e.touches[0].clientY - transformRef.current.startY;
          if (
            Math.abs(nextX - transformRef.current.translateX) > 4 ||
            Math.abs(nextY - transformRef.current.translateY) > 4
          ) {
            transformRef.current.dragMoved = true;
          }
          transformRef.current.translateX = nextX;
          transformRef.current.translateY = nextY;
          applyTransform(false);
        } else if (
          e.touches.length === 2 &&
          transformRef.current.initialPinchDistance
        ) {
          const currentDistance = getDistance(e.touches[0], e.touches[1]);
          const center = getCenter(e.touches[0], e.touches[1]);
          const factor =
            currentDistance / transformRef.current.initialPinchDistance;
          const targetScale = Math.min(
            Math.max(transformRef.current.initialScale * factor, 0.32),
            2.6
          );

          const rect = container.getBoundingClientRect();
          const mouseX = center.clientX - rect.left;
          const mouseY = center.clientY - rect.top;
          const prevScale = transformRef.current.scale;

          transformRef.current.translateX =
            mouseX -
            (mouseX - transformRef.current.translateX) *
              (targetScale / prevScale);
          transformRef.current.translateY =
            mouseY -
            (mouseY - transformRef.current.translateY) *
              (targetScale / prevScale);
          transformRef.current.scale = targetScale;
          applyTransform(false);
        }
      };

      const onTouchEnd = (e: TouchEvent) => {
        if (e.touches.length === 0) {
          transformRef.current.isDragging = false;
          transformRef.current.initialPinchDistance = null;
        } else if (e.touches.length === 1) {
          transformRef.current.isDragging = true;
          transformRef.current.startX =
            e.touches[0].clientX - transformRef.current.translateX;
          transformRef.current.startY =
            e.touches[0].clientY - transformRef.current.translateY;
          transformRef.current.initialPinchDistance = null;
        }
      };

      container.addEventListener('mousedown', onMouseDown);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      container.addEventListener('wheel', onWheel, { passive: false });
      container.addEventListener('touchstart', onTouchStart, { passive: true });
      container.addEventListener('touchmove', onTouchMove, { passive: true });
      container.addEventListener('touchend', onTouchEnd);

      return () => {
        container.removeEventListener('mousedown', onMouseDown);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
        container.removeEventListener('wheel', onWheel);
        container.removeEventListener('touchstart', onTouchStart);
        container.removeEventListener('touchmove', onTouchMove);
        container.removeEventListener('touchend', onTouchEnd);
      };
    }, [applyTransform, zoomByFactor]);

    const isNodeVisibleByFilter = useCallback(
      (node: SpatialLandmarkInfo): boolean => {
        if (
          highlightedSearchCodes &&
          highlightedSearchCodes.size > 0 &&
          !highlightedSearchCodes.has(node.code)
        ) {
          return false;
        }
        if (activeFilter === 'all') return true;
        if (activeFilter === 'OCCUPIED') return node.status === 'OCCUPIED';
        if (activeFilter === 'FREE') return node.status === 'FREE';
        if (activeFilter === 'BLOCKED')
          return node.status === 'BLOCKED' || node.status === 'UNUSABLE';
        return node.blockFilterKey === activeFilter;
      },
      [activeFilter, highlightedSearchCodes]
    );

    const handleRoomClick = (e: React.MouseEvent, code: string) => {
      e.stopPropagation();
      if (transformRef.current.dragMoved) return;
      const node = nodeByCode.get(code);
      if (!node) return;
      focusNode(code);
      onSelectRoom(code, node);
    };

    const handleBolinhaMouseEnter = (code: string) => {
      const node = nodeByCode.get(code);
      if (!node) return;
      const { translateX, translateY, scale } = transformRef.current;
      const screenX = translateX + node.targetX * scale;
      const screenY = translateY + node.targetY * scale;
      setHoveredInfo({ code, screenX, screenY });
    };

    // Renderizador de cada SALA como BOLINHA (anel circular colorido com centro vazado/branco)
    // fiel ao esboço enviado pelo usuário: retângulo do bloco por fora e bolinhas das salas por dentro!
    const renderRoomBolinha = (code: string) => {
      const node = nodeByCode.get(code);
      if (!node) return null;

      const [lx, ly] = node.localCenter;
      const [, , blockDeg] = node.blockOrigin;
      const isSelected = selectedRoomCode === code;
      const isStudentTarget = studentTargetRoomCode === code;
      const isHovered = hoveredInfo?.code === code;
      const isVisible = isNodeVisibleByFilter(node);
      const hasTransfer = Boolean(node.evaluatedEnv?.activeChange);

      // Cor oficial do anel da bolinha conforme status (RN10 / D07)
      const ringColor =
        node.status === 'FREE'
          ? '#22c55e' // Verde (Livre)
          : node.status === 'OCCUPIED'
            ? '#3b82f6' // Azul (Em Aula / Ocupado)
            : node.status === 'BLOCKED'
              ? '#eab308' // Amarelo (Impedido)
              : node.status === 'UNUSABLE'
                ? '#ef4444' // Vermelho (Inutilizável)
                : '#6b7280'; // Cinza (Inativo)

      return (
        <g
          key={code}
          id={`room-${code}`}
          transform={`translate(${lx}, ${ly})`}
          onClick={(e) => handleRoomClick(e, code)}
          onMouseEnter={() => handleBolinhaMouseEnter(code)}
          onMouseLeave={() =>
            setHoveredInfo((prev) => (prev?.code === code ? null : prev))
          }
          style={{
            opacity: isVisible ? 1 : 0.2,
            filter: isVisible ? 'none' : 'grayscale(85%)',
            transition: 'opacity 0.25s ease, filter 0.25s ease',
          }}
          className="room-element cursor-pointer group"
        >
          {/* Área de Toque/Clique ampliada invisível para facilitar uso mobile e mouse */}
          <circle cx={0} cy={0} r={28} fill="transparent" />

          {/* ONDINHAS (Ripples) saindo da bolinha quando está em foco ou é a sala da turma do aluno */}
          {(isSelected || isStudentTarget || isHovered) && (
            <>
              <circle
                cx={0}
                cy={0}
                r={18}
                fill="none"
                stroke={ringColor}
                strokeWidth={3}
                opacity={0.85}
              >
                <animate
                  attributeName="r"
                  from="16"
                  to="36"
                  dur="1.7s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  from="0.85"
                  to="0"
                  dur="1.7s"
                  repeatCount="indefinite"
                />
              </circle>
              <circle
                cx={0}
                cy={0}
                r={18}
                fill="none"
                stroke={ringColor}
                strokeWidth={2}
                opacity={0.6}
              >
                <animate
                  attributeName="r"
                  from="16"
                  to="36"
                  dur="1.7s"
                  begin="0.85s"
                  repeatCount="indefinite"
                />
                <animate
                  attributeName="opacity"
                  from="0.65"
                  to="0"
                  dur="1.7s"
                  begin="0.85s"
                  repeatCount="indefinite"
                />
              </circle>
            </>
          )}

          {/* ANEL DA BOLINHA (Exatamente como no esboço do usuário: círculo com borda grossa colorida e miolo claro) */}
          <circle
            cx={0}
            cy={0}
            r={isSelected || isHovered ? 18 : 16}
            fill="#f8fafc"
            stroke={ringColor}
            strokeWidth={isSelected || isHovered ? 6 : 5}
            style={{
              filter:
                isSelected || isHovered
                  ? `drop-shadow(0 0 12px ${ringColor})`
                  : 'drop-shadow(0 2px 4px rgba(0,0,0,0.45))',
              transition: 'all 0.2s ease',
            }}
          />

          {/* Rótulo do número da sala sempre na horizontal (contra-rotacionado em relação ao bloco) */}
          <g transform={`rotate(${-blockDeg})`} className="pointer-events-none">
            <text
              x={0}
              y={3.5}
              fill="#0f172a"
              fontSize="9.5"
              fontWeight="900"
              textAnchor="middle"
              letterSpacing="-0.3"
            >
              {node.shortLabel}
            </text>

            {/* Indicador de Transferência (⇄) no canto da bolinha */}
            {hasTransfer && (
              <g transform="translate(12, -13)">
                <circle
                  cx={0}
                  cy={0}
                  r={6.5}
                  fill="#f59e0b"
                  stroke="#0f172a"
                  strokeWidth={1.5}
                />
                <text
                  x={0}
                  y={3}
                  fill="#0f172a"
                  fontSize="8"
                  fontWeight="900"
                  textAnchor="middle"
                >
                  ⇄
                </text>
              </g>
            )}

            {/* Etiqueta discreta "SUA AULA" sob a bolinha quando é a sala da turma do aluno */}
            {isStudentTarget && (
              <g transform="translate(0, 26)">
                <rect
                  x={-28}
                  y={-8}
                  width={56}
                  height={14}
                  rx={7}
                  fill="#0284c7"
                  stroke="#38bdf8"
                  strokeWidth={1}
                />
                <text
                  x={0}
                  y={1.5}
                  fill="#ffffff"
                  fontSize="7.5"
                  fontWeight="900"
                  textAnchor="middle"
                >
                  SUA AULA
                </text>
              </g>
            )}
          </g>
        </g>
      );
    };

    const routeTargetNode = activeRouteTargetCode
      ? nodeByCode.get(activeRouteTargetCode) ?? null
      : null;

    const routePathD = useMemo(() => {
      if (!routeTargetNode) return '';
      const pts: Array<[number, number]> = [
        ...routeTargetNode.routeWaypoints,
        [routeTargetNode.targetX, routeTargetNode.targetY],
      ];
      return pts
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt[0]} ${pt[1]}`)
        .join(' ');
    }, [routeTargetNode]);

    const hoveredNode = hoveredInfo
      ? nodeByCode.get(hoveredInfo.code) ?? null
      : null;

    return (
      <div
        id="map-container"
        ref={containerRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing overflow-hidden touch-none select-none bg-[#070b14]"
      >
        <svg
          id="campus-svg"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Grade Arquitetônica */}
            <pattern
              id="grid-pattern"
              width="60"
              height="60"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="30" cy="30" r="1.2" fill="#1e293b" opacity="0.55" />
              <path
                d="M 60 0 L 0 0 0 60"
                fill="none"
                stroke="#111c2d"
                strokeWidth="0.7"
                opacity="0.45"
              />
            </pattern>

            {/* Gradientes dos Retângulos dos Blocos */}
            <linearGradient
              id="grad-block-main"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#162235" />
              <stop offset="100%" stopColor="#0d1524" />
            </linearGradient>

            <linearGradient
              id="grad-block-tech"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#14253b" />
              <stop offset="100%" stopColor="#0b1626" />
            </linearGradient>

            <linearGradient
              id="grad-block-annex"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#2b2318" />
              <stop offset="100%" stopColor="#1c160f" />
            </linearGradient>

            <filter
              id="building-shadow"
              x="-15%"
              y="-15%"
              width="135%"
              height="135%"
            >
              <feDropShadow
                dx="0"
                dy="10"
                stdDeviation="12"
                floodColor="#000000"
                floodOpacity="0.65"
              />
            </filter>
          </defs>

          {/* Grupo principal com Pan & Zoom */}
          <g id="map-viewport" ref={viewportRef}>
            {/* Fundo infinito */}
            <rect
              x="-4000"
              y="-4000"
              width="10000"
              height="10000"
              fill="url(#grid-pattern)"
            />

            {/* ===================================================== */}
            {/* ÁREAS VERDES E TOPOGRAFIA DO CAMPUS UNIFIO            */}
            {/* ===================================================== */}
            <circle
              cx="1150"
              cy="750"
              r="445"
              fill="#072218"
              fillOpacity="0.45"
            />
            <circle
              cx="1150"
              cy="730"
              r="105"
              fill="#0b2b20"
              fillOpacity="0.65"
              stroke="#14532d"
              strokeWidth="2"
              strokeDasharray="5,5"
            />

            {/* Árvores estilizadas pelo campus */}
            <g fill="#14532d" opacity="0.55">
              <circle cx="1070" cy="790" r="16" />
              <circle cx="1220" cy="680" r="14" />
              <circle cx="1095" cy="650" r="18" />
              <circle cx="1360" cy="760" r="20" />
              <circle cx="1030" cy="960" r="22" />
              <circle cx="1460" cy="840" r="18" />
              <circle cx="720" cy="620" r="16" />
              <circle cx="620" cy="1120" r="24" />
              <circle cx="960" cy="240" r="20" />
              <circle cx="1580" cy="360" r="22" />
            </g>

            {/* ===================================================== */}
            {/* SISTEMA VIÁRIO: BR-153, ANEL CIRCULAR E ROTATÓRIAS    */}
            {/* ===================================================== */}
            <g>
              <path
                d="M 1450 1510 L 2100 1055"
                stroke="#064e3b"
                strokeWidth="54"
                strokeLinecap="round"
              />
              <path
                d="M 1450 1510 L 2100 1055"
                stroke="#10b981"
                strokeWidth="38"
                strokeLinecap="round"
                opacity="0.75"
              />
              <path
                d="M 1450 1510 L 2100 1055"
                stroke="#042f2e"
                strokeWidth="4"
              />
              <text
                transform="translate(1780, 1290) rotate(-35)"
                fill="#ecfdf5"
                fontSize="13"
                fontWeight="800"
                letterSpacing="2"
                textAnchor="middle"
              >
                RODOVIA BR-153
              </text>
            </g>

            {/* Vias Secundárias e Caminhos Externos */}
            <g
              stroke="#1e293b"
              strokeWidth="22"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d="M 805 1085 L 330 1420" />
              <path
                d="M 650 820 L 420 980 L 270 1180 L 330 1350"
                strokeWidth="14"
              />
              <path d="M 420 980 L 520 880 L 580 760" strokeWidth="12" />
              <path
                d="M 670 800 L 820 815 L 855 940 L 735 1030"
                strokeWidth="14"
              />
              <path d="M 1435 885 L 1645 915" strokeWidth="14" />
              <path d="M 665 690 L 710 695" strokeWidth="16" />
              <path d="M 790 1095 L 825 1065" strokeWidth="16" />
              <path d="M 1110 1210 L 1105 1255" strokeWidth="16" />
              <path d="M 1310 1295 L 1420 1190" strokeWidth="20" />
              <path d="M 1355 1330 L 1465 1210" strokeWidth="20" />
            </g>

            {/* ANEL VIÁRIO CIRCULAR PRINCIPAL */}
            <circle
              cx="1150"
              cy="750"
              r="505"
              fill="none"
              stroke="#1e293b"
              strokeWidth="24"
            />
            <circle
              cx="1150"
              cy="750"
              r="505"
              fill="none"
              stroke="#334155"
              strokeWidth="1.5"
              strokeDasharray="8,8"
            />

            <circle
              cx="1150"
              cy="750"
              r="462"
              fill="none"
              stroke="#1e293b"
              strokeWidth="24"
            />
            <circle
              cx="1150"
              cy="750"
              r="462"
              fill="none"
              stroke="#334155"
              strokeWidth="1.5"
              strokeDasharray="8,8"
            />

            {/* Setas Indicativas de Fluxo do Anel Viário */}
            <g
              fill="#64748b"
              fontSize="13"
              fontWeight="bold"
              textAnchor="middle"
            >
              <text transform="translate(1525, 415) rotate(-42)">◀</text>
              <text transform="translate(1480, 445) rotate(-42)">◀</text>
              <text transform="translate(1655, 790) rotate(-95)">▶</text>
              <text transform="translate(1570, 960) rotate(115)">▶</text>
              <text transform="translate(645, 750) rotate(90)">▶</text>
              <text transform="translate(688, 720) rotate(-90)">▶</text>
              <text transform="translate(915, 1145) rotate(-150)">▶</text>
              <text transform="translate(880, 1185) rotate(30)">▶</text>
            </g>

            {/* ROTATÓRIA INTERNA E VIAS CONECTORAS */}
            <g>
              <path
                d="M 1340 1045 L 1435 1170"
                stroke="#1e293b"
                strokeWidth="20"
                strokeLinecap="round"
              />
              <path
                d="M 1385 1015 L 1480 1135"
                stroke="#1e293b"
                strokeWidth="20"
                strokeLinecap="round"
              />

              <circle
                cx="1310"
                cy="945"
                r="92"
                fill="#070b14"
                stroke="#1e293b"
                strokeWidth="24"
              />
              <circle
                cx="1310"
                cy="945"
                r="92"
                fill="#072218"
                fillOpacity="0.5"
                stroke="#334155"
                strokeWidth="1.5"
                strokeDasharray="6,6"
              />

              <circle
                cx="1465"
                cy="1170"
                r="42"
                fill="#070b14"
                stroke="#1e293b"
                strokeWidth="22"
              />
              <circle
                cx="1465"
                cy="1170"
                r="42"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.5"
                strokeDasharray="5,5"
              />
            </g>

            {/* Passarelas Internas de Pedestres */}
            <g
              stroke="#1e293b"
              strokeWidth="12"
              strokeDasharray="4,4"
              fill="none"
              opacity="0.85"
            >
              <path d="M 1245 875 L 1150 730" />
              <path d="M 1150 730 L 1315 675" />
              <path d="M 1150 730 L 1205 595" />
              <path d="M 1150 730 L 1070 635" />
              <path d="M 1150 730 L 1005 740" />
              <path d="M 1150 730 L 1005 915" />
            </g>

            {/* ===================================================== */}
            {/* MARCADOR CENTRAL UNIFIO E PORTARIA PRINCIPAL          */}
            {/* ===================================================== */}
            <g id="central-pin" className="pointer-events-none">
              <circle
                cx="1150"
                cy="730"
                r="24"
                fill="#ef4444"
                fillOpacity="0.2"
              />
              <path
                d="M1150 700 C1138 700 1128 710 1128 722 C1128 738 1150 758 1150 758 C1150 758 1172 738 1172 722 C1172 710 1162 700 1150 700 Z"
                fill="#dc2626"
                stroke="#fca5a5"
                strokeWidth="1.5"
              />
              <circle cx="1150" cy="721" r="6" fill="#7f1d1d" />
              <text
                x="1182"
                y="720"
                fill="#f8fafc"
                fontSize="13"
                fontWeight="800"
                letterSpacing="0.5"
              >
                UNIFIO - CENTRO
              </text>
              <text
                x="1182"
                y="737"
                fill="#cbd5e1"
                fontSize="12"
                fontWeight="700"
              >
                UNIVERSITÁRIO DE OURINHOS
              </text>
            </g>

            {/* Portaria Principal (Sul/Sudeste - Acesso BR-153) */}
            <g id="main-entrance">
              <rect
                x="1520"
                y="1148"
                width="215"
                height="42"
                rx="8"
                fill="#0f172a"
                stroke="#38bdf8"
                strokeWidth="1.8"
                filter="url(#building-shadow)"
              />
              <text
                x="1627"
                y="1174"
                fill="#e2e8f0"
                fontSize="12"
                fontWeight="700"
                textAnchor="middle"
              >
                🚪 Portaria Principal (BR-153)
              </text>
            </g>

            {/* ===================================================== */}
            {/* BLOCO 1 (LESTE / NORDESTE) -> RETÂNGULO COM BOLINHAS  */}
            {/* Bolinhas: 102, 104 e SEC                              */}
            {/* ===================================================== */}
            <g
              id="group-bloco-1"
              transform="translate(1435, 625) rotate(-32)"
              filter="url(#building-shadow)"
            >
              <rect
                x="-138"
                y="-64"
                width="276"
                height="128"
                rx="38"
                fill="url(#grad-block-main)"
                stroke="#2dd4bf"
                strokeWidth="2.5"
              />
              {/* Linha tracejada sutil de corredor central */}
              <line
                x1="-100"
                y1="5"
                x2="100"
                y2="5"
                stroke="#334155"
                strokeWidth="1.2"
                strokeDasharray="4,4"
                opacity="0.6"
              />
              <text
                x="0"
                y="-40"
                fill="#facc15"
                fontSize="11"
                fontWeight="800"
                letterSpacing="1"
                textAnchor="middle"
              >
                BLOCO 1 • CENTRAL 01
              </text>

              {renderRoomBolinha('102')}
              {renderRoomBolinha('104')}
              {renderRoomBolinha('b1-sec')}
            </g>

            {/* ===================================================== */}
            {/* BLOCO 2 (NORTE / NORDESTE) -> RETÂNGULO COM BOLINHAS  */}
            {/* Bolinhas: 208 e 210 (fiel ao esboço vertical!)        */}
            {/* ===================================================== */}
            <g
              id="group-bloco-2"
              transform="translate(1240, 455) rotate(12)"
              filter="url(#building-shadow)"
            >
              <rect
                x="-68"
                y="-138"
                width="136"
                height="276"
                rx="40"
                fill="url(#grad-block-tech)"
                stroke="#38bdf8"
                strokeWidth="2.5"
              />
              {/* Corredor vertical sutil */}
              <line
                x1="0"
                y1="-90"
                x2="0"
                y2="105"
                stroke="#334155"
                strokeWidth="1.2"
                strokeDasharray="4,4"
                opacity="0.6"
              />
              <text
                x="0"
                y="-110"
                fill="#facc15"
                fontSize="11"
                fontWeight="800"
                textAnchor="middle"
                letterSpacing="0.8"
              >
                BLOCO 2
              </text>

              {renderRoomBolinha('208')}
              {renderRoomBolinha('210')}
            </g>

            {/* Quadrado Auxiliar entre Bloco 2 e Bloco 3 */}
            <rect
              x="1112"
              y="472"
              width="32"
              height="32"
              rx="6"
              fill="#162235"
              stroke="#334155"
              strokeWidth="1.5"
              transform="rotate(-8 1128 488)"
            />

            {/* ===================================================== */}
            {/* BLOCO 3 (NOROESTE) -> ANFITEATRO + RETÂNGULO BOLINHAS */}
            {/* Bolinhas: ANF, 305 e 302                              */}
            {/* ===================================================== */}
            <rect
              x="885"
              y="555"
              width="90"
              height="38"
              rx="8"
              fill="#162235"
              stroke="#334155"
              strokeWidth="1.5"
              transform="rotate(34 930 574)"
              filter="url(#building-shadow)"
            />

            <g
              id="group-bloco-3"
              transform="translate(1005, 515) rotate(-35)"
              filter="url(#building-shadow)"
            >
              {/* Anexo Superior do Anfiteatro */}
              <rect
                x="-75"
                y="-205"
                width="150"
                height="62"
                rx="24"
                fill="url(#grad-block-annex)"
                stroke="#f59e0b"
                strokeWidth="2"
              />
              {renderRoomBolinha('b3-anfiteatro')}

              {/* Corpo Principal Arredondado do Bloco 3 */}
              <rect
                x="-68"
                y="-132"
                width="136"
                height="264"
                rx="40"
                fill="url(#grad-block-main)"
                stroke="#64748b"
                strokeWidth="2.5"
              />
              <line
                x1="0"
                y1="-85"
                x2="0"
                y2="95"
                stroke="#334155"
                strokeWidth="1.2"
                strokeDasharray="4,4"
                opacity="0.6"
              />
              <text
                x="0"
                y="-104"
                fill="#facc15"
                fontSize="11"
                fontWeight="800"
                textAnchor="middle"
                letterSpacing="0.8"
              >
                BLOCO 3
              </text>

              {renderRoomBolinha('305')}
              {renderRoomBolinha('b3-apoio')}
            </g>

            {/* ===================================================== */}
            {/* BLOCO 4 (OESTE - BIBLIOTECA & GRADUAÇÃO)              */}
            {/* ===================================================== */}
            <g
              id="group-bloco-4"
              transform="translate(860, 725) rotate(11)"
              filter="url(#building-shadow)"
            >
              <rect
                x="-128"
                y="-60"
                width="256"
                height="120"
                rx="36"
                fill="url(#grad-block-main)"
                stroke="#818cf8"
                strokeWidth="2.5"
              />
              <text
                x="0"
                y="-36"
                fill="#facc15"
                fontSize="11"
                fontWeight="800"
                letterSpacing="0.8"
                textAnchor="middle"
              >
                BLOCO 4 • BIBLIOTECA
              </text>

              {renderRoomBolinha('b4-biblio')}
              {renderRoomBolinha('b4-402')}
            </g>

            {/* Três anexos menores abaixo do Bloco 4 */}
            <g
              fill="#162235"
              stroke="#334155"
              strokeWidth="1.5"
              opacity="0.9"
            >
              <rect
                x="855"
                y="815"
                width="58"
                height="28"
                rx="6"
                transform="rotate(-8 884 829)"
              />
              <rect
                x="862"
                y="855"
                width="58"
                height="28"
                rx="6"
                transform="rotate(-8 891 869)"
              />
              <rect
                x="932"
                y="822"
                width="45"
                height="32"
                rx="6"
                transform="rotate(-8 954 838)"
              />
            </g>

            {/* ===================================================== */}
            {/* BLOCO 5 (SUDOESTE - ENGENHARIAS & LABS)               */}
            {/* ===================================================== */}
            <g
              id="group-bloco-5"
              transform="translate(895, 985) rotate(-33)"
              filter="url(#building-shadow)"
            >
              <rect
                x="-128"
                y="-60"
                width="256"
                height="120"
                rx="36"
                fill="url(#grad-block-main)"
                stroke="#a78bfa"
                strokeWidth="2.5"
              />
              <text
                x="0"
                y="-36"
                fill="#facc15"
                fontSize="11"
                fontWeight="800"
                letterSpacing="0.8"
                textAnchor="middle"
              >
                BLOCO 5 • ENGENHARIAS
              </text>

              {renderRoomBolinha('b5-lab')}
              {renderRoomBolinha('b5-502')}
            </g>

            {/* ===================================================== */}
            {/* GIOVANELLI EXPRESS (BORDA SUDOESTE DO ANEL VIÁRIO)    */}
            {/* ===================================================== */}
            <g
              id="group-giovanelli"
              transform="translate(650, 995) rotate(-20)"
              filter="url(#building-shadow)"
            >
              <rect
                x="-58"
                y="-42"
                width="116"
                height="84"
                rx="28"
                fill="#2b1912"
                stroke="#f97316"
                strokeWidth="2.2"
              />
              <text
                x="0"
                y="-22"
                fill="#fdba74"
                fontSize="9.5"
                fontWeight="800"
                textAnchor="middle"
              >
                GIOVANELLI
              </text>
              {renderRoomBolinha('giovanelli')}
            </g>

            {/* ===================================================== */}
            {/* BLOCO 6 (EXTERNO SUDOESTE - ODONTOLOGIA & SAÚDE)      */}
            {/* ===================================================== */}
            <g
              id="group-bloco-6"
              transform="translate(465, 1245) rotate(-35)"
              filter="url(#building-shadow)"
            >
              <rect
                x="-138"
                y="-60"
                width="276"
                height="120"
                rx="36"
                fill="url(#grad-block-main)"
                stroke="#38bdf8"
                strokeWidth="2.5"
              />
              <text
                x="0"
                y="-36"
                fill="#facc15"
                fontSize="11"
                fontWeight="800"
                letterSpacing="0.8"
                textAnchor="middle"
              >
                BLOCO 6 • SAÚDE & ODONTO
              </text>

              {renderRoomBolinha('b6-odonto')}
              {renderRoomBolinha('b6-602')}
            </g>

            {/* ===================================================== */}
            {/* LASP & ANEXOS NOROESTE                                */}
            {/* ===================================================== */}
            <g
              fill="#141e30"
              stroke="#26354d"
              strokeWidth="1.5"
              opacity="0.85"
            >
              <rect
                x="690"
                y="120"
                width="65"
                height="42"
                rx="6"
                transform="rotate(32 722 141)"
              />
              <rect
                x="670"
                y="152"
                width="65"
                height="42"
                rx="6"
                transform="rotate(32 702 173)"
              />
              <rect
                x="440"
                y="455"
                width="52"
                height="110"
                rx="6"
                transform="rotate(-18 466 510)"
              />
              <rect
                x="505"
                y="425"
                width="44"
                height="75"
                rx="6"
                transform="rotate(-18 527 462)"
              />
            </g>

            <g
              id="group-lasp"
              transform="translate(830, 265)"
              filter="url(#building-shadow)"
            >
              <rect
                x="-75"
                y="-42"
                width="150"
                height="84"
                rx="28"
                fill="#132426"
                stroke="#14b8a6"
                strokeWidth="2.2"
              />
              <text
                x="0"
                y="-22"
                fill="#5eead4"
                fontSize="9.5"
                fontWeight="800"
                textAnchor="middle"
              >
                LASP • SOLOS
              </text>
              {renderRoomBolinha('lasp')}
            </g>

            {/* ===================================================== */}
            {/* BLOCO 7 (CENTRAL 07 - EXTERNO NORTE)                  */}
            {/* Retângulo arredondado com as 7 Bolinhas de Eng. Soft: */}
            {/* 705, 709, 711, 712, 713, 725, 730                     */}
            {/* ===================================================== */}
            <g
              id="group-bloco-7"
              transform="translate(1275, 125) rotate(10)"
              filter="url(#building-shadow)"
            >
              <rect
                x="-195"
                y="-78"
                width="390"
                height="168"
                rx="44"
                fill="url(#grad-block-main)"
                stroke="#22c55e"
                strokeWidth="2.5"
              />
              {/* Linha tracejada divisória do corredor do Bloco 7 */}
              <line
                x1="-155"
                y1="12"
                x2="155"
                y2="12"
                stroke="#334155"
                strokeWidth="1.2"
                strokeDasharray="4,4"
                opacity="0.6"
              />
              <text
                x="0"
                y="-52"
                fill="#facc15"
                fontSize="11.5"
                fontWeight="800"
                textAnchor="middle"
                letterSpacing="0.9"
              >
                BLOCO 7 (CENTRAL 07) • ENG. DE SOFTWARE
              </text>

              {/* 7 Bolinhas das Salas e Labs Oficiais de Eng. de Software */}
              {renderRoomBolinha('705')}
              {renderRoomBolinha('709')}
              {renderRoomBolinha('711')}
              {renderRoomBolinha('712')}
              {renderRoomBolinha('713')}
              {renderRoomBolinha('725')}
              {renderRoomBolinha('730')}
            </g>

            {/* CAMINHO DA ROTA ANIMADA (DINÂMICO PELO ANEL E ROTATÓRIAS) */}
            <path
              id="svg-route-path"
              d={routePathD}
              fill="none"
              stroke="#38bdf8"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="route-animated pointer-events-none"
              opacity={routeTargetNode ? 1 : 0}
              filter="drop-shadow(0 0 10px rgba(56, 189, 248, 0.95))"
            />
          </g>
        </svg>

        {/* ========================================================= */}
        {/* PEQUENO CARD FLUTUANTE QUE APARECE SÓ NO HOVER DA BOLINHA */}
        {/* ========================================================= */}
        {hoveredNode && hoveredInfo && (
          <div
            role="tooltip"
            style={{
              left: `${Math.min(
                Math.max(hoveredInfo.screenX, 150),
                window.innerWidth - 150
              )}px`,
              top: `${Math.max(hoveredInfo.screenY - 22, 80)}px`,
            }}
            className="fixed -translate-x-1/2 -translate-y-full z-50 w-72 rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-slate-700/90 p-3.5 shadow-2xl text-xs text-slate-200 pointer-events-none transition-all duration-150"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
              <div>
                <div className="font-extrabold text-white text-sm leading-tight">
                  {hoveredNode.name}
                </div>
                <div className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-0.5">
                  <Layers className="w-3 h-3 text-sky-400" aria-hidden="true" />
                  <span>{hoveredNode.sector}</span>
                </div>
              </div>

              <span
                style={{
                  backgroundColor: `${hoveredNode.hexColor}25`,
                  borderColor: `${hoveredNode.hexColor}66`,
                  color: hoveredNode.hexColor,
                }}
                className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border shrink-0"
              >
                {hoveredNode.statusLabel}
              </span>
            </div>

            <div className="pt-2 space-y-1.5">
              <div className="font-bold text-sky-300 leading-snug">
                {hoveredNode.subjectName}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Users
                    className="w-3 h-3 text-slate-400"
                    aria-hidden="true"
                  />
                  {hoveredNode.classGroupName}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-emerald-300 font-bold">
                  <Clock className="w-3 h-3" aria-hidden="true" />
                  {hoveredNode.scheduleLabel}
                </span>
              </div>

              <div className="text-[11px] text-slate-400 flex items-center gap-1">
                <User className="w-3 h-3 text-slate-500" aria-hidden="true" />
                <span>{hoveredNode.professorName}</span>
              </div>

              {hoveredNode.evaluatedEnv?.activeChange && (
                <div className="mt-1 rounded-xl bg-amber-500/15 border border-amber-500/40 p-2 text-[10px] text-amber-200 font-semibold flex items-start gap-1.5">
                  <ArrowRightLeft
                    className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    {hoveredNode.evaluatedEnv.activeChange.formattedNotice}
                  </span>
                </div>
              )}

              {hoveredNode.evaluatedEnv?.activeImpediment &&
                !hoveredNode.evaluatedEnv?.activeChange && (
                  <div className="mt-1 rounded-xl bg-amber-500/15 border border-amber-500/40 p-2 text-[10px] text-amber-200 font-semibold flex items-start gap-1.5">
                    <AlertTriangle
                      className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      Impedido:{' '}
                      {hoveredNode.evaluatedEnv.activeImpediment.reason}
                    </span>
                  </div>
                )}

              {studentTargetRoomCode === hoveredNode.code && (
                <div className="pt-1 flex items-center gap-1 text-[10px] font-extrabold text-sky-400">
                  <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Esta é a sala da sua turma agora!</span>
                </div>
              )}

              <div className="pt-1 text-[10px] text-slate-500 text-right font-semibold">
                Clique na bolinha para fixar detalhes →
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);

CampusMap2D.displayName = 'CampusMap2D';
