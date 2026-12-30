import Icon from '@/components/Icon';
import UserPhoto from '@/components/UserPhoto';
import { formatMonth } from '@/lib/format';
import type { Tour } from '@/lib/types';

export default function TourFacts({ tour }: { tour: Tour }) {
  const facts = [
    {
      label: 'Next date',
      text: formatMonth(tour.startDates?.[0]),
      icon: 'calendar',
    },
    { label: 'Difficulty', text: tour.difficulty, icon: 'trending-up' },
    {
      label: 'Participants',
      text: `${tour.maxGroupSize} people`,
      icon: 'user',
    },
    { label: 'Rating', text: `${tour.ratingsAverage} / 5`, icon: 'star' },
  ];

  return (
    <section className="section-description">
      <div className="overview-box">
        <div>
          <div className="overview-box__group">
            <h2 className="heading-secondary ma-bt-lg">Quick facts</h2>
            {facts.map(({ label, text, icon }) => (
              <div className="overview-box__detail" key={label}>
                <Icon className="overview-box__icon" name={icon} />
                <span className="overview-box__label">{label}</span>
                <span className="overview-box__text">{text}</span>
              </div>
            ))}
          </div>

          <div className="overview-box__group">
            <h2 className="heading-secondary ma-bt-lg">Your tour guides</h2>
            {tour.guides.map((guide) => (
              <div className="overview-box__detail" key={guide._id}>
                <UserPhoto
                  className="overview-box__img"
                  photo={guide.photo}
                  alt={guide.name}
                />
                {guide.role === 'guide' && (
                  <span className="overview-box__label">Tour Guide</span>
                )}
                <span className="overview-box__text">{guide.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="description-box">
        <h2 className="heading-secondary ma-bt-lg">
          {`About ${tour.name} tour`}
        </h2>
        {tour.description?.split('\n').map((paragraph, index) => (
          <p className="description__text" key={index}>
            {paragraph}
          </p>
        ))}
      </div>
    </section>
  );
}
