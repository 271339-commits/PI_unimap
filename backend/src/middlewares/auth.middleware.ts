import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env';
import { JwtUserPayload } from '../services/AuthService';
import { AppError } from '../utils/errors';

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new AppError('Token de autenticação não fornecido.', 401, 'MISSING_TOKEN'));
    return;
  }

  const token = authHeader.slice(7).trim();

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtUserPayload;
    req.user = decoded;
    next();
  } catch {
    next(new AppError('Token JWT inválido ou expirado.', 401, 'INVALID_TOKEN'));
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    next(new AppError('Usuário não autenticado.', 401, 'UNAUTHORIZED'));
    return;
  }

  if (req.user.role !== Role.ADMIN) {
    next(
      new AppError(
        'Acesso restrito a administradores da coordenação (RN08).',
        403,
        'FORBIDDEN_ADMIN_ONLY'
      )
    );
    return;
  }

  next();
}

