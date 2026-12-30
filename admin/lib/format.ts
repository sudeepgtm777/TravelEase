export const formatRupees = (price: number): string =>
  `Rs ${price.toLocaleString('en-US')}`;

/** "12K", for labels in the chart. */
export const formatShort = (value: number): string =>
  value.toLocaleString('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

/** "28 Dec 2026", as the date was in Nepal. */
export const formatDate = (date: string): string =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kathmandu',
  });

/** Turns "2026-12" into "Dec 2026". */
export const formatMonth = (month: string): string =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const plural = (count: number, word: string): string =>
  `${count.toLocaleString('en-US')} ${word}${count === 1 ? '' : 's'}`;
