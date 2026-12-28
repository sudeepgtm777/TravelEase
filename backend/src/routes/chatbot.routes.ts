import { Router } from 'express';
import { reply } from '../controllers/chatbot.controller';

const router = Router();

router.post('/chatbotresponse', reply);

export default router;
