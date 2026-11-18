import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma';

/**
 * Encapsula a abertura e execução de transações atômicas no Prisma Client.
 */
export class TransactionRepository {
  async runInTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(fn);
  }
}

export const transactionRepository = new TransactionRepository();
