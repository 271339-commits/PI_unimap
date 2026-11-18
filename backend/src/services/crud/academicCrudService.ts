import { AuditOrigin } from '@prisma/client';
import {
  academicRepository,
  CreateClassGroupInput,
  CreateLessonInput,
  CreateProfessorInput,
  CreateSubjectInput,
} from '../../repositories/academic.repository';
import { auditRepository } from '../../repositories/audit.repository';

export type {
  CreateProfessorInput,
  CreateSubjectInput,
  CreateClassGroupInput,
  CreateLessonInput,
};

async function recordAdminAudit(
  actionType: string,
  entityName: string,
  entityId: string,
  description: string,
  userId: string
) {
  return auditRepository.create({
    origin: AuditOrigin.MANUAL_ADMIN,
    actionType,
    entityName,
    entityId,
    description,
    userId,
  });
}

/**
 * Lista o catálogo acadêmico completo (cursos, docentes, disciplinas, turmas e aulas ativas).
 */
export async function listAcademicCatalog() {
  return academicRepository.findAcademicCatalog();
}

/**
 * Cadastra um novo docente com normalização de campos e auditoria administrativa.
 */
export async function createProfessor(data: CreateProfessorInput, adminUserId: string) {
  const professor = await academicRepository.createProfessor({
    name: data.name.trim(),
    email: data.email?.trim() || null,
    registration: data.registration?.trim() || null,
  });

  await recordAdminAudit(
    'PROFESSOR_CREATED',
    'Professor',
    professor.id,
    `Docente cadastrado: ${professor.name}`,
    adminUserId
  );

  return professor;
}

/**
 * Cadastra uma nova disciplina normalizando o código em caixa alta e registrando auditoria.
 */
export async function createSubject(data: CreateSubjectInput, adminUserId: string) {
  const subject = await academicRepository.createSubject({
    code: data.code.trim().toUpperCase(),
    name: data.name.trim(),
  });

  await recordAdminAudit(
    'SUBJECT_CREATED',
    'Subject',
    subject.id,
    `Disciplina cadastrada: ${subject.code} - ${subject.name}`,
    adminUserId
  );

  return subject;
}

/**
 * Cadastra uma nova turma normalizando turno em caixa alta e registrando auditoria.
 */
export async function createClassGroup(data: CreateClassGroupInput, adminUserId: string) {
  const classGroup = await academicRepository.createClassGroup({
    name: data.name.trim(),
    semester: data.semester,
    shift: data.shift.trim().toUpperCase(),
    year: data.year,
    courseId: data.courseId,
  });

  await recordAdminAudit(
    'CLASS_GROUP_CREATED',
    'ClassGroup',
    classGroup.id,
    `Turma cadastrada: ${classGroup.name} (${classGroup.course.name} - ${classGroup.year})`,
    adminUserId
  );

  return classGroup;
}

/**
 * Cria o vínculo de aula (disciplina, docente e turma) e registra auditoria administrativa.
 */
export async function createLesson(data: CreateLessonInput, adminUserId: string) {
  const lesson = await academicRepository.createLesson({
    subjectId: data.subjectId,
    professorId: data.professorId,
    classGroupId: data.classGroupId,
  });

  await recordAdminAudit(
    'LESSON_CREATED',
    'Lesson',
    lesson.id,
    `Vínculo de aula criado: ${lesson.subject.name} - ${lesson.professor.name} (${lesson.classGroup.name})`,
    adminUserId
  );

  return lesson;
}

export const academicCrudService = {
  listAcademicCatalog,
  createProfessor,
  createSubject,
  createClassGroup,
  createLesson,
};
