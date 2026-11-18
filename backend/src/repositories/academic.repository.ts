import { prisma } from '../config/prisma';

export interface CreateProfessorInput {
  name: string;
  email?: string | null;
  registration?: string | null;
}

export interface CreateSubjectInput {
  code: string;
  name: string;
}

export interface CreateClassGroupInput {
  name: string;
  semester: number;
  shift: string;
  year: number;
  courseId: string;
}

export interface CreateLessonInput {
  subjectId: string;
  professorId: string;
  classGroupId: string;
}

/**
 * Repositório de persistência e consulta do catálogo acadêmico (cursos, docentes, disciplinas, turmas e aulas).
 */
export class AcademicRepository {
  async findAcademicCatalog() {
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

  async createProfessor(data: CreateProfessorInput) {
    return prisma.professor.create({
      data: {
        name: data.name.trim(),
        email: data.email?.trim() || null,
        registration: data.registration?.trim() || null,
        isActive: true,
      },
    });
  }

  async createSubject(data: CreateSubjectInput) {
    return prisma.subject.create({
      data: {
        code: data.code.trim().toUpperCase(),
        name: data.name.trim(),
        isActive: true,
      },
    });
  }

  async createClassGroup(data: CreateClassGroupInput) {
    return prisma.classGroup.create({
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
  }

  async createLesson(data: CreateLessonInput) {
    return prisma.lesson.create({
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
  }
}

export const academicRepository = new AcademicRepository();
