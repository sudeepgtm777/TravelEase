'use client';

import Link from 'next/link';
import ConfirmButton from '@/components/shared/ConfirmButton';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/axios';
import type { Tour } from '@/lib/types';

export default function TourActions({ tour }: { tour: Tour }) {
  const path = `/admin/tours/${tour._id}`;
  const hidden = tour.secretTour === true;

  return (
    <div className="flex justify-end">
      <Button variant="ghost" size="sm" asChild>
        <Link href={`/tours/${tour._id}`}>Edit</Link>
      </Button>
      <ConfirmButton
        label={hidden ? 'Show' : 'Hide'}
        title={
          hidden
            ? `Show "${tour.name}" on the website?`
            : `Hide "${tour.name}" from the website?`
        }
        description={
          hidden
            ? 'Visitors will be able to find and book it again.'
            : 'Nobody can find or book it any more. People who already booked it still see it in their bookings. You can show it again at any time.'
        }
        action={() => api.patch(path, { secretTour: !hidden })}
        success={hidden ? 'The tour is visible again.' : 'The tour is hidden.'}
      />
      <ConfirmButton
        destructive
        label="Delete"
        title={`Delete "${tour.name}"?`}
        description="The tour and its reviews are removed for good. A tour that has bookings cannot be deleted; hide it instead."
        action={() => api.delete(path)}
        success="The tour was deleted."
      />
    </div>
  );
}
