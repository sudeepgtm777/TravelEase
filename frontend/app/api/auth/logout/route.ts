import { NextResponse } from 'next/server';
import { clearAuthCookie } from '@/lib/server/auth-session';

export function POST() {
  const response = NextResponse.json({ status: 'success' });
  clearAuthCookie(response);
  return response;
}
