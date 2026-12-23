import { longDay, plus, words } from './duty.ts';
import { left } from './progress.ts';

/** Today shows a due date from this many days before. A case study is due two weeks after the case. */
const AHEAD = 14;
/** A to-do needs less time. */
const TODO_AHEAD = 3;

/** "Due Friday, January 22." */
export const dueLine = (day: string, today: string) =>
  day < today ? `It was due ${longDay(day)}.` : day === today ? 'Due today.' : day === plus(today, 1) ? 'Due tomorrow.' : `Due ${longDay(day)}.`;

/** "Due Jan 22", for a line in a list. */
export const dueShort = (day: string, today: string) =>
  `${day < today ? 'Was due' : 'Due'} ${day === today ? 'today' : day === plus(today, 1) ? 'tomorrow' : words(day, { month: 'short', day: 'numeric' })}`;

/** Open work that is due soon or late, the most urgent first. `due` holds a day for each requirement id. */
export const upcoming = <T extends { id: string; done: number; required: number }>(items: T[], due: Record<string, string>, today: string) =>
  items.filter((r) => left(r) && due[r.id] && due[r.id] <= plus(today, AHEAD)).map((item) => ({ item, day: due[item.id] })).sort((a, b) => a.day.localeCompare(b.day));

/** The student's own open to-dos that are due soon or late. */
export const closeBy = <T extends { day: string | null; done: boolean }>(todos: T[], today: string) =>
  todos.filter((t) => !t.done && t.day && t.day <= plus(today, TODO_AHEAD));
