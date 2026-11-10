import { AuditOrigin, EnvironmentType, Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';
import { auditRepository } from '../repositories/audit.repository';
import { AppError } from '../utils/errors';
import { emitOccupancyUpdated } from '../websocket/socket';

export class CrudService {
  // ==========================================
  // BLOCOS (Blocks)
  // ==========================================
  async listBlocks(includeInactive = true) {
    return prisma.block.findMany({
      where: includeInactive ? {} : { isActive: true },
      include: {
        floors: {
          orderBy: { level: 'asc' },
          include: {
            environments: {
              orderBy: { code: 'asc' },
            },
          },
        },
      },
      orderBy: { code: 'asc' },
    });
  }

  async createBlock(
    data: { code: string; name: string; description?: string },
    adminUserId: string
  ) {
    const block = await prisma.block.create({
      data: {
        code: data.code.trim(),
        name: data.name.trim(),
        description: data.description?.trim() || null,
        isActive: true,
      },
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: 'BLOCK_CREATED',
      entityName: 'Block',
      entityId: block.id,
      description: `Bloco cadastrado: ${block.name} (Código ${block.code})`,
      userId: adminUserId,
    });

    return block;
  }

  async toggleBlockActive(id: string, isActive: boolean, adminUserId: string) {
    const block = await prisma.block.update({
      where: { id },
      data: { isActive },
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: isActive ? 'BLOCK_ACTIVATED' : 'BLOCK_DEACTIVATED',
      entityName: 'Block',
      entityId: block.id,
      description: `Bloco ${block.code} (${block.name}) ${isActive ? 'reativado' : 'desativado logicamente'}`,
      userId: adminUserId,
    });

    emitOccupancyUpdated({
      reason: `Status do Bloco ${block.code} alterado`,
      trigger: 'CRUD_UPDATE',
      occurredAt: new Date().toISOString(),
    });

    return block;
  }

  // ==========================================
  // ANDARES (Floors)
  // ==========================================
  async listFloors(blockId?: string) {
    return prisma.floor.findMany({
      where: blockId ? { blockId } : {},
      include: {
        block: true,
        environments: {
          orderBy: { code: 'asc' },
        },
      },
      orderBy: [{ block: { code: 'asc' } }, { level: 'asc' }],
    });
  }

  async createFloor(
    data: { blockId: string; level: number; name: string },
    adminUserId: string
  ) {
    const floor = await prisma.floor.create({
      data: {
        blockId: data.blockId,
        level: data.level,
        name: data.name.trim(),
      },
      include: { block: true },
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: 'FLOOR_CREATED',
      entityName: 'Floor',
      entityId: floor.id,
      description: `Andar cadastrado: ${floor.name} (Nível ${floor.level}) no ${floor.block.name}`,
      userId: adminUserId,
    });

    return floor;
  }

  // ==========================================
  // AMBIENTES (Environments - Regra D10/D11)
  // ==========================================
  async listEnvironments() {
    return prisma.environment.findMany({
      include: {
        floor: {
          include: {
            block: true,
          },
        },
      },
      orderBy: { code: 'asc' },
    });
  }

  async createEnvironment(
    data: {
      code: string;
      name: string;
      type: EnvironmentType;
      capacity?: number;
      floorId: string;
      mapPosition?: Prisma.InputJsonValue;
    },
    adminUserId: string
  ) {
    const code = data.code.trim();
    if (!/^\d{3}$/.test(code)) {
      throw new AppError(
        'O código do ambiente na UNIFIO deve possuir exatamente 3 dígitos (1º = Bloco, 2º = Andar, 3º = Sala - Regra D10/D11).',
        400,
        'INVALID_ENVIRONMENT_CODE'
      );
    }

    const env = await prisma.environment.create({
      data: {
        code,
        name: data.name.trim(),
        type: data.type,
        capacity: data.capacity ?? 40,
        floorId: data.floorId,
        isActive: true,
        mapPosition: data.mapPosition ?? { x: 1, y: 1, width: 1, height: 1 },
      },
      include: {
        floor: { include: { block: true } },
      },
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: 'ENVIRONMENT_CREATED',
      entityName: 'Environment',
      entityId: env.id,
      description: `Ambiente cadastrado: ${env.code} - ${env.name} (${env.floor.block.name}, ${env.floor.name})`,
      userId: adminUserId,
    });

    emitOccupancyUpdated({
      reason: `Novo ambiente cadastrado: Sala ${env.code}`,
      trigger: 'CRUD_UPDATE',
      occurredAt: new Date().toISOString(),
    });

    return env;
  }

  async toggleEnvironmentActive(id: string, isActive: boolean, adminUserId: string) {
    const env = await prisma.environment.update({
      where: { id },
      data: { isActive },
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: isActive ? 'ENVIRONMENT_ACTIVATED' : 'ENVIRONMENT_DEACTIVATED',
      entityName: 'Environment',
      entityId: env.id,
      description: `Ambiente ${env.code} (${env.name}) ${isActive ? 'ativado' : 'inativado administrativamente (RN06)'}`,
      userId: adminUserId,
    });

    emitOccupancyUpdated({
      reason: `Ambiente ${env.code} ${isActive ? 'ativado' : 'inativado'}`,
      trigger: 'CRUD_UPDATE',
      occurredAt: new Date().toISOString(),
    });

    return env;
  }

  // ==========================================
  // ENTIDADES ACADÊMICAS (Cursos, Professores, Disciplinas, Turmas, Aulas)
  // ==========================================
  async listAcademicCatalog() {
    const [courses, professors, subjects, classGroups, lessons] = await Promise.all([
      prisma.course.findMany({ orderBy: { name: 'asc' } }),
      prisma.professor.findMany({ orderBy: { name: 'asc' } }),
      prisma.subject.findMany({ orderBy: { name: 'asc' } }),
      prisma.classGroup.findMany({
        include: { course: true },
        orderBy: [{ semester: 'asc' }, { name: 'asc' }],
      }),
      prisma.lesson.findMany({
        where: { isActive: true },
        include: {
          subject: true,
          professor: true,
          classGroup: { include: { course: true } },
        },
        orderBy: { classGroup: { semester: 'asc' } },
      }),
    ]);

    return {
      courses,
      professors,
      subjects,
      classGroups,
      lessons,
    };
  }

  async createProfessor(
    data: { name: string; email?: string; registration?: string },
    adminUserId: string
  ) {
    const professor = await prisma.professor.create({
      data: {
        name: data.name.trim(),
        email: data.email?.trim() || null,
        registration: data.registration?.trim() || null,
        isActive: true,
      },
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: 'PROFESSOR_CREATED',
      entityName: 'Professor',
      entityId: professor.id,
      description: `Docente cadastrado: ${professor.name}`,
      userId: adminUserId,
    });

    return professor;
  }

  async createSubject(
    data: { code: string; name: string },
    adminUserId: string
  ) {
    const subject = await prisma.subject.create({
      data: {
        code: data.code.trim().toUpperCase(),
        name: data.name.trim(),
        isActive: true,
      },
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: 'SUBJECT_CREATED',
      entityName: 'Subject',
      entityId: subject.id,
      description: `Disciplina cadastrada: ${subject.code} - ${subject.name}`,
      userId: adminUserId,
    });

    return subject;
  }

  async createClassGroup(
    data: {
      name: string;
      semester: number;
      shift: string;
      year: number;
      courseId: string;
    },
    adminUserId: string
  ) {
    const classGroup = await prisma.classGroup.create({
      data: {
        name: data.name.trim(),
        semester: data.semester,
        shift: data.shift.trim().toUpperCase(),
        year: data.year,
        courseId: data.courseId,
        isActive: true,
      },
      include: { course: true },
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: 'CLASS_GROUP_CREATED',
      entityName: 'ClassGroup',
      entityId: classGroup.id,
      description: `Turma cadastrada: ${classGroup.name} (${classGroup.course.name} - ${classGroup.year})`,
      userId: adminUserId,
    });

    return classGroup;
  }

  async createLesson(
    data: {
      subjectId: string;
      professorId: string;
      classGroupId: string;
    },
    adminUserId: string
  ) {
    const lesson = await prisma.lesson.create({
      data: {
        subjectId: data.subjectId,
        professorId: data.professorId,
        classGroupId: data.classGroupId,
        isActive: true,
      },
      include: {
        subject: true,
        professor: true,
        classGroup: true,
      },
    });

    await auditRepository.create({
      origin: AuditOrigin.MANUAL_ADMIN,
      actionType: 'LESSON_CREATED',
      entityName: 'Lesson',
      entityId: lesson.id,
      description: `Vínculo de aula criado: ${lesson.subject.name} - ${lesson.professor.name} (${lesson.classGroup.name})`,
      userId: adminUserId,
    });

    return lesson;
  }
}

export const crudService = new CrudService();

