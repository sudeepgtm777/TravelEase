/** "July 2025". Uses UTC so the server's time zone cannot change the month. */
export const formatMonth = (date: string | undefined): string =>
  date
    ? new Date(date).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      })
    : 'To be announced';

export const formatRupees = (price: number): string =>
  `Rs ${price.toLocaleString('en-US')}`;

/** "2 Jan 2027". Uses UTC so the server's time zone cannot change the day. */
export const formatReviewDate = (date: string): string =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
