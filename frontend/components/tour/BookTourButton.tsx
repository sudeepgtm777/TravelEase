'use client';

import { useState } from 'react';
import { showAlert } from '@/lib/alerts';
import { api, errorMessage } from '@/lib/axios';

export default function BookTourButton({ tourId }: { tourId: string }) {
  const [processing, setProcessing] = useState(false);

  const bookTour = async () => {
    setProcessing(true);
    try {
      const { data } = await api.get<{ session: { url: string } }>(
        `/bookings/checkout-session/${tourId}`,
      );
      window.location.assign(data.session.url);
    } catch (error) {
      showAlert('error', errorMessage(error));
      setProcessing(false);
    }
  };

  return (
    <button
      type="button"
      className="btn btn--green span-all-rows"
      onClick={bookTour}
      disabled={processing}
    >
      {processing ? 'Processing...' : 'Book tour now!'}
    </button>
  );
}
