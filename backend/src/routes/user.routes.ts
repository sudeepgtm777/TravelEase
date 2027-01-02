import { Router } from 'express';
import * as auth from '../controllers/auth.controller';
import * as users from '../controllers/user.controller';
import { protect } from '../middleware/auth.middleware';
import { loginLimiter } from '../middleware/rateLimiter.middleware';

const router = Router();

router.get('/google/url', loginLimiter, auth.getGoogleLoginUrl);
router.post('/google', loginLimiter, auth.loginWithGoogle);
router.post('/signup', loginLimiter, auth.signup);
router.post('/verify-email', loginLimiter, auth.verifyEmail);
router.post('/set-password', loginLimiter, auth.setPassword);
router.post('/login', loginLimiter, auth.loginWithEmail);
router.post('/forgot-password', loginLimiter, auth.forgotPassword);
router.post('/reset-password', loginLimiter, auth.resetPassword);
router.get('/logout', auth.logout);

router.use(protect);

router.get('/me', users.getMe);
router.patch('/updateMe', users.updateMe);
router.delete('/deleteMe', users.deleteMe);

export default router;
