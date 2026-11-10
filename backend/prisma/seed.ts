import {
  PrismaClient,
  Role,
  EnvironmentType,
  ImpedimentSeverity,
  OperationalChangeType,
  AuditOrigin,
} from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  console.log('🌱 Iniciando seed oficial UNIFIO (Engenharia de Software - Grade Completa)...');

  await prisma.auditHistory.deleteMany();
  await prisma.operationalChange.deleteMany();
  await prisma.impediment.deleteMany();
  await prisma.schedule.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.classGroup.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.professor.deleteMany();
  await prisma.course.deleteMany();
  await prisma.environment.deleteMany();
  await prisma.floor.deleteMany();
  await prisma.block.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('Unifio@2026', 10);

  // 1. Usuários (Coordenação Admin, Professores e Aluno)
  const adminUser = await prisma.user.create({
    data: {
      name: 'Coordenação Engenharia de Software',
      email: 'coord.es@unifio.edu.br',
      passwordHash,
      role: Role.ADMIN,
      isActive: true,
    },
  });

  const userCarlos = await prisma.user.create({
    data: {
      name: 'Prof. Carlos Alberto Mendes',
      email: 'carlos.mendes@unifio.edu.br',
      passwordHash,
      role: Role.PROFESSOR,
      isActive: true,
    },
  });

  const userHenrique = await prisma.user.create({
    data: {
      name: 'Prof. Henrique Almeida Prado',
      email: 'henrique.almeida@unifio.edu.br',
      passwordHash,
      role: Role.PROFESSOR,
      isActive: true,
    },
  });

  await prisma.user.create({
    data: {
      name: 'Aluno Engenharia de Software',
      email: 'aluno.es@unifio.edu.br',
      passwordHash,
      role: Role.STUDENT,
      isActive: true,
    },
  });

  // 2. Estrutura Física Oficial UNIFIO (Blocos 1, 2, 3 e 7)
  const block1 = await prisma.block.create({
    data: {
      code: '1',
      name: 'Bloco 1 - Central 01',
      description: 'Administração, Secretaria Acadêmica, Salas e Laboratórios Central 01',
      isActive: true,
    },
  });

  const block2 = await prisma.block.create({
    data: {
      code: '2',
      name: 'Bloco 2 - Central 02',
      description: 'Bloco Acadêmico Central 02 - Engenharia de Software e TI',
      isActive: true,
    },
  });

  const block3 = await prisma.block.create({
    data: {
      code: '3',
      name: 'Bloco 3 - Central 03',
      description: 'Bloco Acadêmico Central 03 - Salas Multiuso e Anfiteatro',
      isActive: true,
    },
  });

  const block7 = await prisma.block.create({
    data: {
      code: '7',
      name: 'Bloco 7 - Central 07',
      description: 'Complexo de Laboratórios de Informática e Salas de Engenharia de Software',
      isActive: true,
    },
  });

  // Andares
  const floor1_0 = await prisma.floor.create({
    data: { level: 0, name: 'Térreo (Central 01)', blockId: block1.id },
  });
  const floor2_0 = await prisma.floor.create({
    data: { level: 0, name: 'Térreo (Central 02)', blockId: block2.id },
  });
  const floor3_0 = await prisma.floor.create({
    data: { level: 0, name: 'Térreo (Central 03)', blockId: block3.id },
  });
  const floor7_0 = await prisma.floor.create({
    data: { level: 0, name: 'Térreo (Central 07)', blockId: block7.id },
  });
  const floor7_1 = await prisma.floor.create({
    data: { level: 1, name: '1º Andar (Central 07)', blockId: block7.id },
  });
  const floor7_2 = await prisma.floor.create({
    data: { level: 2, name: '2º Andar (Central 07)', blockId: block7.id },
  });
  const floor7_3 = await prisma.floor.create({
    data: { level: 3, name: '3º Andar (Central 07)', blockId: block7.id },
  });

  // Ambientes Reais do Documento Oficial de Engenharia de Software UNIFIO
  const env102 = await prisma.environment.create({
    data: {
      code: '102',
      name: 'Sala de Aula 102 | Central 01',
      type: EnvironmentType.CLASSROOM,
      capacity: 45,
      isActive: true,
      floorId: floor1_0.id,
      mapPosition: { block: 1, slot: 1 },
    },
  });

  const env104 = await prisma.environment.create({
    data: {
      code: '104',
      name: 'Lab. Inf. 104 - LAB. INFORMÁTICA | Central 01',
      type: EnvironmentType.LABORATORY,
      capacity: 40,
      isActive: true,
      floorId: floor1_0.id,
      mapPosition: { block: 1, slot: 2 },
    },
  });

  const env208 = await prisma.environment.create({
    data: {
      code: '208',
      name: 'Sala de Aula 208 | Central 02',
      type: EnvironmentType.CLASSROOM,
      capacity: 45,
      isActive: true,
      floorId: floor2_0.id,
      mapPosition: { block: 2, slot: 1 },
    },
  });

  const env210 = await prisma.environment.create({
    data: {
      code: '210',
      name: 'Sala de Aula 210 | Central 02',
      type: EnvironmentType.CLASSROOM,
      capacity: 45,
      isActive: true,
      floorId: floor2_0.id,
      mapPosition: { block: 2, slot: 2 },
    },
  });

  const env305 = await prisma.environment.create({
    data: {
      code: '305',
      name: 'Sala de Aula 305 | Central 03',
      type: EnvironmentType.CLASSROOM,
      capacity: 50,
      isActive: true,
      floorId: floor3_0.id,
      mapPosition: { block: 3, slot: 1 },
    },
  });

  const env705 = await prisma.environment.create({
    data: {
      code: '705',
      name: 'Lab. Didático 705 - LAB DE INFORMÁTICA | Central 07',
      type: EnvironmentType.LABORATORY,
      capacity: 40,
      isActive: true,
      floorId: floor7_0.id,
      mapPosition: { block: 7, slot: 1 },
    },
  });

  const env709 = await prisma.environment.create({
    data: {
      code: '709',
      name: 'Lab. Inf. 709 - LAB. INFORMÁTICA | Central 07',
      type: EnvironmentType.LABORATORY,
      capacity: 40,
      isActive: true,
      floorId: floor7_0.id,
      mapPosition: { block: 7, slot: 2 },
    },
  });

  const env711 = await prisma.environment.create({
    data: {
      code: '711',
      name: 'Lab. Inf. 711 - LAB. INFORMÁTICA | Central 07',
      type: EnvironmentType.LABORATORY,
      capacity: 40,
      isActive: true,
      floorId: floor7_1.id,
      mapPosition: { block: 7, slot: 3 },
    },
  });

  const env712 = await prisma.environment.create({
    data: {
      code: '712',
      name: 'Lab. Inf. 712 - LAB. INFORMÁTICA | Central 07',
      type: EnvironmentType.LABORATORY,
      capacity: 40,
      isActive: true,
      floorId: floor7_1.id,
      mapPosition: { block: 7, slot: 4 },
    },
  });

  const env713 = await prisma.environment.create({
    data: {
      code: '713',
      name: 'Lab. Inf. 713 - LAB. INFORMÁTICA | Central 07',
      type: EnvironmentType.LABORATORY,
      capacity: 35,
      isActive: true,
      floorId: floor7_1.id,
      mapPosition: { block: 7, slot: 5 },
    },
  });

  const env725 = await prisma.environment.create({
    data: {
      code: '725',
      name: 'Sala de Aula 725 | Central 07',
      type: EnvironmentType.CLASSROOM,
      capacity: 50,
      isActive: true,
      floorId: floor7_2.id,
      mapPosition: { block: 7, slot: 6 },
    },
  });

  const env730 = await prisma.environment.create({
    data: {
      code: '730',
      name: 'Lab. Inf. 730 - Laboratório de Informática | Central 07',
      type: EnvironmentType.LABORATORY,
      capacity: 40,
      isActive: true,
      floorId: floor7_3.id,
      mapPosition: { block: 7, slot: 7 },
    },
  });

  // 3. Curso e Todas as 8 Turmas Oficiais de Engenharia de Software (PDF UNIFIO)
  const courseES = await prisma.course.create({
    data: {
      code: 'ES',
      name: 'Engenharia de Software',
      isActive: true,
    },
  });

  const cg2A = await prisma.classGroup.create({
    data: { name: '2º Termo A', semester: 2, shift: 'NOTURNO', year: 2026, courseId: courseES.id },
  });
  const cg2B = await prisma.classGroup.create({
    data: { name: '2º Termo B', semester: 2, shift: 'NOTURNO', year: 2026, courseId: courseES.id },
  });
  const cg2C = await prisma.classGroup.create({
    data: { name: '2º Termo C', semester: 2, shift: 'NOTURNO', year: 2026, courseId: courseES.id },
  });
  const cg4A = await prisma.classGroup.create({
    data: { name: '4º Termo A', semester: 4, shift: 'NOTURNO', year: 2026, courseId: courseES.id },
  });
  const cg4B = await prisma.classGroup.create({
    data: { name: '4º Termo B', semester: 4, shift: 'NOTURNO', year: 2026, courseId: courseES.id },
  });
  const cg4C = await prisma.classGroup.create({
    data: { name: '4º Termo C', semester: 4, shift: 'NOTURNO', year: 2026, courseId: courseES.id },
  });
  const cg6A = await prisma.classGroup.create({
    data: { name: '6º Termo A', semester: 6, shift: 'NOTURNO', year: 2026, courseId: courseES.id },
  });
  const cg6B = await prisma.classGroup.create({
    data: { name: '6º Termo B', semester: 6, shift: 'NOTURNO', year: 2026, courseId: courseES.id },
  });
  const cg8A = await prisma.classGroup.create({
    data: { name: '8º Termo', semester: 8, shift: 'NOTURNO', year: 2026, courseId: courseES.id },
  });

  // 4. Professores Fictícios do Curso de Engenharia de Software
  const profHenrique = await prisma.professor.create({
    data: {
      name: 'Henrique Almeida Prado',
      email: 'henrique.almeida@unifio.edu.br',
      registration: 'DOC-2001',
      userId: userHenrique.id,
    },
  });
  const profEduardo = await prisma.professor.create({
    data: { name: 'Eduardo Tavares Monteiro', registration: 'DOC-2002' },
  });
  const profLeonardo = await prisma.professor.create({
    data: { name: 'Leonardo Barros Nogueira', registration: 'DOC-2003' },
  });
  const profCamila = await prisma.professor.create({
    data: { name: 'Camila Vasconcelos Dias', registration: 'DOC-2004' },
  });
  const profBeatriz = await prisma.professor.create({
    data: { name: 'Beatriz Moreira Fontes', registration: 'DOC-2005' },
  });
  const profLarissa = await prisma.professor.create({
    data: { name: 'Larissa Pacheco Siqueira', registration: 'DOC-2006' },
  });
  const profGustavo = await prisma.professor.create({
    data: { name: 'Gustavo Peixoto Azevedo', registration: 'DOC-2007' },
  });
  const profFernanda = await prisma.professor.create({
    data: { name: 'Fernanda Lacerda Campos', registration: 'DOC-2008' },
  });
  const profRafael = await prisma.professor.create({
    data: { name: 'Rafael Abrantes Silveira', registration: 'DOC-2009' },
  });
  const profRoberto = await prisma.professor.create({
    data: { name: 'Roberto Magalhães Teixeira', registration: 'DOC-2010' },
  });
  const profDaniel = await prisma.professor.create({
    data: { name: 'Daniel Medeiros Cavalcanti', registration: 'DOC-2011' },
  });
  const profHelena = await prisma.professor.create({
    data: { name: 'Helena Guimarães Porto', registration: 'DOC-2012' },
  });
  const profAlexandre = await prisma.professor.create({
    data: { name: 'Alexandre Borges Santana', registration: 'DOC-2013' },
  });
  const profMatheus = await prisma.professor.create({
    data: { name: 'Matheus Farias Coutinho', registration: 'DOC-2014' },
  });
  const profCarlos = await prisma.professor.create({
    data: {
      name: 'Carlos Alberto Mendes',
      email: 'carlos.mendes@unifio.edu.br',
      registration: 'DOC-2015',
      userId: userCarlos.id,
    },
  });
  const profRenata = await prisma.professor.create({
    data: { name: 'Renata Valente Figueiredo', registration: 'DOC-2016' },
  });
  const profPatricia = await prisma.professor.create({
    data: { name: 'Patrícia Dantas Rezende', registration: 'DOC-2017' },
  });

  // 5. Disciplinas Reais do Curso de Engenharia de Software (PDF UNIFIO)
  const subjReq = await prisma.subject.create({
    data: { code: 'ES-REQ', name: 'Engenharia de Requisitos' },
  });
  const subjPI2 = await prisma.subject.create({
    data: { code: 'ES-PI2', name: '[PR] Projeto Integrador II' },
  });
  const subjLPC = await prisma.subject.create({
    data: { code: 'ES-LPC', name: '[PR] Laboratório de Programação de Computadores' },
  });
  const subjRDP = await prisma.subject.create({
    data: { code: 'ES-RDP', name: 'Resolução Diferenciada de Problemas' },
  });
  const subjEmp = await prisma.subject.create({
    data: { code: 'ES-EMP', name: '[EA] Empreendedorismo' },
  });
  const subjDir = await prisma.subject.create({
    data: { code: 'ES-DIR', name: '[EA] Direito Aplicado ao Empreendedorismo e Inovação' },
  });
  const subjPDW = await prisma.subject.create({
    data: { code: 'ES-PDW', name: '[PR] Padrões de Desenvolvimento Web' },
  });
  const subjPI4 = await prisma.subject.create({
    data: { code: 'ES-PI4', name: '[PR] Projeto Integrador IV' },
  });
  const subjABD = await prisma.subject.create({
    data: { code: 'ES-ABD', name: '[PR] Arquitetura e Administração de Banco de Dados' },
  });
  const subjFRS = await prisma.subject.create({
    data: { code: 'ES-FRS', name: 'D1-Fundamentos de Redes e Segurança' },
  });
  const subjCAP = await prisma.subject.create({
    data: { code: 'ES-CAP', name: 'D1-Códigos de Alta Performance' },
  });
  const subjVVS = await prisma.subject.create({
    data: { code: 'ES-VVS', name: 'Verificação e Validação de Software' },
  });
  const subjCCS = await prisma.subject.create({
    data: { code: 'ES-CCS', name: '[PR] Computação Cognitiva e Semântica' },
  });
  const subjGCE = await prisma.subject.create({
    data: { code: 'ES-GCE', name: 'D1-Gerência de Configuração e Evolução de Software' },
  });
  const subjPI6 = await prisma.subject.create({
    data: { code: 'ES-PI6', name: '[PR] Projeto Integrador VI' },
  });
  const subjSCD = await prisma.subject.create({
    data: { code: 'ES-SCD', name: 'D1-Sensores e Circuitos Digitais' },
  });
  const subjTG = await prisma.subject.create({
    data: { code: 'ES-TG', name: 'Trabalho de Graduação' },
  });
  const subjPI8 = await prisma.subject.create({
    data: { code: 'ES-PI8', name: '[PR] Projeto Integrador VIII' },
  });
  const subjSDC = await prisma.subject.create({
    data: { code: 'ES-SDC', name: 'Sistemas Distribuídos e Cloud Computing' },
  });
  const subjOpt = await prisma.subject.create({
    data: { code: 'ES-OPT', name: 'Optativa' },
  });
  const subjFil = await prisma.subject.create({
    data: { code: 'ES-FIL', name: '[EA] Filosofia e Ética' },
  });
  const subjMet = await prisma.subject.create({
    data: { code: 'ES-MET', name: '[EA] Metodologia Científica' },
  });

  const validFrom = new Date('2026-01-01T00:00:00.000-03:00');
  const validUntil = new Date('2026-12-31T23:59:59.999-03:00');

  // Helper para criar Lesson (ou reutilizar se já existir) e alocar os horários na sala
  async function scheduleClass(params: {
    classGroupId: string;
    subjectId: string;
    professorId: string;
    environmentId: string;
    dayOfWeek: number;
    slots: ('19:15-20:55' | '21:10-22:50')[];
  }) {
    const lesson = await prisma.lesson.upsert({
      where: {
        subjectId_professorId_classGroupId: {
          subjectId: params.subjectId,
          professorId: params.professorId,
          classGroupId: params.classGroupId,
        },
      },
      update: {},
      create: {
        subjectId: params.subjectId,
        professorId: params.professorId,
        classGroupId: params.classGroupId,
        isActive: true,
      },
    });

    const createdSchedules = [];
    for (const slot of params.slots) {
      const [startTime, endTime] = slot.split('-');
      const sched = await prisma.schedule.create({
        data: {
          lessonId: lesson.id,
          environmentId: params.environmentId,
          dayOfWeek: params.dayOfWeek,
          startTime,
          endTime,
          validFrom,
          validUntil,
          isActive: true,
        },
      });
      createdSchedules.push(sched);
    }
    return createdSchedules;
  }

  // =========================================================================
  // PÁGINA 1: 2º TERMO A -> Lab. Inf. 709 (Central 07)
  // =========================================================================
  await scheduleClass({ classGroupId: cg2A.id, subjectId: subjReq.id, professorId: profHenrique.id, environmentId: env709.id, dayOfWeek: 1, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2A.id, subjectId: subjPI2.id, professorId: profEduardo.id, environmentId: env709.id, dayOfWeek: 2, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2A.id, subjectId: subjLPC.id, professorId: profLeonardo.id, environmentId: env709.id, dayOfWeek: 3, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2A.id, subjectId: subjRDP.id, professorId: profCamila.id, environmentId: env709.id, dayOfWeek: 4, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2A.id, subjectId: subjEmp.id, professorId: profBeatriz.id, environmentId: env709.id, dayOfWeek: 5, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg2A.id, subjectId: subjDir.id, professorId: profLarissa.id, environmentId: env709.id, dayOfWeek: 5, slots: ['21:10-22:50'] });

  // =========================================================================
  // PÁGINA 2: 2º TERMO B -> Lab. Inf. 712 (Central 07)
  // =========================================================================
  await scheduleClass({ classGroupId: cg2B.id, subjectId: subjLPC.id, professorId: profLeonardo.id, environmentId: env712.id, dayOfWeek: 1, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2B.id, subjectId: subjReq.id, professorId: profHenrique.id, environmentId: env712.id, dayOfWeek: 2, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2B.id, subjectId: subjPI2.id, professorId: profEduardo.id, environmentId: env712.id, dayOfWeek: 3, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2B.id, subjectId: subjRDP.id, professorId: profGustavo.id, environmentId: env712.id, dayOfWeek: 4, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2B.id, subjectId: subjEmp.id, professorId: profBeatriz.id, environmentId: env712.id, dayOfWeek: 5, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg2B.id, subjectId: subjDir.id, professorId: profLarissa.id, environmentId: env712.id, dayOfWeek: 5, slots: ['21:10-22:50'] });

  // =========================================================================
  // PÁGINA 3: 2º TERMO C -> Lab. Inf. 711 (Central 07)
  // =========================================================================
  await scheduleClass({ classGroupId: cg2C.id, subjectId: subjPI2.id, professorId: profEduardo.id, environmentId: env711.id, dayOfWeek: 1, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2C.id, subjectId: subjRDP.id, professorId: profFernanda.id, environmentId: env711.id, dayOfWeek: 2, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2C.id, subjectId: subjReq.id, professorId: profRafael.id, environmentId: env711.id, dayOfWeek: 3, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2C.id, subjectId: subjLPC.id, professorId: profLeonardo.id, environmentId: env711.id, dayOfWeek: 4, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg2C.id, subjectId: subjEmp.id, professorId: profBeatriz.id, environmentId: env711.id, dayOfWeek: 5, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg2C.id, subjectId: subjDir.id, professorId: profLarissa.id, environmentId: env711.id, dayOfWeek: 5, slots: ['21:10-22:50'] });

  // =========================================================================
  // PÁGINA 4: 4º TERMO A -> Lab. Inf. 104 (Central 01)
  // =========================================================================
  await scheduleClass({ classGroupId: cg4A.id, subjectId: subjPDW.id, professorId: profRoberto.id, environmentId: env104.id, dayOfWeek: 1, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4A.id, subjectId: subjPI4.id, professorId: profDaniel.id, environmentId: env104.id, dayOfWeek: 2, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4A.id, subjectId: subjABD.id, professorId: profHelena.id, environmentId: env104.id, dayOfWeek: 3, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4A.id, subjectId: subjFRS.id, professorId: profHelena.id, environmentId: env104.id, dayOfWeek: 4, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg4A.id, subjectId: subjCAP.id, professorId: profAlexandre.id, environmentId: env104.id, dayOfWeek: 4, slots: ['21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4A.id, subjectId: subjCAP.id, professorId: profAlexandre.id, environmentId: env104.id, dayOfWeek: 5, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg4A.id, subjectId: subjFRS.id, professorId: profHelena.id, environmentId: env104.id, dayOfWeek: 5, slots: ['21:10-22:50'] });

  // =========================================================================
  // PÁGINA 5: 4º TERMO B -> Lab. Inf. 730 (Central 07)
  // =========================================================================
  await scheduleClass({ classGroupId: cg4B.id, subjectId: subjABD.id, professorId: profHelena.id, environmentId: env730.id, dayOfWeek: 1, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4B.id, subjectId: subjFRS.id, professorId: profHelena.id, environmentId: env730.id, dayOfWeek: 2, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg4B.id, subjectId: subjCAP.id, professorId: profAlexandre.id, environmentId: env730.id, dayOfWeek: 2, slots: ['21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4B.id, subjectId: subjPDW.id, professorId: profRoberto.id, environmentId: env730.id, dayOfWeek: 3, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4B.id, subjectId: subjPI4.id, professorId: profDaniel.id, environmentId: env730.id, dayOfWeek: 4, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4B.id, subjectId: subjCAP.id, professorId: profAlexandre.id, environmentId: env730.id, dayOfWeek: 5, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg4B.id, subjectId: subjFRS.id, professorId: profHelena.id, environmentId: env730.id, dayOfWeek: 5, slots: ['21:10-22:50'] });

  // =========================================================================
  // PÁGINA 6: 4º TERMO C -> Lab. Didático 705 (Central 07)
  // =========================================================================
  await scheduleClass({ classGroupId: cg4C.id, subjectId: subjPI4.id, professorId: profDaniel.id, environmentId: env705.id, dayOfWeek: 1, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4C.id, subjectId: subjPDW.id, professorId: profRoberto.id, environmentId: env705.id, dayOfWeek: 2, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4C.id, subjectId: subjABD.id, professorId: profMatheus.id, environmentId: env705.id, dayOfWeek: 3, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4C.id, subjectId: subjCAP.id, professorId: profAlexandre.id, environmentId: env705.id, dayOfWeek: 4, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg4C.id, subjectId: subjFRS.id, professorId: profHelena.id, environmentId: env705.id, dayOfWeek: 4, slots: ['21:10-22:50'] });
  await scheduleClass({ classGroupId: cg4C.id, subjectId: subjCAP.id, professorId: profAlexandre.id, environmentId: env705.id, dayOfWeek: 5, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg4C.id, subjectId: subjFRS.id, professorId: profHelena.id, environmentId: env705.id, dayOfWeek: 5, slots: ['21:10-22:50'] });

  // =========================================================================
  // PÁGINA 7: 6º TERMO A -> Sala de Aula 208 (Central 02)
  // =========================================================================
  const schedulesRoom208 = [];
  schedulesRoom208.push(
    ...(await scheduleClass({ classGroupId: cg6A.id, subjectId: subjVVS.id, professorId: profRafael.id, environmentId: env208.id, dayOfWeek: 1, slots: ['19:15-20:55', '21:10-22:50'] })),
    ...(await scheduleClass({ classGroupId: cg6A.id, subjectId: subjCCS.id, professorId: profMatheus.id, environmentId: env208.id, dayOfWeek: 2, slots: ['19:15-20:55', '21:10-22:50'] })),
    ...(await scheduleClass({ classGroupId: cg6A.id, subjectId: subjGCE.id, professorId: profAlexandre.id, environmentId: env208.id, dayOfWeek: 3, slots: ['19:15-20:55'] })),
    ...(await scheduleClass({ classGroupId: cg6A.id, subjectId: subjPI6.id, professorId: profCarlos.id, environmentId: env208.id, dayOfWeek: 3, slots: ['21:10-22:50'] })),
    ...(await scheduleClass({ classGroupId: cg6A.id, subjectId: subjSCD.id, professorId: profHenrique.id, environmentId: env208.id, dayOfWeek: 4, slots: ['19:15-20:55'] })),
    ...(await scheduleClass({ classGroupId: cg6A.id, subjectId: subjPI6.id, professorId: profCarlos.id, environmentId: env208.id, dayOfWeek: 4, slots: ['21:10-22:50'] })),
    ...(await scheduleClass({ classGroupId: cg6A.id, subjectId: subjSCD.id, professorId: profHenrique.id, environmentId: env208.id, dayOfWeek: 5, slots: ['19:15-20:55'] })),
    ...(await scheduleClass({ classGroupId: cg6A.id, subjectId: subjGCE.id, professorId: profAlexandre.id, environmentId: env208.id, dayOfWeek: 5, slots: ['21:10-22:50'] }))
  );

  // =========================================================================
  // PÁGINA 8: 6º TERMO B -> Sala de Aula 725 (Central 07)
  // =========================================================================
  await scheduleClass({ classGroupId: cg6B.id, subjectId: subjCCS.id, professorId: profMatheus.id, environmentId: env725.id, dayOfWeek: 1, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg6B.id, subjectId: subjVVS.id, professorId: profRafael.id, environmentId: env725.id, dayOfWeek: 2, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg6B.id, subjectId: subjPI6.id, professorId: profCarlos.id, environmentId: env725.id, dayOfWeek: 3, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg6B.id, subjectId: subjGCE.id, professorId: profAlexandre.id, environmentId: env725.id, dayOfWeek: 3, slots: ['21:10-22:50'] });
  await scheduleClass({ classGroupId: cg6B.id, subjectId: subjPI6.id, professorId: profCarlos.id, environmentId: env725.id, dayOfWeek: 4, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg6B.id, subjectId: subjSCD.id, professorId: profHenrique.id, environmentId: env725.id, dayOfWeek: 4, slots: ['21:10-22:50'] });
  await scheduleClass({ classGroupId: cg6B.id, subjectId: subjSCD.id, professorId: profHenrique.id, environmentId: env725.id, dayOfWeek: 5, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg6B.id, subjectId: subjGCE.id, professorId: profAlexandre.id, environmentId: env725.id, dayOfWeek: 5, slots: ['21:10-22:50'] });

  // =========================================================================
  // PÁGINA 9: 8º TERMO -> Sala de Aula 102 (Central 01)
  // =========================================================================
  await scheduleClass({ classGroupId: cg8A.id, subjectId: subjTG.id, professorId: profFernanda.id, environmentId: env102.id, dayOfWeek: 1, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg8A.id, subjectId: subjPI8.id, professorId: profLeonardo.id, environmentId: env102.id, dayOfWeek: 2, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg8A.id, subjectId: subjSDC.id, professorId: profDaniel.id, environmentId: env102.id, dayOfWeek: 3, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg8A.id, subjectId: subjOpt.id, professorId: profEduardo.id, environmentId: env102.id, dayOfWeek: 4, slots: ['19:15-20:55', '21:10-22:50'] });
  await scheduleClass({ classGroupId: cg8A.id, subjectId: subjFil.id, professorId: profRenata.id, environmentId: env102.id, dayOfWeek: 5, slots: ['19:15-20:55'] });
  await scheduleClass({ classGroupId: cg8A.id, subjectId: subjMet.id, professorId: profPatricia.id, environmentId: env102.id, dayOfWeek: 5, slots: ['21:10-22:50'] });

  // 6. Cenário Operacional Ativo: Sala 208 (6º Termo A) com Impedimento no Projetor -> Transferida p/ Sala 210
  const now = new Date();
  const activeStartsAt = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const activeEndsAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  const impediment208 = await prisma.impediment.create({
    data: {
      environmentId: env208.id,
      severity: ImpedimentSeverity.BLOCKED,
      reason: 'Manutenção no projetor',
      startsAt: activeStartsAt,
      endsAt: activeEndsAt,
      createdByUserId: adminUser.id,
    },
  });

  for (const sched of schedulesRoom208) {
    await prisma.operationalChange.create({
      data: {
        scheduleId: sched.id,
        type: OperationalChangeType.ROOM_TRANSFER,
        destinationEnvironmentId: env210.id,
        reason: 'Manutenção no projetor',
        startsAt: activeStartsAt,
        endsAt: activeEndsAt,
        createdByUserId: adminUser.id,
        isActive: true,
      },
    });
  }

  // 7. Histórico Auditável Inicial
  await prisma.auditHistory.createMany({
    data: [
      {
        origin: AuditOrigin.AUTOMATIC_ENGINE,
        actionType: 'SHIFT_START',
        entityName: 'Schedule',
        entityId: env709.id,
        description: '19:15 [Em Aula] Transição Automática: início da grade oficial de Engenharia de Software (Salas 102, 104, 208/210, 705, 709, 711, 712, 725, 730)',
        occurredAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      },
      {
        origin: AuditOrigin.MANUAL_ADMIN,
        actionType: 'IMPEDIMENT_CREATED',
        entityName: 'Impediment',
        entityId: impediment208.id,
        description: '21:05 [Impedido] Registro Manual (Admin): Sala 208 bloqueada temporariamente. Motivo: Manutenção no projetor',
        userId: adminUser.id,
        occurredAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      },
      {
        origin: AuditOrigin.MANUAL_ADMIN,
        actionType: 'ROOM_TRANSFER_REGISTERED',
        entityName: 'OperationalChange',
        entityId: env210.id,
        description: '21:05 [Transferência] Registro Manual (Admin): 208 -> 210 (6º Termo A). Motivo: Manutenção no projetor',
        userId: adminUser.id,
        occurredAt: new Date(now.getTime() - 119 * 60 * 1000),
      },
    ],
  });

  console.log('✅ Seed Oficial UNIFIO (9 páginas do PDF de Engenharia de Software) concluído!');
  console.log(
    `   - Salas criadas: ${[env102.code, env104.code, env208.code, env210.code, env305.code, env705.code, env709.code, env711.code, env712.code, env713.code, env725.code, env730.code].join(', ')}`
  );
}

main()
  .catch((error) => {
    console.error('❌ Erro ao executar seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
