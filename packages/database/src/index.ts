import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Pool } from "pg";

export { Prisma, PrismaClient } from "@prisma/client";

export interface DatabaseHandle {
  client: PrismaClient;
  pool: Pool;
  disconnect: () => Promise<void>;
}

/**
 * Creates a PrismaClient backed by a bounded pg Pool and @prisma/adapter-pg.
 */
export function createDatabaseHandle(databaseUrl: string, maxConnections = 10): DatabaseHandle {
  const pool = new Pool({
    connectionString: databaseUrl,
    max: maxConnections,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

  const adapter = new PrismaPg(pool);
  const client = new PrismaClient({ adapter });

  return {
    client,
    pool,
    disconnect: async () => {
      await client.$disconnect();
      await pool.end();
    },
  };
}

/**
 * Executes a lightweight SELECT 1 readiness probe and measures latency in ms.
 */
export async function checkDatabaseReadiness(
  client: PrismaClient,
): Promise<{ status: "up" | "down"; latencyMs: number }> {
  const start = performance.now();
  try {
    await client.$queryRaw`SELECT 1`;
    return {
      status: "up",
      latencyMs: Math.round((performance.now() - start) * 100) / 100,
    };
  } catch {
    return {
      status: "down",
      latencyMs: Math.round((performance.now() - start) * 100) / 100,
    };
  }
}
