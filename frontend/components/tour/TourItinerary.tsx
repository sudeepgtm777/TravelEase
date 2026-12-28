import type { ItineraryDay } from '@/lib/types';

export default function TourItinerary({ days }: { days: ItineraryDay[] }) {
  return (
    <section className="section-itinerary">
      <div className="itinerary-container">
        {days.map((item) => (
          <div className="itinerary-card" key={item._id}>
            <div className="itinerary-header">
              <span className="day">
                {`Day ${String(item.day).padStart(2, '0')}`}
              </span>
              <h2>{item.destination}</h2>
            </div>
            <div className="itinerary-details">
              <div className="itinerary-info">
                <span>{`🚗 Car: ${item.car ?? '-'} Hrs`}</span>
                <span>{`📍 Overnight: ${item.overnight ?? '-'}`}</span>
                <span>{`🍽️ Food: ${item.food ?? '-'}`}</span>
                <span>{`🏨 Accommodation: ${item.accommodation ?? '-'}`}</span>
              </div>
              <p>
                <strong>Journey:</strong> {item.journey}
              </p>
              <p>
                <strong>Leisure Time:</strong> {item.leisureTime}
              </p>
              <p>
                <strong>Overnight Stay:</strong> {item.overnightStay}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
