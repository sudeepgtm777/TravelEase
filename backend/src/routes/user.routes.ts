import { Router } from 'express';
import * as auth from '../controllers/auth.controller';
import * as users from '../controllers/user.controller';
import { protect, restrictTo } from '../middleware/auth.middleware';
import { loginLimiter } from '../middleware/rateLimiter.middleware';
import {
  resizeUserPhoto,
  uploadUserPhoto,
} from '../middleware/upload.middleware';

const router = Router();

router.get('/google/url', loginLimiter, auth.getGoogleLoginUrl);
router.post('/google', loginLimiter, auth.loginWithGoogle);
router.get('/logout', auth.logout);

router.use(protect);

router.get('/me', users.getMe);
router.patch('/updateMe', uploadUserPhoto, resizeUserPhoto, users.updateMe);
router.delete('/deleteMe', users.deleteMe);

router.use(restrictTo('admin'));

router.route('/').get(users.getAllUsers).post(users.createUser);
router
  .route('/:id')
  .get(users.getUser)
  .patch(users.updateUser)
  .delete(users.deleteUser);

export default router;
