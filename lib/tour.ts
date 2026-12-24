/** What a student tries in the tour, in this order. */
export const TASKS = ['log', 'sign', 'todo', 'duty'] as const;
export type Task = (typeof TASKS)[number];
/** What to press next. components/tour/tour.tsx knows where each one is. */
export type Press = 'log' | 'save' | 'today' | 'sign' | 'todo' | 'idea' | 'tick' | 'duty' | 'plan' | 'finish';
/** The big line, the sentence under it, what to press, and the words on that button. */
type Step = { line: string; how: string; press: Press; name?: string };

/** What each screen is for. */
const FOR: Record<string, string> = {
  '/cases': 'Cases shows what’s left.', '/log': 'What did you do?', '/': 'Today shows what’s next.', '/todo': 'To-do is your own list.', '/duty': 'Duty is your calendar.',
};

/** What the tour says on the screen `at`. It follows what is done, not a step count, so a student may open any screen and undo anything. */
export function guide(done: Record<Task, boolean>, at: string, { listed, planning }: { listed: boolean; planning: boolean }): Step {
  const step = (how: string, press: Press, name?: string, line = FOR[at]): Step => ({ line, how, press, name });
  // Where something was just finished, the big line says so.
  const after = (screen: string, line: string) => (at === screen ? line : undefined);
  switch (TASKS.find((t) => !done[t])) {
    case 'log': return at === '/log'
      ? step('Only the date and the time are needed.', 'save', 'Save case')
      : step('Pretend you just helped with a delivery.', 'log', 'Log a case');
    case 'sign': return at === '/'
      ? step('Pretend your CI just signed it.', 'sign', 'It’s signed')
      : step('Ask your Clinical Instructor (CI) within 24 hours.', 'today', 'Today', after('/cases', 'Saved. Now get it signed.'));
    case 'todo': return at !== '/todo'
      ? step('Next, your own list.', 'todo', 'To-do', after('/', 'That one counts.'))
      : listed ? step('Press the box in front of it.', 'tick', undefined, 'Now check it off.') : step('Write something down, or tap an idea.', 'idea');
    case 'duty': return at !== '/duty'
      ? step('Last, your duty dates.', 'duty', 'Duty', after('/todo', 'Nice. One more.'))
      : planning ? step('Pick a place, then tap a day.', 'save', 'Save my dates', 'Which days?') : step('Put your duty dates in it.', 'plan', 'Add duty dates');
    default: return step(at === '/duty' ? 'Each duty shows what you still need there.' : 'Look around as long as you like.', 'finish', 'Finish', 'That’s how it works.');
  }
}
