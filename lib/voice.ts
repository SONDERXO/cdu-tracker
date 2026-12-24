import { onDay } from './duty.ts';
import { left } from './progress.ts';
import { timeOf } from './time.ts';

// The small lines under the headings. Warm and short. They never replace a deadline or an instruction the student needs.
const hour = (now: number) => parseInt(timeOf(now));
const late = (now: number) => hour(now) >= 22 || hour(now) < 5;

export const greeting = (first: string, now: number) =>
  late(now) ? `Up late, ${first}?` : `Good ${hour(now) < 12 ? 'morning' : hour(now) < 18 ? 'afternoon' : 'evening'}, ${first}.`;

export const caughtUp = (now: number) => (late(now) ? 'All caught up. Go to\u00a0sleep.' : 'All caught up. Go eat\u00a0something.');

/** The apple game: how it starts, and what the apples were good for. */
export const hungry = (now: number) => (late(now) ? 'Catch a few for the stallion, then go to\u00a0sleep.' : 'The stallion is hungry too. Catch some for\u00a0it.');
export const fed = (n: number) => (n ? `That keeps the doctor away for ${n > 1 ? `${n}\u00a0days` : 'a\u00a0day'}.` : 'The stallion forgives\u00a0you.');

export const logLine = (now: number) => (late(now) ? 'Off duty? Log it, then go to\u00a0sleep.' : 'Pick one, check the details,\u00a0save.');

export function casesLine(rows: { name: string; done: number; required: number }[]) {
  const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + f(r), 0);
  const open = sum(left), all = sum((r) => r.required);
  if (!open) return 'Every PRC case is logged. Go\u00a0celebrate.';
  if (open === 1) return `One more ${rows.find(left)!.name.toLowerCase()}. You’ve got\u00a0this.`;
  if (open === all) return 'It starts with the first one. Log it here when you have\u00a0it.';
  if (open <= all / 2) return 'Halfway there. Keep\u00a0going.';
  return 'Finished one? Log it before you\u00a0forget.';
}

/** How far a requirement still is from complete. */
export const goal = (r: { done: number; required: number }) =>
  !r.done ? 'A good one to start\u00a0with.' : left(r) === 1 ? 'One more and it is\u00a0complete.' : `${left(r)} more and it is\u00a0complete.`;

/** What comes first on the to-do list. */
export function todoLine(todos: { day: string | null; done: boolean }[], today: string) {
  const open = todos.filter((t) => !t.done), days = open.flatMap((t) => t.day ?? []).sort(), [first] = days;
  if (!open.length) return todos.length ? 'All ticked off. Nice\u00a0work.' : 'Write down what you must not\u00a0forget.';
  if (!first) return 'No dates, so no\u00a0rush.';
  const late = first < today, n = days.filter((d) => (late ? d < today : d === first)).length;
  const who = open.length === 1 ? 'It is' : n > 1 ? `${n} are` : first <= today ? 'One is' : 'The next one is';
  return `${who} ${late ? `past ${n > 1 ? 'their' : 'its'} due\u00a0date` : `due ${onDay(first, today).replaceAll(' ', '\u00a0')}`}.`;
}
