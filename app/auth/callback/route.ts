import { NextResponse, type NextRequest } from 'next/server';
import { connect } from '@/lib/supabase';

/** Google sends the visitor back here with a code that works once. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const ok = code && !(await (await connect()).auth.exchangeCodeForSession(code)).error;
  return NextResponse.redirect(new URL(ok ? '/' : '/login?failed', request.url));
}
