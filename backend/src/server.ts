import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { createApp } from './app.js';
import { closeDatabase, db } from './db/client.js';
import { redis } from './redis/client.js';

async function start(): Promise<void> {
  const port = Number(process.env.PORT ?? 4000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be a valid TCP port');
  }

  try {
    await db.execute(sql`select 1`);
    await redis.connect();
  } catch (error) {
    console.error('API dependencies are unavailable:', error);
    await Promise.allSettled([
      closeDatabase(),
      redis.isOpen ? redis.quit() : Promise.resolve(),
    ]);
    process.exitCode = 1;
    return;
  }

  const app = createApp();
  const server = app.listen(port, '0.0.0.0', () => {
    console.info(`Bridge API listening on port ${port}`);
  });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info(`Shutting down API after ${signal}`);

    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
    await Promise.allSettled([
      closeDatabase(),
      redis.isOpen ? redis.quit() : Promise.resolve(),
    ]);
  };

  process.once('SIGINT', () => void shutdown('SIGINT').catch(console.error));
  process.once('SIGTERM', () => void shutdown('SIGTERM').catch(console.error));
}

start().catch((error: unknown) => {
  console.error('API startup failed:', error);
  process.exitCode = 1;
});
