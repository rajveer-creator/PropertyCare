import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

const globalForPrisma = globalThis;

function createPrismaClient() {
  const adapter = new PrismaPg({
    connectionString: env.databaseUrl,
  });

  return new PrismaClient({
    adapter,
    log: env.nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  });
}

/**
 * Singleton PrismaClient instance configured with PostgreSQL driver adapter.
 */
export const prisma = globalForPrisma.__propertycarePrisma || createPrismaClient();

if (env.nodeEnv !== 'production') {
  globalForPrisma.__propertycarePrisma = prisma;
}

/**
 * Verifies PostgreSQL connectivity without exposing connection credentials.
 * @returns {Promise<{ connected: boolean, status: string }>}
 */
export async function checkDatabaseConnection() {
  if (!env.databaseUrl || env.databaseUrl.includes('YOUR_POSTGRES_PASSWORD')) {
    return {
      connected: false,
      status: 'unconfigured',
    };
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    return {
      connected: true,
      status: 'connected',
    };
  } catch {
    return {
      connected: false,
      status: 'unreachable',
    };
  }
}
