import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/errors';

interface MappedPrismaError {
  statusCode: number;
  code: string;
  message: string;
}

const PRISMA_KNOWN_ERROR_MAP = new Map<string, MappedPrismaError>([
  [
    'P2002',
    {
      statusCode: 409,
      code: 'UNIQUE_CONSTRAINT_VIOLATION',
      message: 'Já existe um registro cadastrado com este código ou identificador único.',
    },
  ],
  [
    'P2025',
    {
      statusCode: 404,
      code: 'RECORD_NOT_FOUND',
      message: 'O registro solicitado não foi encontrado.',
    },
  ],
  [
    'P2003',
    {
      statusCode: 400,
      code: 'FOREIGN_KEY_VIOLATION',
      message: 'A referência informada não existe ou está vinculada a um registro inexistente.',
    },
  ],
  [
    'P2023',
    {
      statusCode: 400,
      code: 'INVALID_IDENTIFIER',
      message: 'O identificador informado possui formato inválido.',
    },
  ],
]);

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        details: err.issues,
      },
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = PRISMA_KNOWN_ERROR_MAP.get(err.code);
    if (mapped) {
      res.status(mapped.statusCode).json({
        error: {
          code: mapped.code,
          message: mapped.message,
          details: err.meta,
        },
      });
      return;
    }
  }

  console.error('[UnhandledError]', err);

  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message:
        err instanceof Error
          ? err.message
          : 'Erro interno inesperado no servidor.',
    },
  });
}

