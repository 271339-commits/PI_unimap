import { EnvironmentType, Role } from '@prisma/client';
import { SPATIAL_POSITION_BY_CODE } from './spatialPositionsCatalog';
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

/** 2. Estrutura Física Oficial UNIFIO (9 blocos: 1..7, CONVIVENCIA e LASP). */
export const SEED_BLOCKS: readonly SeedBlockDefinition[] = [
  { code: '1', name: 'Bloco 1 - Central 01', description: 'Administração, Secretaria Acadêmica, Salas e Laboratórios Central 01', isActive: true },
  { code: '2', name: 'Bloco 2 - Central 02', description: 'Bloco Acadêmico Central 02 - Engenharia de Software e TI', isActive: true },
  { code: '3', name: 'Bloco 3 - Central 03', description: 'Bloco Acadêmico Central 03 - Salas Multiuso e Anfiteatro', isActive: true },
  { code: '4', name: 'Bloco 4 - Biblioteca Central', description: 'Biblioteca Central UNIFIO, Acervo e Salas de Graduação', isActive: true },
  { code: '5', name: 'Bloco 5 - Engenharias', description: 'Laboratórios Experimentais e Salas de Engenharias e Exatas', isActive: true },
  { code: '6', name: 'Bloco 6 - Saúde & Odonto', description: 'Clínica Odontológica e Salas do Setor de Saúde', isActive: true },
  { code: '7', name: 'Bloco 7 - Central 07', description: 'Complexo de Laboratórios de Informática e Salas de Engenharia de Software', isActive: true },
  { code: 'CONVIVENCIA', name: 'Convivência - Giovanelli Express', description: 'Praça de Alimentação, Cantina e Área de Convivência do Campus', isActive: true },
  { code: 'LASP', name: 'LASP - Laboratório de Solos', description: 'Laboratório de Análises de Solos e Plantas (Anel Viário Noroeste)', isActive: true },
];

/** 12 andares oficiais vinculados aos 9 blocos pelos códigos naturais. */
export const SEED_FLOORS: readonly SeedFloorDefinition[] = [
  { blockCode: '1', level: 0, name: 'Térreo (Central 01)' },
  { blockCode: '2', level: 0, name: 'Térreo (Central 02)' },
  { blockCode: '3', level: 0, name: 'Térreo (Central 03)' },
  { blockCode: '4', level: 0, name: 'Térreo (Bloco 4)' },
  { blockCode: '5', level: 0, name: 'Térreo (Bloco 5)' },
  { blockCode: '6', level: 0, name: 'Térreo (Bloco 6)' },
  { blockCode: '7', level: 0, name: 'Térreo (Central 07)' },
  { blockCode: '7', level: 1, name: '1º Andar (Central 07)' },
  { blockCode: '7', level: 2, name: '2º Andar (Central 07)' },
  { blockCode: '7', level: 3, name: '3º Andar (Central 07)' },
  { blockCode: 'CONVIVENCIA', level: 0, name: 'Térreo (Convivência)' },
  { blockCode: 'LASP', level: 0, name: 'Térreo (LASP)' },
];

function createSeedEnvironment(
  code: string,
  name: string,
  type: EnvironmentType,
  capacity: number,
  blockCode: string,
  floorLevel = 0
): SeedEnvironmentDefinition {
  const mapPosition = SPATIAL_POSITION_BY_CODE[code];
  if (!mapPosition) {
    throw new Error(`Posição espacial SVG ausente no catálogo para o ambiente "${code}"`);
  }
  return { code, name, type, capacity, isActive: true, blockCode, floorLevel, mapPosition };
}

/** 23 ambientes oficiais UNIFIO: 12 salas acadêmicas + 11 pontos físicos do campus com SVG real. */
export const SEED_ENVIRONMENTS: readonly SeedEnvironmentDefinition[] = [
  createSeedEnvironment('102', 'Sala de Aula 102 | Central 01', EnvironmentType.CLASSROOM, 45, '1', 0),
  createSeedEnvironment('104', 'Lab. Inf. 104 - LAB. INFORMÁTICA | Central 01', EnvironmentType.LABORATORY, 40, '1', 0),
  createSeedEnvironment('b1-sec', 'Secretaria & Central do Aluno', EnvironmentType.OTHER, 30, '1', 0),
  createSeedEnvironment('208', 'Sala de Aula 208 | Central 02', EnvironmentType.CLASSROOM, 45, '2', 0),
  createSeedEnvironment('210', 'Sala de Aula 210 | Central 02', EnvironmentType.CLASSROOM, 45, '2', 0),
  createSeedEnvironment('b3-anfiteatro', 'Anfiteatro do Bloco 3', EnvironmentType.AUDITORIUM, 160, '3', 0),
  createSeedEnvironment('305', 'Sala de Aula 305 | Central 03', EnvironmentType.CLASSROOM, 50, '3', 0),
  createSeedEnvironment('b3-apoio', 'Sala 302 • Apoio Bloco 3', EnvironmentType.OTHER, 45, '3', 0),
  createSeedEnvironment('b4-biblio', 'Biblioteca Central UNIFIO', EnvironmentType.OTHER, 120, '4', 0),
  createSeedEnvironment('b4-402', 'Sala 402 (Bloco 4)', EnvironmentType.CLASSROOM, 45, '4', 0),
  createSeedEnvironment('b5-lab', 'Lab. Engenharias (Bloco 5)', EnvironmentType.LABORATORY, 30, '5', 0),
  createSeedEnvironment('b5-502', 'Sala 502 (Bloco 5)', EnvironmentType.CLASSROOM, 50, '5', 0),
  createSeedEnvironment('giovanelli', 'Giovanelli Express • Cantina', EnvironmentType.OTHER, 80, 'CONVIVENCIA', 0),
  createSeedEnvironment('b6-odonto', 'Clínica Odontológica & Saúde', EnvironmentType.LABORATORY, 30, '6', 0),
  createSeedEnvironment('b6-602', 'Sala 602 • Saúde (Bloco 6)', EnvironmentType.CLASSROOM, 45, '6', 0),
  createSeedEnvironment('lasp', 'LASP • Laboratório de Solos', EnvironmentType.LABORATORY, 25, 'LASP', 0),
  createSeedEnvironment('705', 'Lab. Didático 705 - LAB DE INFORMÁTICA | Central 07', EnvironmentType.LABORATORY, 40, '7', 0),
  createSeedEnvironment('709', 'Lab. Inf. 709 - LAB. INFORMÁTICA | Central 07', EnvironmentType.LABORATORY, 40, '7', 0),
  createSeedEnvironment('711', 'Lab. Inf. 711 - LAB. INFORMÁTICA | Central 07', EnvironmentType.LABORATORY, 40, '7', 1),
  createSeedEnvironment('712', 'Lab. Inf. 712 - LAB. INFORMÁTICA | Central 07', EnvironmentType.LABORATORY, 40, '7', 1),
  createSeedEnvironment('713', 'Lab. Inf. 713 - LAB. INFORMÁTICA | Central 07', EnvironmentType.LABORATORY, 35, '7', 1),
  createSeedEnvironment('725', 'Sala de Aula 725 | Central 07', EnvironmentType.CLASSROOM, 50, '7', 2),
  createSeedEnvironment('730', 'Lab. Inf. 730 - Laboratório de Informática | Central 07', EnvironmentType.LABORATORY, 40, '7', 3),
];
