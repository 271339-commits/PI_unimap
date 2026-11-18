import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { EnvironmentType } from '@prisma/client';
import { crudService } from '../services/CrudService';

const createBlockSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(2),
  description: z.string().optional(),
});

const createFloorSchema = z.object({
  blockId: z.string().uuid(),
  level: z.number().int().min(0).max(20),
  name: z.string().min(2),
});

const createEnvironmentSchema = z.object({
  code: z.string().regex(/^\d{3}$/, 'O código deve ter 3 dígitos (Ex: 208, 709, 712)'),
  name: z.string().min(2),
  type: z.nativeEnum(EnvironmentType).default(EnvironmentType.CLASSROOM),
  capacity: z.number().int().positive().optional(),
  floorId: z.string().uuid(),
});

const createProfessorSchema = z.object({
  name: z.string().min(3),
  email: z.string().email().optional().or(z.literal('')),
  registration: z.string().optional(),
});

const createSubjectSchema = z.object({
  code: z.string().min(2),
  name: z.string().min(3),
});

const createClassGroupSchema = z.object({
  name: z.string().min(2),
  semester: z.number().int().min(1).max(12),
  shift: z.string().min(2),
  year: z.number().int().min(2020).max(2050),
  courseId: z.string().uuid(),
});

const createLessonSchema = z.object({
  subjectId: z.string().uuid(),
  professorId: z.string().uuid(),
  classGroupId: z.string().uuid(),
});

const toggleActiveSchema = z.object({
  isActive: z.boolean(),
});

export class CrudController {
  // Blocos
  async listBlocks(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const blocks = await crudService.listBlocks(true);
      res.status(200).json({ blocks });
    } catch (error) {
      next(error);
    }
  }

  async createBlock(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createBlockSchema.parse(req.body);
      const block = await crudService.createBlock(parsed, req.user!.sub);
      res.status(201).json(block);
    } catch (error) {
      next(error);
    }
  }

  async toggleBlockActive(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = String(req.params.id);
      const parsed = toggleActiveSchema.parse(req.body ?? {});
      const block = await crudService.toggleBlockActive(id, parsed.isActive, req.user!.sub);
      res.status(200).json(block);
    } catch (error) {
      next(error);
    }
  }

  // Andares
  async listFloors(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const blockId = typeof req.query.blockId === 'string' ? req.query.blockId : undefined;
      const floors = await crudService.listFloors(blockId);
      res.status(200).json({ floors });
    } catch (error) {
      next(error);
    }
  }

  async createFloor(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createFloorSchema.parse(req.body);
      const floor = await crudService.createFloor(parsed, req.user!.sub);
      res.status(201).json(floor);
    } catch (error) {
      next(error);
    }
  }

  // Ambientes
  async listEnvironments(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const environments = await crudService.listEnvironments();
      res.status(200).json({ environments });
    } catch (error) {
      next(error);
    }
  }

  async createEnvironment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createEnvironmentSchema.parse(req.body);
      const env = await crudService.createEnvironment(parsed, req.user!.sub);
      res.status(201).json(env);
    } catch (error) {
      next(error);
    }
  }

  async toggleEnvironmentActive(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = String(req.params.id);
      const isActive = Boolean(req.body.isActive);
      const env = await crudService.toggleEnvironmentActive(id, isActive, req.user!.sub);
      res.status(200).json(env);
    } catch (error) {
      next(error);
    }
  }

  // Catálogo Acadêmico (Cursos, Professores, Disciplinas, Turmas, Aulas)
  async getAcademicCatalog(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const catalog = await crudService.listAcademicCatalog();
      res.status(200).json(catalog);
    } catch (error) {
      next(error);
    }
  }

  async createProfessor(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createProfessorSchema.parse(req.body);
      const professor = await crudService.createProfessor(parsed, req.user!.sub);
      res.status(201).json(professor);
    } catch (error) {
      next(error);
    }
  }

  async createSubject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createSubjectSchema.parse(req.body);
      const subject = await crudService.createSubject(parsed, req.user!.sub);
      res.status(201).json(subject);
    } catch (error) {
      next(error);
    }
  }

  async createClassGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createClassGroupSchema.parse(req.body);
      const classGroup = await crudService.createClassGroup(parsed, req.user!.sub);
      res.status(201).json(classGroup);
    } catch (error) {
      next(error);
    }
  }

  async createLesson(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createLessonSchema.parse(req.body);
      const lesson = await crudService.createLesson(parsed, req.user!.sub);
      res.status(201).json(lesson);
    } catch (error) {
      next(error);
    }
  }
}

export const crudController = new CrudController();

