import { plus, words } from './duty.ts';

/** "Fri, Jan 15". */
export const shortDay = (day: string) => words(day, { weekday: 'short', month: 'short', day: 'numeric' });

/** The first Monday after `today`. A week runs from Monday to Sunday. */
export const nextWeek = (today: string) => plus(today, 7 - ((new Date(today).getUTCDay() + 6) % 7));

/** The dates a student can pick with one tap. An empty day means no due date. */
export const quickDays = (today: string): [string, string][] => [['No date', ''], ['Today', today], ['Tomorrow', plus(today, 1)], ['Next week', nextWeek(today)]];

const ORDER = ['Late', 'Today', 'Tomorrow', 'This week', 'Next week', 'Later', 'No date', 'Done'];

/** The list in the order of time. Empty sections are left out. */
export function sections<T extends { day: string | null; done: boolean }>(todos: T[], today: string) {
  const tomorrow = plus(today, 1), monday = nextWeek(today);
  const of = ({ day, done }: T) =>
    done ? 'Done' : !day ? 'No date' : day < today ? 'Late' : day === today ? 'Today' : day === tomorrow ? 'Tomorrow' : day < monday ? 'This week' : day < plus(monday, 7) ? 'Next week' : 'Later';
  const sorted = [...todos].sort((a, b) => (a.day ?? '').localeCompare(b.day ?? ''));
  return ORDER.map((name) => ({ name, todos: sorted.filter((t) => of(t) === name) })).filter((s) => s.todos.length);
}
