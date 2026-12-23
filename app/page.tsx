import type { Metadata } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { DueTask, ReturnedTask, SignTask } from '@/components/tasks';
import { dayWord, timeLeft } from '@/lib/time';
import { getToday } from '@/lib/today';
import css from './today.module.css';

export const metadata: Metadata = { title: 'Today' };

export default async function Today() {
  await connection(); // the page depends on the time, so it is made fresh for each visit
  const { student, tasks } = await getToday();
  const now = Date.now();
  const open = tasks.filter((t) => !t.done);
  const n = open.length;
  const toSign = tasks.filter((t) => t.kind === 'sign').sort((a, b) => a.due - b.due);
  const others = tasks.filter((t) => t.kind !== 'sign');
  const urgent = toSign.find((t) => !t.done);
  const which = n === 1 ? 'It' : 'The first one';
  const hint = urgent
    ? timeLeft(urgent.due, now).late ? `${which} is past 24\u00a0hours.` : `${which} runs out\u00a0${dayWord(urgent.due, now)}.`
    : n ? 'Nothing is urgent\u00a0now.' : 'Finished a case? Log it while the details are\u00a0fresh.';

  return (
    <>
      <h1 aria-live="polite">{n || 'Nothing'}{n ? `\u00a0thing${n > 1 ? 's' : ''}` : ''} to&nbsp;do.</h1>
      <p className="lead">Hi {student}. {hint}</p>
      {!n && <Link href="/log" prefetch={false} className={`btn solid ${css.log}`}>Log a case</Link>}
      <div className={css.list}>
        {toSign.map((t) => <SignTask key={t.id} task={t} now={now} />)}
        {others.length > 0 && (
          <div className={css.two}>
            {others.map((t) => (t.kind === 'due' ? <DueTask key={t.id} task={t} /> : <ReturnedTask key={t.id} task={t} now={now} />))}
          </div>
        )}
      </div>
    </>
  );
}
