export const DEFAULT_USER_PHOTO = '/img/users/default.jpg';

const isFullAddress = (photo: string) => photo.startsWith('https://');

/** A Google picture, or a file that comes with the sample data. */
export const userPhotoUrl = (photo: string | undefined): string => {
  if (!photo) return DEFAULT_USER_PHOTO;
  return isFullAddress(photo) ? photo : `/img/users/${photo}`;
};

/** A photo in Vercel Blob, or a file kept with the backend. */
export const tourPhotoUrl = (photo: string): string =>
  isFullAddress(photo) ? photo : `/img/tours/${photo}`;
