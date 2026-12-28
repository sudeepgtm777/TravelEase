'use client';

import { useEffect } from 'react';
import ErrorMessage from '@/components/ErrorMessage';

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorMessage message="Please try again later!">
      <button
        type="button"
        className="btn btn--green btn--small mt-8"
        onClick={retry}
      >
        Try again
      </button>
    </ErrorMessage>
  );
}
