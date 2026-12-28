import type { RequestHandler } from 'express';
import { z } from 'zod';
import { getChatbotReply } from '../services/chatbot.service';

const messageSchema = z.object({
  message: z.string().trim().max(500, 'That message is too long').default(''),
});

export const reply: RequestHandler = (req, res) => {
  const { message } = messageSchema.parse(req.body ?? {});
  res.status(200).json({ reply: getChatbotReply(message) });
};
