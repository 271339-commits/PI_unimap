import type {
  SeedClassGroupDefinition,
  SeedCourseDefinition,
  SeedProfessorDefinition,
  SeedSubjectDefinition,
} from './types';

/** 3. Curso e Todas as 9 Turmas Oficiais de Engenharia de Software (PDF UNIFIO). */
export const SEED_COURSES: readonly SeedCourseDefinition[] = [
  { code: 'ES', name: 'Engenharia de Software', isActive: true },
];

export const SEED_CLASS_GROUPS: readonly SeedClassGroupDefinition[] = [
  { name: '2º Termo A', semester: 2, shift: 'NOTURNO', year: 2026, courseCode: 'ES' },
  { name: '2º Termo B', semester: 2, shift: 'NOTURNO', year: 2026, courseCode: 'ES' },
  { name: '2º Termo C', semester: 2, shift: 'NOTURNO', year: 2026, courseCode: 'ES' },
  { name: '4º Termo A', semester: 4, shift: 'NOTURNO', year: 2026, courseCode: 'ES' },
  { name: '4º Termo B', semester: 4, shift: 'NOTURNO', year: 2026, courseCode: 'ES' },
  { name: '4º Termo C', semester: 4, shift: 'NOTURNO', year: 2026, courseCode: 'ES' },
  { name: '6º Termo A', semester: 6, shift: 'NOTURNO', year: 2026, courseCode: 'ES' },
  { name: '6º Termo B', semester: 6, shift: 'NOTURNO', year: 2026, courseCode: 'ES' },
  { name: '8º Termo', semester: 8, shift: 'NOTURNO', year: 2026, courseCode: 'ES' },
];

/** 4. Professores do Curso de Engenharia de Software (DOC-2001 a DOC-2017). */
export const SEED_PROFESSORS: readonly SeedProfessorDefinition[] = [
  {
    name: 'Henrique Almeida Prado',
    email: 'henrique.almeida@unifio.edu.br',
    registration: 'DOC-2001',
    userEmail: 'henrique.almeida@unifio.edu.br',
  },
  { name: 'Eduardo Tavares Monteiro', registration: 'DOC-2002' },
  { name: 'Leonardo Barros Nogueira', registration: 'DOC-2003' },
  { name: 'Camila Vasconcelos Dias', registration: 'DOC-2004' },
  { name: 'Beatriz Moreira Fontes', registration: 'DOC-2005' },
  { name: 'Larissa Pacheco Siqueira', registration: 'DOC-2006' },
  { name: 'Gustavo Peixoto Azevedo', registration: 'DOC-2007' },
  { name: 'Fernanda Lacerda Campos', registration: 'DOC-2008' },
  { name: 'Rafael Abrantes Silveira', registration: 'DOC-2009' },
  { name: 'Roberto Magalhães Teixeira', registration: 'DOC-2010' },
  { name: 'Daniel Medeiros Cavalcanti', registration: 'DOC-2011' },
  { name: 'Helena Guimarães Porto', registration: 'DOC-2012' },
  { name: 'Alexandre Borges Santana', registration: 'DOC-2013' },
  { name: 'Matheus Farias Coutinho', registration: 'DOC-2014' },
  {
    name: 'Carlos Alberto Mendes',
    email: 'carlos.mendes@unifio.edu.br',
    registration: 'DOC-2015',
    userEmail: 'carlos.mendes@unifio.edu.br',
  },
  { name: 'Renata Valente Figueiredo', registration: 'DOC-2016' },
  { name: 'Patrícia Dantas Rezende', registration: 'DOC-2017' },
];

/** 5. Disciplinas Reais do Curso de Engenharia de Software (PDF UNIFIO). */
export const SEED_SUBJECTS: readonly SeedSubjectDefinition[] = [
  { code: 'ES-REQ', name: 'Engenharia de Requisitos' },
  { code: 'ES-PI2', name: '[PR] Projeto Integrador II' },
  { code: 'ES-LPC', name: '[PR] Laboratório de Programação de Computadores' },
  { code: 'ES-RDP', name: 'Resolução Diferenciada de Problemas' },
  { code: 'ES-EMP', name: '[EA] Empreendedorismo' },
  { code: 'ES-DIR', name: '[EA] Direito Aplicado ao Empreendedorismo e Inovação' },
  { code: 'ES-PDW', name: '[PR] Padrões de Desenvolvimento Web' },
  { code: 'ES-PI4', name: '[PR] Projeto Integrador IV' },
  { code: 'ES-ABD', name: '[PR] Arquitetura e Administração de Banco de Dados' },
  { code: 'ES-FRS', name: 'D1-Fundamentos de Redes e Segurança' },
  { code: 'ES-CAP', name: 'D1-Códigos de Alta Performance' },
  { code: 'ES-VVS', name: 'Verificação e Validação de Software' },
  { code: 'ES-CCS', name: '[PR] Computação Cognitiva e Semântica' },
  { code: 'ES-GCE', name: 'D1-Gerência de Configuração e Evolução de Software' },
  { code: 'ES-PI6', name: '[PR] Projeto Integrador VI' },
  { code: 'ES-SCD', name: 'D1-Sensores e Circuitos Digitais' },
  { code: 'ES-TG', name: 'Trabalho de Graduação' },
  { code: 'ES-PI8', name: '[PR] Projeto Integrador VIII' },
  { code: 'ES-SDC', name: 'Sistemas Distribuídos e Cloud Computing' },
  { code: 'ES-OPT', name: 'Optativa' },
  { code: 'ES-FIL', name: '[EA] Filosofia e Ética' },
  { code: 'ES-MET', name: '[EA] Metodologia Científica' },
];
