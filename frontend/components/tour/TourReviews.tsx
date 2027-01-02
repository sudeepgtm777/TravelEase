import Link from 'next/link';
import { loginUrl } from '@/lib/return-url';
import type { Tour, User } from '@/lib/types';
import ReviewCarousel from './ReviewCarousel';
import ReviewForm from './ReviewForm';

interface TourReviewsProps {
  tour: Tour;
  user: User | null;
}

export default function TourReviews({ tour, user }: TourReviewsProps) {
  return (
    <section className="section-reviews">
      {tour.reviews.length > 0 && <ReviewCarousel reviews={tour.reviews} />}
      <div className="reviews-write">
        <div className="reviews-write__panel">
          <h2 className="reviews-write__title">Share your experience</h2>
          {user ? (
            <ReviewForm tourId={tour._id} />
          ) : (
            <Link
              className="btn btn--green reviews-write__login"
              href={loginUrl(`/tour/${tour.slug}`)}
            >
              Log in to write a review
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
