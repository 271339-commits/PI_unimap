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
  applyOriginImpediment: z.boolean().optional(),
  impedimentSeverity: z.nativeEnum(ImpedimentSeverity).optional(),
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
  async listActive(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await operationService.listActiveOperationsAndImpediments();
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
      const revertAssociatedTransfers = Boolean(req.body?.revertAssociatedTransfers);
      const released = await operationService.releaseImpediment(
        id,
        req.user!.sub,
        revertAssociatedTransfers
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
      const revoked = await operationService.revokeOperationalChange(id, req.user!.sub);
      res.status(200).json(revoked);
    } catch (error) {
      next(error);
    }
  }
}

export const operationController = new OperationController();

