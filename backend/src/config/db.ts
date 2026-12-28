import mongoose from 'mongoose';
import { env } from './env';
import logger from '../utils/logger';

// Cached on `global` so serverless instances reuse one connection.
const globalForDb = global as typeof globalThis & {
  __traveleaseDb?: Promise<typeof mongoose>;
};

function connectionString(): string {
  if (!env.DATABASE.includes('<PASSWORD>')) return env.DATABASE;
  if (!env.DATABASE_PASSWORD) {
    throw new Error(
      'DATABASE_PASSWORD is required because DATABASE contains <PASSWORD>.',
    );
  }
  return env.DATABASE.replace('<PASSWORD>', env.DATABASE_PASSWORD);
}

export async function connectDB(): Promise<typeof mongoose> {
  if (!globalForDb.__traveleaseDb) {
    globalForDb.__traveleaseDb = mongoose
      .connect(connectionString())
      .then((connection) => {
        logger.info('Connected to MongoDB');
        return connection;
      })
      .catch((error) => {
        // Let the next request try again instead of caching the failure.
        globalForDb.__traveleaseDb = undefined;
        throw error;
      });
  }
  return globalForDb.__traveleaseDb;
}
