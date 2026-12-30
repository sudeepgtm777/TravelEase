import type { Coordinates } from './types';

/**
 * Reads "28.2096, 83.9856", the form Google Maps copies: latitude first.
 * Returns null when it is not a place on the map.
 */
export function parseCoordinates(text: string): Coordinates | null {
  const parts = text.split(',').map((part) => part.trim());
  if (parts.length !== 2 || parts.some((part) => !part)) return null;
  const [latitude, longitude] = parts.map(Number);
  const valid = Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
  return valid ? [longitude, latitude] : null;
}

export const showCoordinates = (coordinates: number[] | undefined): string =>
  coordinates?.length === 2 ? `${coordinates[1]}, ${coordinates[0]}` : '';
