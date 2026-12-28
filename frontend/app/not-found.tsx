import type { Metadata } from 'next';
import ErrorMessage from '@/components/ErrorMessage';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return <ErrorMessage message="Can't find that page on this server" />;
}
