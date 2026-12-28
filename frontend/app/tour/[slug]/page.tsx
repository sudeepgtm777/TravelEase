import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TourCta from '@/components/tour/TourCta';
import TourFacts from '@/components/tour/TourFacts';
import TourHeader from '@/components/tour/TourHeader';
import TourItinerary from '@/components/tour/TourItinerary';
import TourMap from '@/components/tour/TourMap';
import TourPictures from '@/components/tour/TourPictures';
import TourReviews from '@/components/tour/TourReviews';
import { getCurrentUser } from '@/lib/server/session';
import { getTourBySlug } from '@/lib/server/tours';

type Props = PageProps<'/tour/[slug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tour = await getTourBySlug((await params).slug);
  if (!tour) return { title: 'Tour not found' };
  return { title: `${tour.name} Tour`, description: tour.summary };
}

export default async function TourPage({ params }: Props) {
  const { slug } = await params;
  const [tour, user] = await Promise.all([
    getTourBySlug(slug),
    getCurrentUser(),
  ]);
  if (!tour) notFound();

  return (
    <>
      <TourHeader tour={tour} />
      <TourFacts tour={tour} />
      <TourItinerary days={tour.itinerary ?? []} />
      <TourPictures images={tour.images} tourName={tour.name} />
      <section className="section-map">
        <TourMap locations={tour.locations ?? []} />
      </section>
      <TourReviews tour={tour} user={user} />
      <TourCta tour={tour} isLoggedIn={user !== null} />
    </>
  );
}
