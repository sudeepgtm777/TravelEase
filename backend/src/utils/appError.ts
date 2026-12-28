/** An error whose message is safe to show to the person making the request. */
export class AppError extends Error {
  readonly status: 'failed' | 'error';

  constructor(
    message: string,
    readonly statusCode: number,
  ) {
    super(message);
    this.name = 'AppError';
    this.status = statusCode >= 400 && statusCode < 500 ? 'failed' : 'error';
  }
}
