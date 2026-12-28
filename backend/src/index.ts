import mongoose from 'mongoose';
import { createApp } from './app/createApp';
import { connectDB } from './config/db';
import { env } from './config/env';
import logger from './utils/logger';

async function main() {
  await connectDB();

  const server = createApp().listen(env.PORT, () => {
    logger.info(`API running on port ${env.PORT}`);
  });

  const shutdown = (signal: string) => {
    logger.info(`${signal} received, shutting down`);
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 30_000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

process.on('unhandledRejection', (reason) => {
  logger.error(reason instanceof Error ? reason : new Error(String(reason)));
  process.exit(1);
});

main().catch((error) => {
  logger.error(error);
  process.exit(1);
});
