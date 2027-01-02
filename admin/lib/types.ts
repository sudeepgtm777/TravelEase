export const USER_ROLES = ['user', 'guide', 'lead-guide', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export interface User {
  _id: string;
  name: string;
  email: string;
  /** A Google picture address or a file name; see lib/photos.ts. */
  photo: string;
  role: UserRole;
}

export interface ManagedUser extends User {
  active: boolean;
}

/** Longitude comes first, the other way round from Google Maps. */
export type Coordinates = [longitude: number, latitude: number];

export interface Place {
  coordinates: Coordinates;
  description?: string;
  address?: string;
}

export interface ItineraryDay {
  destination?: string;
  car?: string;
  overnight?: string;
  food?: string;
  accommodation?: string;
  journey?: string;
  leisureTime?: string;
  overnightStay?: string;
}

export const DIFFICULTIES = ['easy', 'medium', 'difficult'] as const;

export interface Guide {
  _id: string;
  name: string;
  photo: string;
}

export interface Tour {
  _id: string;
  name: string;
  duration: number;
  maxGroupSize: number;
  difficulty: (typeof DIFFICULTIES)[number];
  ratingsAverage: number;
  ratingsQuantity: number;
  price: number;
  summary: string;
  description?: string;
  imageCover: string;
  images: string[];
  startDates: string[];
  /** Hidden from the website. */
  secretTour?: boolean;
  startLocation?: Place;
  locations: (Place & { day?: number })[];
  guides: Guide[];
  itinerary: ItineraryDay[];
}

export type TourOption = Pick<Tour, '_id' | 'name' | 'price' | 'secretTour'>;

export interface Booking {
  _id: string;
  /** Null when the tour or account no longer exists. */
  tour: { _id: string; name: string } | null;
  user: Pick<User, '_id' | 'name' | 'email' | 'photo'> | null;
  price: number;
  paid: boolean;
  createdAt: string;
  /** Only set for bookings paid on the website. */
  stripeSessionId?: string;
}

export interface Review {
  _id: string;
  review: string;
  rating: number;
  createdAt: string;
  hidden?: boolean;
  tour: { _id: string; name: string } | null;
  user: Pick<User, '_id' | 'name' | 'photo'> | null;
}

export interface Overview {
  totals: {
    tours: number;
    hiddenTours: number;
    users: number;
    reviews: number;
    bookings: number;
    revenue: number;
  };
  revenueByMonth: { month: string; revenue: number; bookings: number }[];
  topTours: { _id: string; name: string; bookings: number }[];
  latestBookings: Booking[];
}
