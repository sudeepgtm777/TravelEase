'use client';

import ConfirmButton from '@/components/shared/ConfirmButton';
import { api } from '@/lib/axios';
import type { Review } from '@/lib/types';

export default function DeleteReviewButton({ review }: { review: Review }) {
  if (review.hidden) {
    return <p className="text-muted-foreground text-right text-sm">Hidden</p>;
  }

  return (
    <div className="flex justify-end">
      <ConfirmButton
        destructive
        label="Delete"
        title={`Delete the review by ${review.user?.name ?? 'a former user'}?`}
        description="It leaves the website and the tour rating is calculated again. The author can still see it."
        action={() => api.delete(`/reviews/${review._id}`)}
        success="The review was hidden from the website."
      />
    </div>
  );
}
