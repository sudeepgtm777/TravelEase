export type UserRole = 'user' | 'guide' | 'lead-guide' | 'admin';

export interface User {
  _id: string;
  name: string;
  email: string;
  /** A Google picture address or a file name; see lib/photos.ts. */
  photo: string;
  role: UserRole;
}

export interface TourGuide {
  _id: string;
  name: string;
  photo: string;
  role: UserRole;
}

export interface TourLocation {
  _id: string;
  coordinates: [longitude: number, latitude: number];
  description?: string;
  day?: number;
}

export interface ItineraryDay {
  _id: string;
  day: number;
  destination: string;
  car?: string;
  overnight?: string;
  food?: string;
  accommodation?: string;
  journey?: string;
  leisureTime?: string;
  overnightStay?: string;
}

export interface Review {
  _id: string;
  review: string;
  rating: number;
  createdAt: string;
  /** True when an admin removed the review from the public tour page. */
  hidden?: boolean;
  /** Null when the reviewer's account no longer exists. */
  user: { _id: string; name: string; photo: string } | null;
}

export interface TourSummary {
  _id: string;
  name: string;
  slug: string;
  duration: number;
  maxGroupSize: number;
  difficulty: string;
  ratingsAverage: number;
  ratingsQuantity: number;
  price: number;
  summary: string;
  imageCover: string;
  startLocation?: { description?: string };
  startDates?: string[];
  locations?: TourLocation[];
  /** Hidden from the website; only set in the visitor's own bookings. */
  secretTour?: boolean;
}

export interface Tour extends TourSummary {
  description?: string;
  images: string[];
  guides: TourGuide[];
  itinerary?: ItineraryDay[];
  reviews: Review[];
}

export interface Recommendation {
  tour: TourSummary;
  similarity: number;
  reason: string;
}

export interface RecommendationsPageData {
  contentBased: Recommendation[];
  collaborative: Recommendation[];
  popular: Recommendation[];
  bookingHistory: TourSummary[];
}
