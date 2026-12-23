import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const need = (name: 'SUPABASE_URL' | 'SUPABASE_KEY') => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing. See "Start the site" in CLAUDE.md.`);
  return value;
};
export const settings = () => [need('SUPABASE_URL'), need('SUPABASE_KEY')] as const;

/** The database as the signed-in student. Its access rules decide what comes back. */
export async function connect() {
  const jar = await cookies();
  return createServerClient(...settings(), {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (all) => {
        // A page may not write cookies. proxy.ts already renewed the session for this visit.
        try { all.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch {}
      },
    },
  });
}
