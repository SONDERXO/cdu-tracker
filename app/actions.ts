'use server';

import { revalidatePath } from 'next/cache';
import { dateProblem } from '@/lib/time';
import { setDate, setDone } from '@/lib/today';

// shortcut: anyone who can open the site can call these. Check the signed-in student here in build step 2, before it goes online.
// Each action returns what went wrong in plain words, or null when it worked.
const GONE = 'This task is gone. Reload the page.';

export async function markTask(id: string, done: boolean): Promise<string | null> {
  if (!setDone(id, done === true)) return GONE;
  revalidatePath('/', 'layout');
  return null;
}

export async function sendDate(id: string, date: string): Promise<string | null> {
  const problem = dateProblem(date, Date.now());
  if (problem) return problem;
  if (!setDone(id, true)) return GONE;
  setDate(date);
  revalidatePath('/', 'layout');
  return null;
}
