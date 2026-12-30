'use client';

import ConfirmButton from '@/components/shared/ConfirmButton';
import { api } from '@/lib/axios';
import type { Booking } from '@/lib/types';

export default function BookingActions({ booking }: { booking: Booking }) {
  const path = `/bookings/${booking._id}`;
  const customer = booking.user?.name ?? 'this customer';

  return (
    <div className="flex justify-end">
      <ConfirmButton
        label={booking.paid ? 'Mark as unpaid' : 'Mark as paid'}
        title={`Mark the booking of ${customer} as ${booking.paid ? 'unpaid' : 'paid'}?`}
        description="This only changes what is recorded here. No money is moved."
        action={() => api.patch(path, { paid: !booking.paid })}
        success="The booking was updated."
      />
      <ConfirmButton
        destructive
        label="Delete"
        title={`Delete the booking of ${customer}?`}
        description={
          booking.stripeSessionId
            ? 'The customer paid online and does not get the money back by this. Refund the payment in Stripe first.'
            : 'The tour disappears from the bookings of this customer. If they paid, this does not refund them.'
        }
        action={() => api.delete(path)}
        success="The booking was deleted."
      />
    </div>
  );
}
