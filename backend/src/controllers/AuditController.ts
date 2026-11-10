import { Request, Response, NextFunction } from 'express';
import { AuditOrigin } from '@prisma/client';
import { auditRepository } from '../repositories/audit.repository';

export class AuditController {
  /**
   * GET /api/v1/audit-history
   */
  async listAuditHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const origin =
        typeof req.query.origin === 'string' &&
        (req.query.origin === 'MANUAL_ADMIN' || req.query.origin === 'AUTOMATIC_ENGINE')
          ? (req.query.origin as AuditOrigin)
          : undefined;

      const entityName =
        typeof req.query.entityName === 'string' && req.query.entityName.trim()
          ? req.query.entityName.trim()
          : undefined;

      const limit =
        typeof req.query.limit === 'string' && !Number.isNaN(Number(req.query.limit))
          ? Number(req.query.limit)
          : 100;

      const logs = await auditRepository.findAll({
        origin,
        entityName,
        limit,
      });

      res.status(200).json({ logs });
    } catch (error) {
      next(error);
    }
  }
}

export const auditController = new AuditController();

