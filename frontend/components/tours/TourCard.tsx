import Link from 'next/link';
import Icon from '@/components/Icon';
import { formatMonth } from '@/lib/format';
import type { TourSummary } from '@/lib/types';
import DeleteTourButton from './DeleteTourButton';

interface TourCardProps {
  tour: TourSummary;
  isAdmin: boolean;
}

export default function TourCard({ tour, isAdmin }: TourCardProps) {
  const facts = [
    { icon: 'map-pin', text: tour.startLocation?.description },
    { icon: 'calendar', text: formatMonth(tour.startDates?.[0]) },
    { icon: 'flag', text: `${tour.locations?.length ?? 0} stops` },
    { icon: 'user', text: `${tour.maxGroupSize} people` },
  ];

  return (
    <div className="card">
      <div className="card__header">
        <div className="card__picture">
          <div className="card__picture-overlay">&nbsp;</div>
          <img
            className="card__picture-img"
            src={`/img/tours/${tour.imageCover}`}
            alt={tour.name}
          />
        </div>
        <h3 className="heading-tertirary">
          <span>{tour.name}</span>
        </h3>
      </div>

      <div className="card__details">
        <h4 className="card__sub-heading">
          {`${tour.difficulty} ${tour.duration}-day tour`}
        </h4>
        <p className="card__text">{tour.summary}</p>
        {facts.map(({ icon, text }) => (
          <div className="card__data" key={icon}>
            <Icon className="card__icon" name={icon} />
            <span>{text}</span>
          </div>
        ))}
      </div>

      {/* The empty paragraphs are cells of the footer's grid layout. */}
      <div className="card__footer">
        <p />
        <span className="card__footer-value">{`Npr ${tour.price}`}</span>
        <span className="card__footer-text">per person</span>
        <p className="card__ratings" />
        <span className="card__footer-value">{tour.ratingsAverage}</span>
        <span className="card__footer-text">
          {`rating (${tour.ratingsQuantity})`}
        </span>
        <Link
          className="btn btn--green btn--small"
          href={`/tour/${tour.slug}`}
        >
          Details
        </Link>
      </div>

      {isAdmin && <DeleteTourButton tourId={tour._id} tourName={tour.name} />}
    </div>
  );
}
