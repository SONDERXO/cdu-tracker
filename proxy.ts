import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { settings } from '@/lib/supabase';

/** Renews the session, and sends visitors who are not signed in to the login page. The database checks every request again. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = createServerClient(...settings(), {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (all, headers) => {
        all.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        all.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });
  const { data } = await db.auth.getClaims();
  const { pathname } = request.nextUrl;
  if (data || ['/login', '/privacy', '/awake'].includes(pathname) || pathname.startsWith('/auth/')) return response;
  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = { matcher: ['/((?!_next/|icon.svg).*)'] };
