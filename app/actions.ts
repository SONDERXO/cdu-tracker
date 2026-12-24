'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getBoard, getFields, getStudent, type Color } from '@/lib/cases';
import type { Duty } from '@/lib/duty';
import { needsSignature } from '@/lib/progress';
import { connect } from '@/lib/supabase';
import { instant } from '@/lib/time';
import { toAdd } from '@/lib/tracker';

// Each action returns what went wrong in plain words, or null when it worked.
// The database knows who is asking and checks every change, so a student can only touch their own cases.
const LOST = 'Not saved. Check your connection, then try again.';
const GONE = 'This is gone. Reload the page.';

/** P0001 is a message the database wrote for students. Anything else is not for them. */
const words = (error: { code?: string; message: string }) => (error.code === 'P0001' ? error.message : LOST);

function finish(error: { code?: string; message: string } | null, rows?: unknown[] | null) {
  if (error) return words(error);
  if (rows && !rows.length) return GONE;
  revalidatePath('/', 'layout');
  return null;
}

export async function signIn(): Promise<string | null> {
  const origin = (await headers()).get('origin');
  const { data, error } = await (await connect()).auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${origin}/auth/callback`, queryParams: { hd: 'cdu.edu.ph', prompt: 'select_account' } },
  });
  if (error || !data.url) return 'Google did not answer. Try again.';
  redirect(data.url);
}

/** The practice students of supabase/seed.sql. They exist on this computer only. */
export async function practice(email: string): Promise<string | null> {
  if (process.env.NODE_ENV !== 'development') return 'Sign in with Google.';
  const { error } = await (await connect()).auth.signInWithPassword({ email, password: 'practice' });
  if (error) return 'The practice student is missing. Run: npx supabase db reset';
  redirect('/');
}

export async function signOut() {
  await (await connect()).auth.signOut({ scope: 'local' });
  redirect('/login');
}

export async function setLook(new_color: Color, new_dark: boolean): Promise<string | null> {
  return finish((await (await connect()).rpc('set_look', { new_color, new_dark })).error);
}

/** Leaves the tour, seen or skipped, for the site or for the Excel import. It does not open by itself again. */
export async function endTour(excel: boolean): Promise<string | null> {
  const problem = finish((await (await connect()).rpc('end_tour')).error);
  if (problem) return problem;
  redirect(excel ? '/settings/excel' : '/');
}

/** Saves a new case, or changes the one with this id. */
export async function saveCase(id: string | null, requirement: string, form: FormData): Promise<string | null> {
  const [student, board, fields] = await Promise.all([getStudent(), getBoard(), getFields()]);
  const item = board.find((r) => r.id === requirement);
  const old = id ? item?.entries.find((e) => e.id === id && e.student_id === student.id) : undefined;
  if (!item || (id && !old)) return GONE;

  const text = (key: string) => String(form.get(key) ?? '').trim();
  const kept: Record<string, string> = {};
  for (const key of item.guidebook_fields) {
    const typed = text(key) === 'Others' ? text(`${key}-other`) : text(key);
    if (typed) kept[key] = typed;
  }

  let occurred_at: string | null = null, signed_at: string | null = null;
  if (item.date_field) {
    const timed = fields.find((f) => f.key === item.date_field)?.type === 'datetime';
    occurred_at = instant(text('day'), timed ? text('time') : undefined);
    if (!occurred_at) return timed ? 'Pick the date and the time.' : 'Pick a date.';
  }
  if (needsSignature(item) && (text('signedDay') || text('signedTime'))) {
    signed_at = instant(text('signedDay'), text('signedTime'));
    if (!signed_at) return 'Pick the date and the time of the signature.';
    if (signed_at < occurred_at!) return 'The signature is before the delivery. Check both times.';
  }

  // A case load grows over weeks. It stays a draft until its four dates are in.
  const missing = item.unit === 'caseLoad' && item.guidebook_fields.some((k) => k.endsWith('Date') && !kept[k]);
  const status = missing && (!old || old.status === 'draft') ? 'draft' : 'submitted';
  const row = { status, occurred_at, signed_at, fields: kept };
  const db = await connect();
  if (!old) return finish((await db.from('entries').insert({ requirement_id: item.id, ...row })).error);
  const { data, error } = await db.from('entries').update(row).eq('id', old.id).select('id');
  return finish(error, data);
}

export async function markSigned(id: string, signed: boolean): Promise<string | null> {
  const { data, error } = await (await connect()).from('entries').update({ signed_at: signed === true ? new Date().toISOString() : null }).eq('id', id).select('id');
  return finish(error, data);
}

export async function deleteCase(id: string): Promise<string | null> {
  const { data, error } = await (await connect()).from('entries').delete().eq('id', id).select('id');
  return finish(error, data);
}

/** Adds what the Excel tracker has and the site does not. Only the counts come here. The file, with the names of classmates, stays in the browser. */
export async function importCases(counts: Record<string, number>): Promise<string | null> {
  const rows = (await getBoard()).flatMap((item) => Array.from({ length: toAdd(item, counts[item.id]) }, () => ({ requirement_id: item.id, status: 'submitted', carried: true })));
  if (!rows.length) return 'There is nothing new to add.';
  return finish((await (await connect()).from('entries').insert(rows)).error);
}

/** Takes out the last import, except the cases the student has filled in since. One import is saved in one go, so its cases have the same time. */
export async function undoImport(): Promise<string | null> {
  const db = await connect();
  const { data, error } = await db.from('entries').select('created_at').eq('carried', true).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (error || !data) return error ? words(error) : GONE;
  return finish((await db.from('entries').delete().eq('carried', true).eq('created_at', data.created_at).is('occurred_at', null).eq('fields', '{}')).error);
}

export async function tickTopic(requirement_id: string, item: string, on: boolean): Promise<string | null> {
  const ticks = (await connect()).from('checklist_ticks');
  const { error } = on ? await ticks.insert({ requirement_id, item }) : await ticks.delete().eq('requirement_id', requirement_id).eq('item', item);
  return finish(error?.code === '23505' ? null : error); // already ticked on another device
}

/** Saves a new to-do, or changes the one with this id. An empty `day` means no due date. */
export async function saveTodo(id: string | null, text: string, day: string): Promise<string | null> {
  const row = { text: text.trim(), day: day || null }, todos = (await connect()).from('todos');
  if (!row.text) return 'Write what you want to do.';
  if (!id) return finish((await todos.insert(row)).error);
  const { data, error } = await todos.update(row).eq('id', id).select('id');
  return finish(error, data);
}

export async function tickTodo(id: string, done: boolean): Promise<string | null> {
  const { data, error } = await (await connect()).from('todos').update({ done_at: done ? new Date().toISOString() : null }).eq('id', id).select('id');
  return finish(error, data);
}

/** The apple game. Only a new best changes anything. */
export async function saveScore(score: number): Promise<string | null> {
  return finish((await (await connect()).rpc('save_score', { score })).error);
}

export async function deleteTodo(id: string): Promise<string | null> {
  return finish((await (await connect()).from('todos').delete().eq('id', id)).error);
}

/** An empty `day` takes the due date away. */
export async function setDue(requirement_id: string, day: string): Promise<string | null> {
  const dates = (await connect()).from('due_dates');
  return finish((day ? await dates.upsert({ requirement_id, day }, { onConflict: 'student_id,requirement_id' }) : await dates.delete().eq('requirement_id', requirement_id)).error);
}

/** Saving twice is harmless, so a student can press Save again when half of it failed. */
export async function saveDuties(set: ({ day: string } & Duty)[], drop: string[]): Promise<string | null> {
  const duties = async () => (await connect()).from('duties');
  const saved = set.length ? await (await duties()).upsert(set.map(({ day, area, shift, hospital }) => ({ day, area, shift, hospital: hospital?.trim() || null })), { onConflict: 'student_id,day' }) : null;
  if (saved?.error || !drop.length) return finish(saved?.error ?? null);
  return finish((await (await duties()).delete().in('day', drop)).error);
}
