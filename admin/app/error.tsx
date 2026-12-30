'use client';

import { useEffect } from 'react';
import Message from '@/components/shared/Message';
import { Button } from '@/components/ui/button';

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
    <Message
      title="Something went wrong"
      text="The page could not be loaded. Please try again."
    >
      <Button onClick={retry}>Try again</Button>
    </Message>
  );
}
