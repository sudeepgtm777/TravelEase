import type { TourSummary } from '@/lib/types';
import Chatbot from './Chatbot';
import TourCard from './TourCard';

interface TourOverviewProps {
  tours: TourSummary[];
  isAdmin: boolean;
}

export default function TourOverview({ tours, isAdmin }: TourOverviewProps) {
  return (
    <>
      <div className="hero">
        <img className="hero-img" src="/img/mainPhoto.jpg" alt="Mountain View" />
        <div className="overlay">
          <h1>TravelEase: Book your next Tour</h1>
        </div>
      </div>

      <div className="heading-tour">
        <span>Tour Packages</span>
      </div>

      <main className="main main--overview">
        <div className="card-container">
          {tours.map((tour) => (
            <TourCard key={tour._id} tour={tour} isAdmin={isAdmin} />
          ))}
        </div>
      </main>

      <Chatbot />
    </>
  );
}
