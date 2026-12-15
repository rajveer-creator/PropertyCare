import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

const server = app.listen(env.port, () => {
  console.log(
    `[PropertyCare API] Listening on http://localhost:${env.port} (${env.nodeEnv})`
  );
});

async function shutdown(signal) {
  console.log(`[PropertyCare API] ${signal} received, closing server...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
