// Every time in the app is Philippine time, wherever the server or the phone is.
const ZONE = 'Asia/Manila';
const HOUR = 3_600_000;

/** The calendar day of a moment, for example "2027-01-13". */
export const dayOf = (t: number) => new Intl.DateTimeFormat('en-CA', { timeZone: ZONE }).format(t);

/** What is left before `due`. `part` is the share of the 24 hours that remains, from 0 to 1. */
export function timeLeft(due: number, now: number) {
  const ms = due - now;
  if (ms <= 0) return { late: true, n: 0, unit: 'hours', part: 0 };
  const hours = Math.floor(ms / HOUR);
  const n = hours || Math.max(1, Math.floor(ms / 60_000));
  return { late: false, n, unit: (hours ? 'hour' : 'minute') + (n === 1 ? '' : 's'), part: Math.min(1, ms / (24 * HOUR)) };
}

const parts = (t: number) => {
  const all = new Intl.DateTimeFormat('en-US', { timeZone: ZONE, hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(t);
  const get = (type: string) => all.find((p) => p.type === type)?.value ?? '';
  const hour = Number(get('hour')), half = get('dayPeriod').toLowerCase();
  return { hour, minute: get('minute'), half, hour24: (hour % 12) + (half === 'pm' ? 12 : 0) };
};

/** The day of a coming moment in words. Made for the 24-hour limit, so it never looks further than tomorrow. */
export function dayWord(t: number, now: number) {
  const { hour24 } = parts(t);
  if (dayOf(t) === dayOf(now)) return hour24 >= 18 ? 'tonight' : 'today';
  // In the evening, 1 am is still "tonight". "Tomorrow" would sound a day away.
  return hour24 < 5 && t - now < 12 * HOUR ? 'tonight' : 'tomorrow';
}

/** For example "9:40 tonight", "1:05 am tonight" or "2:15 pm tomorrow". */
export function clock(t: number, now: number) {
  const { hour, minute, half } = parts(t);
  const word = dayWord(t, now);
  return `${hour}:${minute} ${word === 'tonight' && half === 'pm' ? '' : half + ' '}${word}`;
}

/** "Friday, January 22" from "2027-01-22". */
export const longDate = (day: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' }).format(new Date(`${day}T00:00Z`));

/** What is wrong with a date a student sent, or null when it is fine. */
export function dateProblem(day: unknown, now: number) {
  const real = new Date(`${day}T00:00Z`);
  if (typeof day !== 'string' || Number.isNaN(+real) || real.toISOString().slice(0, 10) !== day) return 'Pick a date.';
  return day > dayOf(now) ? 'That date is in the future. Pick the day it happened.' : null;
}
