import Link from 'next/link';
import { loginUrl } from '@/lib/return-url';
import { tourPhotoUrl } from '@/lib/photos';
import type { Tour } from '@/lib/types';
import BookTourButton from './BookTourButton';

interface TourCtaProps {
  tour: Tour;
  isLoggedIn: boolean;
}

export default function TourCta({ tour, isLoggedIn }: TourCtaProps) {
  return (
    <section className="section-cta">
      <div className="cta">
        <div className="cta__img cta__img--logo">
          <img src="/img/logo.png" alt="TravelEase logo" />
        </div>
        {tour.images.slice(1, 3).map((image, index) => (
          <img
            key={image}
            className={`cta__img cta__img--${index + 1}`}
            src={tourPhotoUrl(image)}
            alt=""
          />
        ))}
        <div className="cta__content">
          <h2 className="heading-secondary">What are you waiting for?</h2>
          <p className="cta__text">
            {`${tour.duration} days. 1 adventure. Infinite memories. Make it yours today!`}
          </p>
          {isLoggedIn ? (
            <BookTourButton tourId={tour._id} />
          ) : (
            <Link
              className="btn btn--green span-all-rows"
              href={loginUrl(`/tour/${tour.slug}`)}
            >
              Log In to book Tour!
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
