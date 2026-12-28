import 'server-only';
import { cache } from 'react';
import type { RecommendationsPageData, Tour, TourSummary } from '../types';
import { BackendError, backendGet } from './backend';

const CARD_FIELDS = [
  'name',
  'slug',
  'duration',
  'maxGroupSize',
  'difficulty',
  'ratingsAverage',
  'ratingsQuantity',
  'price',
  'summary',
  'imageCover',
  'startLocation',
  'startDates',
  'locations',
].join(',');

type Envelope<T> = { data: { data: T } };

export async function getTours(): Promise<TourSummary[]> {
  const query = new URLSearchParams({
    sort: 'createdAt',
    limit: '200',
    fields: CARD_FIELDS,
  });
  const { data } = await backendGet<Envelope<TourSummary[]>>(`/tours?${query}`);
  return data.data;
}

/** Null when no tour has this slug. */
export const getTourBySlug = cache(
  async (slug: string): Promise<Tour | null> => {
    try {
      const { data } = await backendGet<Envelope<Tour>>(
        `/tours/slug/${encodeURIComponent(slug)}`,
      );
      return data.data;
    } catch (error) {
      if (error instanceof BackendError && error.status === 404) return null;
      throw error;
    }
  },
);

export async function getMyTours(): Promise<TourSummary[]> {
  const { data } = await backendGet<Envelope<TourSummary[]>>(
    '/bookings/my-tours',
  );
  return data.data;
}

export async function getRecommendationsPage(): Promise<RecommendationsPageData> {
  const { data } = await backendGet<{ data: RecommendationsPageData }>(
    '/recommendations/page',
  );
  return data;
}
