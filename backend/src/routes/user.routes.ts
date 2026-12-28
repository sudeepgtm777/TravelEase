import { Router } from 'express';
import * as auth from '../controllers/auth.controller';
import * as users from '../controllers/user.controller';
import { protect, restrictTo } from '../middleware/auth.middleware';
import {
  loginLimiter,
  passwordChangeLimiter,
  passwordResetLimiter,
  signupLimiter,
} from '../middleware/rateLimiter.middleware';
import {
  resizeUserPhoto,
  uploadUserPhoto,
} from '../middleware/upload.middleware';

const router = Router();

router.post('/signup', signupLimiter, auth.signup);
router.post('/login', loginLimiter, auth.login);
router.get('/logout', auth.logout);
router.post('/forgotPassword', passwordResetLimiter, auth.forgotPassword);
router.patch(
  '/resetPassword/:token',
  passwordChangeLimiter,
  auth.resetPassword,
);

router.use(protect);

router.patch('/updatePassword', passwordChangeLimiter, auth.updatePassword);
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
