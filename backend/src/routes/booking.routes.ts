import { Router } from 'express';
import * as bookings from '../controllers/booking.controller';
import { protect, restrictTo } from '../middleware/auth.middleware';

const router = Router();

router.use(protect);

router.get('/checkout-session/:tourId', bookings.getCheckoutSession);
router.post('/confirm', bookings.confirmBooking);
router.get('/check-booking/:tourId', bookings.checkIfUserBooked);
router.get('/my-tours', bookings.getMyTours);

router.use(restrictTo('admin'));

router.route('/').get(bookings.getAllBookings).post(bookings.createBooking);
router
  .route('/:id')
  .get(bookings.getBooking)
  .patch(bookings.updateBooking)
  .delete(bookings.deleteBooking);

export default router;
