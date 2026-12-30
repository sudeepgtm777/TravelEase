import { formatRupees } from '@/lib/format';
import { tourPhotoUrl } from '@/lib/photos';
import type { TourSummary } from '@/lib/types';
import StatItem from './StatItem';

export default function BookingHistory({ tours }: { tours: TourSummary[] }) {
  return (
    <div className="travel-stats">
      <div className="stats-header">
        <h2 className="stats-title">📊 Your Travel Profile</h2>
        <p className="stats-subtitle">
          {`Based on ${tours.length} tour(s) you've booked`}
        </p>
      </div>

      <div className="booking-history-modern">
        <div className="history-header">
          <h3 className="history-title">🗺️ Your Adventure History</h3>
        </div>
        <div className="history-grid">
          {tours.map((tour, index) => (
            // The same tour can be booked more than once.
            <div className="history-card" key={`${tour._id}-${index}`}>
              <div className="history-image">
                <img src={tourPhotoUrl(tour.imageCover)} alt={tour.name} />
                <div className="history-badge">{tour.difficulty}</div>
              </div>
              <div className="history-content">
                <h4 className="history-name">{tour.name}</h4>
                <div className="history-stats">
                  <StatItem icon="📅" text={`${tour.duration} days`} />
                  <StatItem icon="💰" text={formatRupees(tour.price)} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
