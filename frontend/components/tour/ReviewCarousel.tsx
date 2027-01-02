'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '@/components/Icon';
import UserPhoto from '@/components/UserPhoto';
import { formatReviewDate } from '@/lib/format';
import type { Review } from '@/lib/types';

const STARS = [1, 2, 3, 4, 5];

function ReviewCard({ review }: { review: Review }) {
  const name = review.user?.name ?? 'Former traveler';
  return (
    <article className="reviews__card">
      <span className="reviews__quote-mark" aria-hidden="true">
        “
      </span>
      <div className="reviews__meta">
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
        {review.createdAt && (
          <time className="reviews__date" dateTime={review.createdAt}>
            {formatReviewDate(review.createdAt)}
          </time>
        )}
      </div>
      <p className="reviews__quote">“{review.review}”</p>
      {review.hidden && (
        <p className="reviews__hidden">Only you can see this review.</p>
      )}
      <div className="reviews__author">
        {review.user ? (
          <UserPhoto
            className="reviews__avatar-img"
            photo={review.user.photo}
            alt={name}
          />
        ) : (
          <span className="reviews__initial" aria-hidden="true">
            {name.charAt(0).toUpperCase()}
          </span>
        )}
        <div>
          <h6 className="reviews__user">{name}</h6>
          <p className="reviews__role">Traveler</p>
        </div>
      </div>
    </article>
  );
}

export default function ReviewCarousel({ reviews }: { reviews: Review[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const updateButtons = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setCanPrev(track.scrollLeft > 4);
    setCanNext(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const observer = new ResizeObserver(updateButtons);
    observer.observe(track);
    const frame = window.requestAnimationFrame(updateButtons);
    track.addEventListener('scroll', updateButtons, { passive: true });
    window.addEventListener('resize', updateButtons);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      track.removeEventListener('scroll', updateButtons);
      window.removeEventListener('resize', updateButtons);
    };
  }, [reviews, updateButtons]);

  const scrollByDir = (dir: -1 | 1) => {
    const track = trackRef.current;
    const card = track?.firstElementChild as HTMLElement | null | undefined;
    if (!track || !card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    track.scrollBy({
      left: dir * (card.offsetWidth + gap),
      behavior: reduce ? 'instant' : 'smooth',
    });
  };

  return (
    <div className="reviews">
      <div
        ref={trackRef}
        className="reviews__track"
        tabIndex={0}
        role="list"
        aria-label="Reviews"
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          scrollByDir(event.key === 'ArrowLeft' ? -1 : 1);
        }}
      >
        {reviews.map((review) => (
          <div key={review._id} className="reviews__slide" role="listitem">
            <ReviewCard review={review} />
          </div>
        ))}
      </div>
      {(canPrev || canNext) && (
        <div className="reviews__arrows">
          <button
            type="button"
            className="reviews__arrow"
            onClick={() => scrollByDir(-1)}
            disabled={!canPrev}
            aria-label="Previous review"
          >
            <Icon name="chevron-left" />
          </button>
          <button
            type="button"
            className="reviews__arrow"
            onClick={() => scrollByDir(1)}
            disabled={!canNext}
            aria-label="Next review"
          >
            <Icon name="chevron-right" />
          </button>
        </div>
      )}
    </div>
  );
}
