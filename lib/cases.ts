import { redirect } from 'next/navigation';
import { cache } from 'react';
import { closeBy, upcoming } from './due.ts';
import type { Duty, Plan } from './duty.ts';
import { countDone, stateOf, type Entry, type Requirement } from './progress.ts';
import { connect } from './supabase.ts';
import { dayOf, instant, SIGNED_STAYS } from './time.ts';

const SHORT: Record<string, string> = {
  'prc-or-major': 'Major operation', 'prc-or-circulating': 'Circulating', 'prc-dr-cord-care': 'Cord care',
  'mcn-noelle-handled': 'Handled delivery, simulator', 'mcn-noelle-assisted': 'Assisted delivery, simulator', 'mcn-noelle-cord-care': 'Cord care, simulator',
  'mcn-labor-watch': 'Labor watch', 'chn-survey': 'Survey and program plan', 'chn-case-loads': 'Case loads', 'ms-spa': 'Special Areas reading',
  'ms-cd': 'Communicable Disease reading', 'ms-neuro': 'Neurologic and ICU reading', 'ms-er': 'Emergency reading',
  'psych-ward-activity': 'Ward activity', research: 'Research, hard bound',
};
const nice = (s: string) => s.replaceAll("'", '’');

/** What the database gave, or an error that shows the "That didn't load" screen. */
function need<T>({ data, error }: { data: unknown; error: { message: string } | null }) {
  if (error) throw new Error(`Database: ${error.message}`);
  return data as T;
}

export type Color = 'blue' | 'teal' | 'green' | 'berry' | 'rust' | 'slate';
type Profile = { id: string; name: string; email: string; color: Color; dark: boolean; toured: boolean };

/** The signed-in person: null when nobody is, and `profile` is null when the account is not a student. */
export const getAccount = cache(async () => {
  const db = await connect();
  const { data } = await db.auth.getClaims();
  if (!data) return null;
  const profile = need<Profile | null>(await db.from('profiles').select('id, name, email, color, dark, toured')
    .eq('id', data.claims.sub).eq('role', 'student').maybeSingle());
  return { profile };
});

/** The student, or a visit to the login page. */
export const getStudent = cache(async () => {
  const profile = (await getAccount())?.profile;
  if (!profile) redirect('/login');
  return { ...profile, first: profile.name.split(' ')[0] };
});

export type Item = Requirement & { required: number; done: number; entries: Entry[] };

/** Every requirement with the student's own entries, oldest first. The access rules hide what belongs to others, but the filter on `student_id` lets the database skip those rows, so it stays fast with many students. */
export const getBoard = cache(async (): Promise<Item[]> => {
  const { id } = await getStudent(); // sends everyone else away
  const db = await connect();
  const [requirements, entries] = await Promise.all([
    db.from('requirements').select('*').order('position'),
    db.from('entries').select('id, requirement_id, student_id, status, occurred_at, signed_at, fields, review_comment, created_at, carried').eq('student_id', id).order('occurred_at').order('created_at'),
  ]);
  const all = need<Entry[]>(entries);
  return need<Requirement[]>(requirements).map((r) => {
    const mine = all.filter((e) => e.requirement_id === r.id);
    return {
      ...r, name: SHORT[r.id] ?? nice(r.name), description: nice(r.description), rules: r.rules.map(nice), suggested_examples: r.suggested_examples.map(nice),
      entries: mine, required: r.required_count, done: countDone(r, mine),
    };
  });
});

export type Field = { key: string; label: string; type: 'text' | 'textarea' | 'number' | 'boolean' | 'date' | 'datetime' | 'select' | 'selectOrOther'; required: boolean; options: string[] | null };
export const getFields = cache(async () =>
  need<Field[]>(await (await connect()).from('field_definitions').select('key, label, type, required, options').order('position')).map((f) => ({ ...f, label: nice(f.label) })));

export const getTicks = async (requirement: string) =>
  need<{ item: string }[]>(await (await connect()).from('checklist_ticks').select('item').eq('requirement_id', requirement)).map((t) => t.item);

export const getDuties = async (): Promise<Plan> =>
  Object.fromEntries(need<({ day: string } & Duty)[]>(await (await connect()).from('duties').select('day, area, shift, hospital').order('day')).map(({ day, ...duty }) => [day, duty]));

/** The due dates the student set, by requirement id. */
export const getDue = cache(async (): Promise<Record<string, string>> =>
  Object.fromEntries(need<{ requirement_id: string; day: string }[]>(await (await connect()).from('due_dates').select('requirement_id, day')).map((d) => [d.requirement_id, d.day])));

export type Score = { place: number; name: string; best: number; me: boolean };
/** The highest scores of the apple game, or null: a list that does not load is no reason to lose the page. */
export async function getScores(): Promise<Score[] | null> {
  await getStudent(); // sends everyone else away
  return (await (await connect()).rpc('top_scores')).data;
}

export type Todo = { id: string; text: string; day: string | null; done: boolean };
/** The student's own to-dos: the open ones and what was ticked today, the nearest date first. */
export const getTodos = cache(async (): Promise<Todo[]> =>
  need<{ id: string; text: string; day: string | null; done_at: string | null }[]>(await (await connect()).from('todos').select('id, text, day, done_at')
    .or(`done_at.is.null,done_at.gte."${instant(dayOf(Date.now()))}"`).order('day', { nullsFirst: false }).order('created_at'))
    .map(({ done_at, ...t }) => ({ ...t, done: !!done_at })));

/** What the student has to do today: signatures first, the most urgent on top, then what is due soon, also the student's own to-dos. `later` counts the to-dos that can wait. A case that was just signed stays a moment, so it can be undone. */
export const getToday = cache(async () => {
  const [{ first, id }, board, due, all] = await Promise.all([getStudent(), getBoard(), getDue(), getTodos()]);
  const mine = board.flatMap((item) => item.entries.filter((e) => e.student_id === id).map((e) => ({ item, e, state: stateOf(e, item) })));
  const justSigned = Date.now() - SIGNED_STAYS;
  const toSign = mine.filter(({ item, e, state }) => state === 'unsigned' || (state === 'logged' && item.date_field === 'deliveryDateTime' && Date.parse(e.signed_at!) > justSigned))
      .map(({ item, e, state }) => ({ id: e.id, name: item.name.toLowerCase(), due: Date.parse(e.occurred_at!) + 86_400_000, done: state === 'logged' }))
      .sort((a, b) => a.due - b.due);
  const toFinish = mine.filter(({ state }) => state === 'draft' || state === 'returned')
      .map(({ item, e }) => ({ id: e.id, name: item.name, kind: e.fields.caseLoadType, comment: e.review_comment }));
  const toHandIn = upcoming(board, due, dayOf(Date.now()));
  const todos = closeBy(all, dayOf(Date.now()));
  const later = all.filter((t) => !t.done).length - todos.length, count = toSign.filter((t) => !t.done).length + toFinish.length + toHandIn.length + todos.length;
  return { first, toSign, toFinish, toHandIn, todos, later, count };
});
export type SignTask = { id: string; name: string; due: number; done: boolean };
