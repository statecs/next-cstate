import { NextResponse } from 'next/server';
import { isSignedIn } from '@/utils/session';

export async function GET() {
  const authStatus = await isSignedIn();

  return NextResponse.json(
    { isAuthenticated: authStatus },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}