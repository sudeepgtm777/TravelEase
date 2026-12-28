import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import ConfirmBooking from '@/components/tour/ConfirmBooking';
import { requireUser } from '@/lib/server/session';

export const metadata: Metadata = {
  title: 'Confirming your booking',
  robots: { index: false },
};

/** Stripe sends people here after paying. */
export default async function BookingSuccessPage({
  searchParams,
}: PageProps<'/booking/success'>) {
  const { session_id: sessionId } = await searchParams;
  if (typeof sessionId !== 'string' || !sessionId) redirect('/my-tours');

  await requireUser(
    `/booking/success?session_id=${encodeURIComponent(sessionId)}`,
  );
  return (
    <main className="main">
      <div className="login-form">
        <h2 className="heading-secondary ma-bt-lg">Confirming your booking</h2>
        <ConfirmBooking sessionId={sessionId} />
      </div>
    </main>
  );
}
