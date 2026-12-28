'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { showAlert } from '@/lib/alerts';
import { api, errorMessage } from '@/lib/axios';

interface DeleteTourButtonProps {
  tourId: string;
  tourName: string;
}

export default function DeleteTourButton({
  tourId,
  tourName,
}: DeleteTourButtonProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  const deleteTour = async () => {
    if (!window.confirm(`Are you sure you want to delete "${tourName}"?`)) {
      return;
    }
    setDeleting(true);
    try {
      await api.delete(`/tours/${tourId}`);
      showAlert('success', 'Tour deleted successfully!');
      router.refresh();
    } catch (error) {
      showAlert('error', errorMessage(error));
      setDeleting(false);
    }
  };

  return (
    <button
      type="button"
      className="btn btn--red btn--small"
      onClick={deleteTour}
      disabled={deleting}
    >
      Delete
    </button>
  );
}
