import Link from 'next/link';
import { formatRupees } from '@/lib/format';
import { tourPhotoUrl } from '@/lib/photos';
import type { Recommendation } from '@/lib/types';
import StatItem from './StatItem';

const MAX_SHOWN = 4;

const SECTIONS = {
  content: {
    icon: '🎯',
    title: 'Perfect Matches for You',
    subtitle: 'Tours that match your preferences',
    cardClass: '',
    buttonClass: '',
    badgeClass: 'match-score',
    badge: ({ similarity }: Recommendation) =>
      `${Math.round(similarity * 100)}% match`,
  },
  collaborative: {
    icon: '👥',
    title: 'Loved by Similar Travelers',
    subtitle: 'Tours recommended by users with similar taste',
    cardClass: 'tour-card--collaborative',
    buttonClass: 'btn-modern--secondary',
    badgeClass: 'collab-badge',
    badge: () => 'Highly Rated',
  },
  popular: {
    icon: '🔥',
    title: 'Trending Adventures',
    subtitle: 'Most popular tours among all travelers',
    cardClass: 'tour-card--popular',
    buttonClass: 'btn-modern--accent',
    badgeClass: 'popular-badge',
    badge: () => 'Trending',
  },
};

interface RecommendationSectionProps {
  type: keyof typeof SECTIONS;
  items: Recommendation[];
}

export default function RecommendationSection({
  type,
  items,
}: RecommendationSectionProps) {
  if (items.length === 0) return null;
  const section = SECTIONS[type];

  return (
    <div className="rec-section">
      <div className="section-header-recommendation">
        <h2 className="section-title">
          <span className="section-icon">{section.icon}</span>
          {section.title}
        </h2>
        <p className="section-subtitle">{section.subtitle}</p>
      </div>

      <div className="tours-grid">
        {items.slice(0, MAX_SHOWN).map((item, index) => {
          const { tour } = item;
          return (
            // Several similar travelers can lead to the same tour.
            <div
              className={`tour-card-modern ${section.cardClass}`}
              key={`${tour._id}-${index}`}
            >
              <div className="tour-image">
                <img src={tourPhotoUrl(tour.imageCover)} alt={tour.name} />
                <div className={section.badgeClass}>{section.badge(item)}</div>
              </div>
              <div className="tour-content">
                <h3 className="tour-name">{tour.name}</h3>
                <p className="tour-description">
                  {`${tour.summary.slice(0, 100)}...`}
                </p>
                <div className="tour-stats">
                  <div className="stat-row">
                    <StatItem icon="🏔️" text={tour.difficulty} />
                    <StatItem icon="📅" text={`${tour.duration} days`} />
                  </div>
                  <div className="stat-row">
                    <StatItem icon="👥" text={`${tour.maxGroupSize} people`} />
                    <StatItem icon="⭐" text={`${tour.ratingsAverage}/5`} />
                  </div>
                </div>
                <div className="tour-footer">
                  <div className="price-section">
                    <span className="price">{formatRupees(tour.price)}</span>
                    <span className="price-text">per person</span>
                  </div>
                  <Link
                    className={`btn-modern ${section.buttonClass}`}
                    href={`/tour/${tour.slug}`}
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
