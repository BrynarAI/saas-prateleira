import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

function createPrisma() {
  const pool =
    globalForPrisma.pgPool ??
    new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.pgPool = pool;
  }
  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({ adapter });
  if (process.env.DEMO_READONLY !== "true") return client;
  // Demonstração pública: qualquer operação que não seja leitura é recusada.
  const reads = /^(find|count|aggregate|groupBy)/;
  return client.$extends({
    query: {
      $allOperations({ operation, args, query }) {
        if (!reads.test(operation)) throw new Error("Demonstração somente leitura.");
        return query(args);
      },
    },
  }) as unknown as PrismaClient;
}

export const prisma = globalForPrisma.prisma ?? createPrisma();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
