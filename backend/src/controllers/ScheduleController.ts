import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { scheduleService } from '../services/ScheduleService';

const createScheduleSchema = z.object({
  lessonId: z.string().uuid('lessonId inválido'),
  environmentId: z.string().uuid('environmentId inválido'),
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:mm obrigatório'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:mm obrigatório'),
  validFrom: z.string().optional(),
  validUntil: z.string().optional(),
});

export class ScheduleController {
  /**
   * GET /api/v1/schedules/config
   */
  async getScheduleConfig(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      res.status(200).json(scheduleService.getScheduleConfig());
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/schedules/agenda
   */
  async getAgenda(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dayOfWeek =
        typeof req.query.dayOfWeek === 'string' && req.query.dayOfWeek.trim() !== ''
          ? Number(req.query.dayOfWeek)
          : undefined;

      const professorId =
        typeof req.query.professorId === 'string' && req.query.professorId.trim()
          ? req.query.professorId.trim()
          : undefined;

      const classGroupId =
        typeof req.query.classGroupId === 'string' && req.query.classGroupId.trim()
          ? req.query.classGroupId.trim()
          : undefined;

      const environmentId =
        typeof req.query.environmentId === 'string' && req.query.environmentId.trim()
          ? req.query.environmentId.trim()
          : undefined;

      const search =
        typeof req.query.search === 'string' && req.query.search.trim()
          ? req.query.search.trim()
          : undefined;

      const at =
        typeof req.query.at === 'string' && req.query.at.trim()
          ? req.query.at.trim()
          : undefined;

      const agenda = await scheduleService.getAgenda({
        dayOfWeek: dayOfWeek !== undefined && !Number.isNaN(dayOfWeek) ? dayOfWeek : undefined,
        professorId,
        classGroupId,
        environmentId,
        search,
        at,
      });

      res.status(200).json(agenda);
    } catch (error) {
      next(error);
    }
  }

  /**
   * POST /api/v1/schedules
   */
  async createSchedule(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createScheduleSchema.parse(req.body);
      const created = await scheduleService.createSchedule(parsed, req.user!.sub);
      res.status(201).json(created);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/schedules/:id/deactivate
   */
  async deactivateSchedule(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const scheduleId = String(req.params.id);
      const updated = await scheduleService.deactivateSchedule(scheduleId, req.user!.sub);
      res.status(200).json(updated);
    } catch (error) {
      next(error);
    }
  }
}

export const scheduleController = new ScheduleController();

