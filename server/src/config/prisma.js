import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { env } from './env.js';
import { isWorkerRuntime, runtimeStorage } from './runtimeContext.js';

const globalForPrisma = globalThis;

function buildPrismaClient(connectionString, nodeEnv) {
  const adapter = new PrismaPg({
    connectionString,
  });

  return new PrismaClient({
    adapter,
    log: nodeEnv === 'development' ? ['warn', 'error'] : ['error'],
  });
}

/**
 * Creates an isolated per-request PrismaClient for Cloudflare Workers + Hyperdrive.
 */
export function createRequestPrismaClient(
  connectionString,
  nodeEnv = 'production'
) {
  return buildPrismaClient(connectionString, nodeEnv);
}

function getNodePrisma() {
  if (!globalForPrisma.__propertycarePrisma) {
    globalForPrisma.__propertycarePrisma = buildPrismaClient(
      env.databaseUrl,
      env.nodeEnv
    );
  }
  return globalForPrisma.__propertycarePrisma;
}

if (!isWorkerRuntime() && env.nodeEnv !== 'production') {
  getNodePrisma();
}

/**
 * Resolves the request-scoped PrismaClient inside Cloudflare Workers,
 * or the shared Node.js singleton in local/traditional Node.js environments.
 */
export const prisma = new Proxy(
  {},
  {
    get(_target, prop) {
      const client = isWorkerRuntime()
        ? runtimeStorage.getStore()?.prisma
        : getNodePrisma();
      if (!client) {
        throw new Error(
          'PrismaClient is not initialized in the current request context'
        );
      }
      const value = client[prop];
      return typeof value === 'function' ? value.bind(client) : value;
    },
  }
);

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
