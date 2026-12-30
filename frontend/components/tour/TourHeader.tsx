import Icon from '@/components/Icon';
import { tourPhotoUrl } from '@/lib/photos';
import type { Tour } from '@/lib/types';

export default function TourHeader({ tour }: { tour: Tour }) {
  return (
    <section className="section-header">
      <div className="header__hero">
        <div className="header__hero-overlay">&nbsp;</div>
        <img
          className="header__hero-img"
          src={tourPhotoUrl(tour.imageCover)}
          alt={tour.name}
        />
      </div>

      <div className="heading-box">
        <h1 className="heading-primary">
          <span>{`${tour.name} tour`}</span>
        </h1>
        <div className="heading-box__group">
          <div className="heading-box__detail">
            <Icon className="heading-box__icon" name="clock" />
            <span className="heading-box__text">{`${tour.duration} days`}</span>
          </div>
          <div className="heading-box__detail">
            <Icon className="heading-box__icon" name="map-pin" />
            <span className="heading-box__text">
              {tour.startLocation?.description}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
