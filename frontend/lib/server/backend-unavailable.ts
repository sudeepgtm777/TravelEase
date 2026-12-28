import 'server-only';
import { NextResponse } from 'next/server';

export const backendUnavailable = () =>
  NextResponse.json(
    {
      status: 'error',
      message: 'The server is not available right now. Please try again later.',
    },
    { status: 502 },
  );
