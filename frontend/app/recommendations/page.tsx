import type { Metadata } from 'next';
import Link from 'next/link';
import BookingHistory from '@/components/recommendations/BookingHistory';
import RecommendationSection from '@/components/recommendations/RecommendationSection';
import { requireUser } from '@/lib/server/session';
import { getRecommendationsPage } from '@/lib/server/tours';

export const metadata: Metadata = { title: 'Recommended Tours' };

const SIDEBAR_LINKS = [
  { href: '/me', icon: '👤', text: 'Profile' },
  { href: '/my-tours', icon: '🎫', text: 'My Bookings' },
  { href: '/recommendations', icon: '⭐', text: 'Recommendations' },
];

export default async function RecommendationsPage() {
  await requireUser('/recommendations');
  const { contentBased, collaborative, popular, bookingHistory } =
    await getRecommendationsPage();
  const hasRecommendations =
    contentBased.length + collaborative.length + popular.length > 0;

  return (
    <main className="main recommendations-main">
      <div className="recommendations-header">
        <div className="recommendations-header__content">
          <h1 className="recommendations-title">
            <span className="recommendations-icon">🎯</span>
            Personalized Recommendations
          </h1>
          <p className="recommendations-subtitle">
            Discover your next adventure with AI-powered suggestions
          </p>
        </div>
      </div>

      <div className="recommendations-wrapper">
        <div className="recommendations-sidebar">
          <div className="sidebar-card">
            <h3 className="sidebar-title">🎛️ Dashboard</h3>
            <ul className="sidebar-nav">
              {SIDEBAR_LINKS.map(({ href, icon, text }) => (
                <li
                  key={href}
                  className={`sidebar-item${
                    href === '/recommendations' ? ' sidebar-item--active' : ''
                  }`}
                >
                  <Link className="sidebar-link" href={href}>
                    <span className="sidebar-icon">{icon}</span>
                    {text}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="recommendations-content">
          {bookingHistory.length > 0 ? (
            <BookingHistory tours={bookingHistory} />
          ) : (
            <div className="welcome-section">
              <div className="welcome-card">
                <div className="welcome-icon">🌟</div>
                <h2 className="welcome-title">Welcome to TravelEase!</h2>
                <p className="welcome-text">
                  Since this is your first time, we&apos;ve curated some amazing
                  tours to get you started on your journey.
                </p>
              </div>
            </div>
          )}

          <div className="recommendations-section">
            {hasRecommendations ? (
              <div className="recommendations-types">
                <RecommendationSection type="content" items={contentBased} />
                <RecommendationSection
                  type="collaborative"
                  items={collaborative}
                />
                <RecommendationSection type="popular" items={popular} />
              </div>
            ) : (
              <div className="no-recommendations-modern">
                <div className="no-rec-icon">🎯</div>
                <h3 className="no-rec-title">
                  No Personalized Recommendations Yet
                </h3>
                <p className="no-rec-text">
                  Book your first tour to unlock personalized recommendations
                  powered by AI!
                </p>
                <Link className="btn-modern btn-modern--large" href="/">
                  Explore All Tours
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
