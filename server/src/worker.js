globalThis.__PROPERTYCARE_WORKER__ = true;

import { httpServerHandler } from 'cloudflare:node';
import app from './app.js';
import { validateEnv } from './config/env.js';
import { createRequestPrismaClient } from './config/prisma.js';
import { runtimeStorage } from './config/runtimeContext.js';

const WORKER_PORT = 8787;
let nodeHandler;

function ensureHandler() {
  if (!nodeHandler) {
    app.listen(WORKER_PORT);
    nodeHandler = httpServerHandler({ port: WORKER_PORT });
  }
  return nodeHandler;
}

export default {
  async fetch(request, workerEnv, ctx) {
    const databaseUrl =
      workerEnv.HYPERDRIVE?.connectionString || workerEnv.DATABASE_URL || '';

    const validatedEnv = validateEnv({
      ...process.env,
      ...workerEnv,
      DATABASE_URL: databaseUrl,
    });

    app.set('trust proxy', validatedEnv.trustProxy);

    const requestPrisma = createRequestPrismaClient(
      validatedEnv.databaseUrl,
      validatedEnv.nodeEnv
    );

    const handler = ensureHandler();

    try {
      return await runtimeStorage.run(
        { env: validatedEnv, prisma: requestPrisma },
        () => handler.fetch(request, workerEnv, ctx)
      );
    } finally {
      if (ctx && typeof ctx.waitUntil === 'function') {
        ctx.waitUntil(requestPrisma.$disconnect().catch(() => {}));
      }
    }
  },
};
