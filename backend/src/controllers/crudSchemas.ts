import { EnvironmentType } from '@prisma/client';
import { z } from 'zod';

export const createBlockSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(2),
  description: z.string().optional(),
});

export const createFloorSchema = z.object({
  blockId: z.string().uuid(),
  level: z.number().int().min(0).max(20),
  name: z.string().min(2),
});

export const environmentMapPositionSchema = z.object({
  originX: z.number().finite(),
  originY: z.number().finite(),
  rotationDeg: z.number().finite(),
  localX: z.number().finite(),
  localY: z.number().finite(),
  routeWaypoints: z.array(z.tuple([z.number().finite(), z.number().finite()])).optional(),
  shortLabel: z.string().min(1).optional(),
  blockFilterKey: z.string().min(1).optional(),
  walkTime: z.string().min(1).optional(),
  sector: z.string().min(1).optional(),
});

export const createEnvironmentSchema = z.object({
  code: z.string().regex(/^\d{3}$/, 'O código deve ter 3 dígitos (Ex: 208, 709, 712)'),
  name: z.string().min(2),
  type: z.nativeEnum(EnvironmentType).default(EnvironmentType.CLASSROOM),
  capacity: z.number().int().positive().optional(),
  floorId: z.string().uuid(),
  mapPosition: environmentMapPositionSchema.optional(),
});

export const createProfessorSchema = z.object({
  name: z.string().min(3),
  email: z.string().email().optional().or(z.literal('')),
  registration: z.string().optional(),
});

export const createSubjectSchema = z.object({
  code: z.string().min(2),
  name: z.string().min(3),
});

export const createClassGroupSchema = z.object({
  name: z.string().min(2),
  semester: z.number().int().min(1).max(12),
  shift: z.string().min(2),
  year: z.number().int().min(2020).max(2050),
  courseId: z.string().uuid(),
});

export const createLessonSchema = z.object({
  subjectId: z.string().uuid(),
  professorId: z.string().uuid(),
  classGroupId: z.string().uuid(),
});

export const toggleActiveSchema = z.object({
  isActive: z.boolean(),
});
