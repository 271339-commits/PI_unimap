import { EnvironmentType, Role } from '@prisma/client';
import type {
  SeedBlockDefinition,
  SeedEnvironmentDefinition,
  SeedFloorDefinition,
  SeedUserDefinition,
} from './types';

/** Senha padrão compartilhada pelos usuários iniciais do ambiente UNIFIO. */
export const SEED_DEFAULT_PASSWORD = 'Unifio@2026';

/** 1. Usuários (Coordenação Admin, Professores e Aluno). */
export const SEED_USERS: readonly SeedUserDefinition[] = [
  { name: 'Coordenação Engenharia de Software', email: 'coord.es@unifio.edu.br', role: Role.ADMIN, isActive: true },
  { name: 'Prof. Carlos Alberto Mendes', email: 'carlos.mendes@unifio.edu.br', role: Role.PROFESSOR, isActive: true },
  { name: 'Prof. Henrique Almeida Prado', email: 'henrique.almeida@unifio.edu.br', role: Role.PROFESSOR, isActive: true },
  { name: 'Aluno Engenharia de Software', email: 'aluno.es@unifio.edu.br', role: Role.STUDENT, isActive: true },
];

/** 2. Estrutura Física Oficial UNIFIO (Blocos 1, 2, 3 e 7). */
export const SEED_BLOCKS: readonly SeedBlockDefinition[] = [
  {
    code: '1',
    name: 'Bloco 1 - Central 01',
    description: 'Administração, Secretaria Acadêmica, Salas e Laboratórios Central 01',
    isActive: true,
  },
  {
    code: '2',
    name: 'Bloco 2 - Central 02',
    description: 'Bloco Acadêmico Central 02 - Engenharia de Software e TI',
    isActive: true,
  },
  {
    code: '3',
    name: 'Bloco 3 - Central 03',
    description: 'Bloco Acadêmico Central 03 - Salas Multiuso e Anfiteatro',
    isActive: true,
  },
  {
    code: '7',
    name: 'Bloco 7 - Central 07',
    description: 'Complexo de Laboratórios de Informática e Salas de Engenharia de Software',
    isActive: true,
  },
];

/** Andares oficiais vinculados aos blocos pelos códigos naturais. */
export const SEED_FLOORS: readonly SeedFloorDefinition[] = [
  { blockCode: '1', level: 0, name: 'Térreo (Central 01)' },
  { blockCode: '2', level: 0, name: 'Térreo (Central 02)' },
  { blockCode: '3', level: 0, name: 'Térreo (Central 03)' },
  { blockCode: '7', level: 0, name: 'Térreo (Central 07)' },
  { blockCode: '7', level: 1, name: '1º Andar (Central 07)' },
  { blockCode: '7', level: 2, name: '2º Andar (Central 07)' },
  { blockCode: '7', level: 3, name: '3º Andar (Central 07)' },
];

/** Ambientes Reais do Documento Oficial de Engenharia de Software UNIFIO. */
export const SEED_ENVIRONMENTS: readonly SeedEnvironmentDefinition[] = [
  {
    code: '102', name: 'Sala de Aula 102 | Central 01',
    type: EnvironmentType.CLASSROOM, capacity: 45, isActive: true,
    blockCode: '1', floorLevel: 0, mapPosition: { block: 1, slot: 1 },
  },
  {
    code: '104', name: 'Lab. Inf. 104 - LAB. INFORMÁTICA | Central 01',
    type: EnvironmentType.LABORATORY, capacity: 40, isActive: true,
    blockCode: '1', floorLevel: 0, mapPosition: { block: 1, slot: 2 },
  },
  {
    code: '208', name: 'Sala de Aula 208 | Central 02',
    type: EnvironmentType.CLASSROOM, capacity: 45, isActive: true,
    blockCode: '2', floorLevel: 0, mapPosition: { block: 2, slot: 1 },
  },
  {
    code: '210', name: 'Sala de Aula 210 | Central 02',
    type: EnvironmentType.CLASSROOM, capacity: 45, isActive: true,
    blockCode: '2', floorLevel: 0, mapPosition: { block: 2, slot: 2 },
  },
  {
    code: '305', name: 'Sala de Aula 305 | Central 03',
    type: EnvironmentType.CLASSROOM, capacity: 50, isActive: true,
    blockCode: '3', floorLevel: 0, mapPosition: { block: 3, slot: 1 },
  },
  {
    code: '705', name: 'Lab. Didático 705 - LAB DE INFORMÁTICA | Central 07',
    type: EnvironmentType.LABORATORY, capacity: 40, isActive: true,
    blockCode: '7', floorLevel: 0, mapPosition: { block: 7, slot: 1 },
  },
  {
    code: '709', name: 'Lab. Inf. 709 - LAB. INFORMÁTICA | Central 07',
    type: EnvironmentType.LABORATORY, capacity: 40, isActive: true,
    blockCode: '7', floorLevel: 0, mapPosition: { block: 7, slot: 2 },
  },
  {
    code: '711', name: 'Lab. Inf. 711 - LAB. INFORMÁTICA | Central 07',
    type: EnvironmentType.LABORATORY, capacity: 40, isActive: true,
    blockCode: '7', floorLevel: 1, mapPosition: { block: 7, slot: 3 },
  },
  {
    code: '712', name: 'Lab. Inf. 712 - LAB. INFORMÁTICA | Central 07',
    type: EnvironmentType.LABORATORY, capacity: 40, isActive: true,
    blockCode: '7', floorLevel: 1, mapPosition: { block: 7, slot: 4 },
  },
  {
    code: '713', name: 'Lab. Inf. 713 - LAB. INFORMÁTICA | Central 07',
    type: EnvironmentType.LABORATORY, capacity: 35, isActive: true,
    blockCode: '7', floorLevel: 1, mapPosition: { block: 7, slot: 5 },
  },
  {
    code: '725', name: 'Sala de Aula 725 | Central 07',
    type: EnvironmentType.CLASSROOM, capacity: 50, isActive: true,
    blockCode: '7', floorLevel: 2, mapPosition: { block: 7, slot: 6 },
  },
  {
    code: '730', name: 'Lab. Inf. 730 - Laboratório de Informática | Central 07',
    type: EnvironmentType.LABORATORY, capacity: 40, isActive: true,
    blockCode: '7', floorLevel: 3, mapPosition: { block: 7, slot: 7 },
  },
];
