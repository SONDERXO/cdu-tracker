import { connect } from '@/lib/supabase';

/** vercel.json calls this three times a day, because a free Supabase project pauses when nobody uses it. A visitor may read nothing, so a refusal (42501) means the database is awake. */
export async function GET() {
  const { error } = await (await connect()).from('requirements').select('id').limit(1);
  const awake = !error || error.code === '42501';
  return new Response(awake ? 'Awake' : 'No answer from the database', { status: awake ? 200 : 503 });
}
