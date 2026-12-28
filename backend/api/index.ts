// Vercel entry point. Everywhere else the server starts from src/index.ts.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from '../src/app/createApp';
import { connectDB } from '../src/config/db';

const app = createApp();

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  await connectDB();
  return app(req as never, res as never);
}
