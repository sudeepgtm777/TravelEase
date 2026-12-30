import Link from 'next/link';
import Message from '@/components/shared/Message';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <Message title="Not found" text="This page does not exist any more.">
      <Button asChild>
        <Link href="/">Go to the overview</Link>
      </Button>
    </Message>
  );
}
