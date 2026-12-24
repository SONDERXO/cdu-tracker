import { left } from './progress.ts';

/** Where duty happens, what to bring, and which requirements can be met there, the most important first. A clinical teacher still has to check the lists. */
export const AREAS = {
  OR: { name: 'Operating Room', course: 'Medical-Surgical', code: 'MS', bring: 'Bring the green notebook.', ids: ['prc-or-major', 'prc-or-circulating', 'ms-or-minor', 'ms-surgical-case-study'] },
  DR: { name: 'Delivery Room', course: 'Maternal and Child', code: 'MCN', bring: 'Bring the pink notebook.', ids: ['prc-dr-assisted', 'prc-dr-handled', 'prc-dr-cord-care', 'mcn-labor-watch', 'mcn-apgar', 'mcn-leopolds', 'mcn-cord-dressing', 'mcn-ballard', 'mcn-postpartum', 'mcn-breastfeeding', 'mcn-ward-class', 'mcn-ob-gyne-case-study'] },
  MS: { name: 'Special areas', course: 'Medical-Surgical', code: 'MS', bring: 'Bring the dark blue notebook.', ids: ['ms-spa', 'ms-er', 'ms-neuro', 'ms-hemo', 'ms-cd', 'ms-ortho'] },
  CHN: { name: 'Community duty', course: 'Community Health', code: 'CHN', bring: 'Bring the brown notebook.', ids: ['chn-wound', 'chn-case-loads', 'chn-urine', 'chn-bench-conference', 'chn-survey'] },
  PSY: { name: 'Psychiatric ward', course: 'Psychiatric', code: 'PSYCH', bring: 'Bring your journal notebook.', ids: ['psych-group-therapy', 'psych-ward-activity', 'psych-journal', 'psych-case-study'] },
  // The College files say nothing about this course yet, so it has no requirements.
  GER: { name: 'Nursing home', course: 'Gerontology', code: 'GER', bring: 'Ask your CI what to bring.', ids: [] },
  RES: { name: 'Research day', course: 'Research', code: 'RESEARCH', bring: 'Go with your group.', ids: ['research'] },
};
export type Area = keyof typeof AREAS;
/** The database keeps the longer names. Students see these. */
export const SHIFTS = {
  Morning: { name: 'AM', from: '6:00\u00a0AM', to: '2:00\u00a0PM' },
  Afternoon: { name: 'PM', from: '2:00\u00a0PM', to: '10:00\u00a0PM' },
  Night: { name: 'Night', from: '10:00\u00a0PM', to: '6:00\u00a0AM' },
};
export type Shift = keyof typeof SHIFTS;
/** "6:00 AM to 2:00 PM" */
export const hours = (shift: Shift) => `${SHIFTS[shift].from} to\u00a0${SHIFTS[shift].to}`;
/** `shift` is null when the student did not say. */
export type Duty = { area: Area; shift: Shift | null };
/** Days such as "2027-01-15", each with its duty. */
export type Plan = Record<string, Duty>;

export const same = (a?: Duty, b?: Duty) => a?.area === b?.area && a?.shift === b?.shift;
/** "Operating Room, AM shift" */
export const withShift = (text: string, shift: Shift | null) => (shift ? `${text}, ${SHIFTS[shift].name.replace('Night', 'night')}\u00a0shift` : text);

// A calendar day has no time zone. Reading and writing it as UTC keeps it the same day everywhere.
export const words = (day: string, how: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', ...how }).format(Date.parse(day));
/** "Friday, January 15". */
export const longDay = (day: string) => words(day, { weekday: 'long', month: 'long', day: 'numeric' });

export function month(ym: string) {
  const first = new Date(`${ym}-01`), days: string[] = [];
  for (const d = new Date(first); d.getUTCMonth() === first.getUTCMonth(); d.setUTCDate(d.getUTCDate() + 1)) days.push(d.toISOString().slice(0, 10));
  return { name: words(days[0], { month: 'long', year: 'numeric' }), blanks: first.getUTCDay(), days };
}

/** The day `by` days later, or earlier. */
export const plus = (day: string, by: number) => new Date(Date.parse(day) + by * 86_400_000).toISOString().slice(0, 10);

/** The month `by` months later, or earlier. */
export function shift(ym: string, by: number) {
  const d = new Date(`${ym}-01`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}

export const nextDuty = (plan: Plan, today: string) => Object.keys(plan).filter((d) => d >= today).sort()[0];

/** Duty today and tomorrow, for the Today screen. Two days in the same place and shift show once. */
export const soon = (plan: Plan, today: string) => [today, plus(today, 1)].filter((day, i) => plan[day] && !(i && same(plan[day], plan[today])));

/** "today", "tomorrow", "on Friday" or "on January 20", for a day that is not over. */
export function onDay(day: string, today: string) {
  const away = Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000);
  return away === 0 ? 'today' : away === 1 ? 'tomorrow' : `on ${words(day, away < 7 ? { weekday: 'long' } : { month: 'long', day: 'numeric' })}`;
}

/** "Operating Room on Friday" */
export const headline = (area: Area, day: string, today: string) => `${AREAS[area].name} ${onDay(day, today)}`;

export type Need = { id: string; name: string; n: number };
export const needs = (area: Area, board: { id: string; name: string; done: number; required: number }[]): Need[] =>
  AREAS[area].ids.flatMap((id) => board.filter((r) => r.id === id && left(r))).map((r) => ({ id: r.id, name: r.name, n: left(r) }));

/** Deliveries first, because they must be signed within a day. */
const USUAL = ['prc-dr-assisted', 'prc-dr-handled', 'prc-dr-cord-care', 'prc-or-major', 'prc-or-circulating'];
/** The five choices on top of the log form. After a duty, also the morning after, they start with what is still open there. `items` must be loggable. */
export function quick(items: { id: string; name: string; done: number; required: number }[], plan: Plan, today: string) {
  const area = (plan[today] ?? plan[plus(today, -1)])?.area;
  const open = area ? needs(area, items).map((r) => r.id) : [];
  return { ids: [...new Set([...open, ...USUAL])].slice(0, USUAL.length), area: open.length ? area : undefined };
}

/** What to save after planning. */
export const changes = (old: Plan, now: Plan) => ({
  set: Object.entries(now).filter(([day, duty]) => !same(old[day], duty)).map(([day, duty]) => ({ day, ...duty })),
  drop: Object.keys(old).filter((day) => !now[day]),
});
