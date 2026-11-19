// PrismaClient dùng chung (design §3.1). Chỉ repository (và shared/db) được import file này.
import { PrismaClient, type Prisma } from '@prisma/client';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

/** Client bên trong transaction; mọi hàm repository nhận `tx: Tx` làm tham số */
export type Tx = Prisma.TransactionClient;
