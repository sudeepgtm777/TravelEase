import Link from 'next/link';
import Icon from '@/components/Icon';
import UserPhoto from '@/components/UserPhoto';
import { loginUrl } from '@/lib/return-url';
import type { Review, Tour, User } from '@/lib/types';
import ReviewForm from './ReviewForm';

const STARS = [1, 2, 3, 4, 5];

function ReviewCard({ review }: { review: Review }) {
  const name = review.user?.name ?? 'Former traveler';
  return (
    <div className="reviews__card">
      <div className="reviews__avatar">
        <UserPhoto
          className="reviews__avatar-img"
          photo={review.user?.photo}
          alt={name}
        />
        <h6 className="reviews__user">{name}</h6>
      </div>
      <p className="reviews__text">{review.review}</p>
      <div
        className="reviews__rating"
        role="img"
        aria-label={`Rated ${review.rating} out of 5`}
      >
        {STARS.map((star) => (
          <Icon
            key={star}
            className={`reviews__star reviews__star--${
              review.rating >= star ? 'active' : 'inactive'
            }`}
            name="star"
          />
        ))}
      </div>
    </div>
  );
}

interface TourReviewsProps {
  tour: Tour;
  user: User | null;
}

export default function TourReviews({ tour, user }: TourReviewsProps) {
  return (
    <section className="section-reviews">
      <div className="reviews">
        {user ? (
          <ReviewForm tourId={tour._id} user={user} />
        ) : (
          <Link className="btnl btn--green" href={loginUrl(`/tour/${tour.slug}`)}>
            Log in to write a review!
          </Link>
        )}
        {tour.reviews.map((review) => (
          <ReviewCard key={review._id} review={review} />
        ))}
      </div>
    </section>
  );
}
