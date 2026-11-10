import { Request, Response, NextFunction } from 'express';
import { occupancyEngineService } from '../services/OccupancyEngineService';
import { EnvironmentPhysicalStatus } from '../types/occupancy.types';

export class OccupancyController {
  /**
   * GET /api/v1/environments/occupancy
   * Query params opcionais: blockCode, floorLevel, search, status, at
   */
  async getEnvironmentsOccupancy(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const blockCode =
        typeof req.query.blockCode === 'string' && req.query.blockCode.trim()
          ? req.query.blockCode.trim()
          : undefined;

      const floorLevel =
        typeof req.query.floorLevel === 'string' && req.query.floorLevel.trim() !== ''
          ? Number(req.query.floorLevel)
          : undefined;

      const search =
        typeof req.query.search === 'string' && req.query.search.trim()
          ? req.query.search.trim()
          : undefined;

      const status =
        typeof req.query.status === 'string' && req.query.status.trim()
          ? (req.query.status.trim().toUpperCase() as EnvironmentPhysicalStatus)
          : undefined;

      const at =
        typeof req.query.at === 'string' && req.query.at.trim()
          ? req.query.at.trim()
          : undefined;

      const evaluation = await occupancyEngineService.evaluateAllEnvironments({
        blockCode,
        floorLevel: floorLevel !== undefined && !Number.isNaN(floorLevel) ? floorLevel : undefined,
        search,
        status,
        at,
      });

      res.status(200).json(evaluation);
    } catch (error) {
      next(error);
    }
  }
}

export const occupancyController = new OccupancyController();

