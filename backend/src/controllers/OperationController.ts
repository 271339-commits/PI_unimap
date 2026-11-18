import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ImpedimentSeverity, OperationalChangeType } from '@prisma/client';
import { operationService } from '../services/OperationService';

const registerOperationSchema = z.object({
  scheduleId: z.string().uuid().optional(),
  originEnvironmentId: z.string().uuid().optional(),
  type: z.nativeEnum(OperationalChangeType),
  destinationEnvironmentId: z.string().uuid().optional(),
  reason: z.string().min(2, 'Informe o motivo da alteração'),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  dayOfWeek: z.number().int().min(0).max(6).optional(),
  referenceAt: z.string().optional(),
  applyOriginImpediment: z.boolean().optional(),
  impedimentSeverity: z.nativeEnum(ImpedimentSeverity).optional(),
});

const releaseImpedimentSchema = z.object({
  revertAssociatedTransfers: z.boolean().optional(),
  referenceAt: z.string().optional(),
});

const revokeOperationSchema = z.object({
  referenceAt: z.string().optional(),
});

export class OperationController {
  /**
   * POST /api/v1/operations/register
   */
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = registerOperationSchema.parse(req.body);
      const result = await operationService.registerOperation(parsed, req.user!.sub);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/v1/operations/active
   */
  async listActive(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawRef =
        typeof req.query.at === 'string' && req.query.at.trim()
          ? req.query.at.trim()
          : typeof req.query.referenceAt === 'string' && req.query.referenceAt.trim()
            ? req.query.referenceAt.trim()
            : undefined;
      const result = await operationService.listActiveOperationsAndImpediments(rawRef);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/impediments/:id/release
   */
  async releaseImpediment(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = String(req.params.id);
      const parsed = releaseImpedimentSchema.parse(req.body ?? {});
      const released = await operationService.releaseImpediment(
        id,
        req.user!.sub,
        Boolean(parsed.revertAssociatedTransfers),
        parsed.referenceAt
      );
      res.status(200).json(released);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/v1/operations/:id/revoke
   */
  async revokeOperation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = String(req.params.id);
      const parsed = revokeOperationSchema.parse(req.body ?? {});
      const revoked = await operationService.revokeOperationalChange(
        id,
        req.user!.sub,
        parsed.referenceAt
      );
      res.status(200).json(revoked);
    } catch (error) {
      next(error);
    }
  }
}

export const operationController = new OperationController();

