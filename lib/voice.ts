import { onDay } from './duty.ts';
import { left } from './progress.ts';
import { timeOf } from './time.ts';

// The small lines under the headings. Warm and short. They never replace a deadline or an instruction the student needs.
const hour = (now: number) => parseInt(timeOf(now));
const late = (now: number) => hour(now) >= 22 || hour(now) < 5;

export const greeting = (first: string, now: number) =>
  late(now) ? `Up late, ${first}?` : `Good ${hour(now) < 12 ? 'morning' : hour(now) < 18 ? 'afternoon' : 'evening'}, ${first}.`;

export const caughtUp = (now: number) => (late(now) ? 'All caught up. Go to\u00a0sleep.' : 'All caught up. Go eat\u00a0something.');

export const logLine = (now: number) => (late(now) ? 'Off duty? Log it, then go to\u00a0sleep.' : 'Pick one, check the details,\u00a0save.');

export function casesLine(rows: { name: string; done: number; required: number }[]) {
  const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((n, r) => n + f(r), 0);
  const open = sum(left), all = sum((r) => r.required);
  if (!open) return 'Every PRC case is logged. Go\u00a0celebrate.';
  if (open === 1) return `One more ${rows.find(left)!.name.toLowerCase()}. You’ve got\u00a0this.`;
  if (open === all) return 'It starts with the first one. Pick an empty block to log\u00a0it.';
  if (open <= all / 2) return 'Halfway there. Pick an empty block to log the\u00a0next.';
  return 'Finished one? Pick an empty block to log\u00a0it.';
}

/** What comes first on the to-do list. */
export function todoLine(todos: { day: string | null; done: boolean }[], today: string) {
  const open = todos.filter((t) => !t.done), days = open.flatMap((t) => t.day ?? []).sort(), [first] = days;
  if (!open.length) return todos.length ? 'All ticked off. Nice\u00a0work.' : 'Write down what you must not\u00a0forget.';
  if (!first) return 'No dates, so no\u00a0rush.';
  const late = first < today, n = days.filter((d) => (late ? d < today : d === first)).length;
  const who = open.length === 1 ? 'It is' : n > 1 ? `${n} are` : first <= today ? 'One is' : 'The next one is';
  return `${who} ${late ? `past ${n > 1 ? 'their' : 'its'} due\u00a0date` : `due ${onDay(first, today).replaceAll(' ', '\u00a0')}`}.`;
}
