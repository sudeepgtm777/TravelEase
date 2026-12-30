'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import Icon from '@/components/Icon';
import UserPhoto from '@/components/UserPhoto';
import { showAlert } from '@/lib/alerts';
import { api, errorMessage } from '@/lib/axios';
import type { User } from '@/lib/types';

const STARS = [1, 2, 3, 4, 5];

interface ReviewFormProps {
  tourId: string;
  user: User;
}

export default function ReviewForm({ tourId, user }: ReviewFormProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [busy, setBusy] = useState(false);

  const openForm = async () => {
    setBusy(true);
    try {
      const { data } = await api.get<{ status: string }>(
        `/bookings/check-booking/${tourId}`,
      );
      if (data.status === 'success') setOpen(true);
      else {
        showAlert(
          'error',
          'You must purchase this tour before writing a review.',
        );
      }
    } catch (error) {
      showAlert('error', errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!rating) {
      showAlert('error', 'Please select a rating.');
      return;
    }
    setBusy(true);
    try {
      await api.post('/reviews/submitReview', { tour: tourId, review, rating });
      showAlert('success', 'Thank you for your review!');
      setOpen(false);
      setReview('');
      setRating(0);
      router.refresh();
    } catch (error) {
      showAlert('error', errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="btn btn--green"
        onClick={openForm}
        disabled={busy}
      >
        Write a Review
      </button>

      {open && (
        <form className="review-form" onSubmit={submit}>
          <div className="reviews__avatar">
            <UserPhoto
              className="reviews__avatar-img"
              photo={user.photo}
              alt={user.name}
            />
            <h6 className="reviews__user">{user.name}</h6>
          </div>

          <label className="reviews__text-label" htmlFor="review">
            Your Review
          </label>
          <textarea
            id="review"
            className="reviews__text"
            placeholder="Write your review here..."
            required
            value={review}
            onChange={(event) => setReview(event.target.value)}
          />

          <div className="reviews__rating">
            <span id="rating-label">Select Rating:</span>
            <div
              className="star-rating"
              role="group"
              aria-labelledby="rating-label"
            >
              {STARS.map((star) => (
                <button
                  key={star}
                  type="button"
                  className="star-rating__star"
                  aria-label={`${star} out of 5`}
                  aria-pressed={rating === star}
                  onClick={() => setRating(star)}
                >
                  <Icon
                    className={`reviews__star ${
                      star <= rating ? 'active' : 'inactive'
                    }`}
                    name="star"
                  />
                </button>
              ))}
            </div>
          </div>

          <button type="submit" className="btnl btn--green" disabled={busy}>
            Submit Review
          </button>
        </form>
      )}
    </>
  );
}
