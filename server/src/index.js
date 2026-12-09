import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function main() {
  await connectDatabase(env.mongoUri);
  const app = createApp();

  const server = app.listen(env.port, '0.0.0.0', () => {
    console.log(`[api] SocietyConnect listening on port ${env.port} (${env.nodeEnv})`);
    console.log(`[api] allowed browser origins: ${env.clientOrigins.join(', ')}`);
  });

  const shutdown = async (signal) => {
    console.log(`[api] ${signal} received, shutting down`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((error) => {
  console.error('[api] failed to start', error);
  process.exit(1);
});
