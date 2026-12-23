import { cache } from 'react';
import { dayOf } from './time.ts';

type Base = { id: string; name: string; done: boolean };
/** A delivery case nobody has signed yet. `due` is 24 hours after the delivery. */
export type SignTask = Base & { kind: 'sign'; teacher: string; due: number };
/** A case the teacher sent back because its date is wrong. */
export type ReturnedTask = Base & { kind: 'returned'; teacher: string; comment: string; date: string };
/** Work with a deadline that is written somewhere else. */
export type DueTask = Base & { kind: 'due'; group: boolean; due: string; href: string };
export type Task = SignTask | ReturnedTask | DueTask;

// shortcut: invented examples kept in memory, gone when the server restarts. Read the database here in build step 3.
const DAY = 86_400_000;
const kept = ((globalThis as { exampleToday?: { done: Set<string>; date?: string } }).exampleToday ??= { done: new Set() });

function examples(now: number): Task[] {
  return [
    { id: 'assisted-1', kind: 'sign', name: 'assisted delivery', teacher: 'D.\u00a0Ramos', due: now + 5.4 * 3_600_000, done: false },
    { id: 'cord-3', kind: 'returned', name: 'cord care', teacher: 'D.\u00a0Ramos', comment: 'Please correct the date.', date: kept.date ?? dayOf(now - 2 * DAY), done: false },
    { id: 'ob-gyne', kind: 'due', name: 'OB-Gyne case study', group: true, due: dayOf(now + 9 * DAY), href: '/cases/ob-gyne-case-study', done: false },
  ];
}

/** What the student has to do today, most urgent first. Tasks finished today stay in the list, marked done. */
export const getToday = cache(async (): Promise<{ student: string; tasks: Task[] }> => {
  // EXAMPLE=empty, slow or error shows those states until a real database can cause them.
  const mode = process.env.EXAMPLE;
  if (mode === 'slow') await new Promise((r) => setTimeout(r, 4000));
  if (mode === 'error') throw new Error('Example of a failed load');
  const tasks = mode === 'empty' ? [] : examples(Date.now());
  return { student: 'Mika', tasks: tasks.map((t) => ({ ...t, done: kept.done.has(t.id) })) };
});

/** Returns false when there is no such task. */
export function setDone(id: unknown, done: boolean) {
  if (!examples(0).some((t) => t.id === id && t.kind !== 'due')) return false;
  if (done) kept.done.add(id as string);
  else kept.done.delete(id as string);
  return true;
}

export function setDate(date: string) {
  kept.date = date;
}
