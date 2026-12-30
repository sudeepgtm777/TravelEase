import { Router } from 'express';
import * as admin from '../controllers/admin.controller';
import { protect, restrictTo } from '../middleware/auth.middleware';
import { uploadPhoto } from '../middleware/upload.middleware';

/** Used by the admin panel. Bookings and reviews have their own admin routes. */
const router = Router();

router.use(protect, restrictTo('admin'));

router.get('/overview', admin.getOverview);
router.post('/photos', uploadPhoto, admin.uploadTourPhoto);

router.route('/tours').get(admin.getTours).post(admin.createTour);
router
  .route('/tours/:id')
  .get(admin.getTour)
  .patch(admin.updateTour)
  .delete(admin.deleteTour);

router.get('/users', admin.getUsers);
router.patch('/users/:id', admin.updateUser);

export default router;
