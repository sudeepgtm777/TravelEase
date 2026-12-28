'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { showAlert } from '@/lib/alerts';
import { api, errorMessage } from '@/lib/axios';

/**
 * Asks the backend to check the payment with Stripe and record the booking.
 * Repeating the request is safe: a payment only ever creates one booking.
 */
export default function ConfirmBooking({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [problem, setProblem] = useState<string>();

  useEffect(() => {
    let cancelled = false;
    api
      .post('/bookings/confirm', { sessionId })
      .then(() => {
        if (cancelled) return;
        showAlert('success', 'Your tour is booked!');
        router.replace('/my-tours');
      })
      .catch((error: unknown) => {
        if (!cancelled) setProblem(errorMessage(error));
      });
    return () => {
      cancelled = true;
    };
  }, [router, sessionId]);

  if (!problem) {
    return (
      <p className="form__hint" role="status">
        Please wait while we check your payment...
      </p>
    );
  }
  return (
    <>
      <p className="form__hint ma-bt-md" role="alert">
        {problem}
      </p>
      <Link className="btn btn--green" href="/my-tours">
        My bookings
      </Link>
    </>
  );
}
