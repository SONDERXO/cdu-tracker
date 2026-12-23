import type { Metadata } from 'next';
import Link from 'next/link';
import { SignTask } from '@/components/tasks';
import tasksCss from '@/components/tasks.module.css';
import { getToday } from '@/lib/cases';
import { dayWord, timeLeft } from '@/lib/time';
import { caughtUp, greeting } from '@/lib/voice';
import css from './today.module.css';

export const metadata: Metadata = { title: 'Today' };

export default async function Today() {
  const { first, toSign, toFinish } = await getToday();
  const now = Date.now();
  const open = toSign.filter((t) => !t.done);
  const n = open.length + toFinish.length;
  const which = n === 1 ? 'It' : 'The first one';
  const hint = open.length
    ? timeLeft(open[0].due, now).late ? `${which} is past 24\u00a0hours.` : `${which} runs out\u00a0${dayWord(open[0].due, now)}.`
    : n ? 'Nothing is urgent\u00a0now.' : caughtUp(now);

  return (
    <>
      <h1 aria-live="polite">{n || 'Nothing'}{n ? `\u00a0thing${n > 1 ? 's' : ''}` : ''} to&nbsp;do.</h1>
      <p className="lead">{greeting(first, now)} {hint}</p>
      {!n && <Link href="/log" className={`btn solid ${css.log}`}>Log a case</Link>}
      <div className={css.list}>
        {toSign.map((t) => <SignTask key={t.id} task={t} now={now} quiet={t.id !== open[0]?.id} link />)}
        {toFinish.length > 0 && (
          <div className={css.two}>
            {toFinish.map((t) => (
              <section key={t.id} className={`tile ${tasksCss.small}`}>
                <div>
                  <h2>{t.comment ? 'Fix' : 'Finish'} your {t.kind?.toLowerCase()} {t.name.toLowerCase().replace(/s$/, '')}</h2>
                  <p>{t.comment ? `Your teacher sent it back: “${t.comment}”` : 'Some details are still missing. It counts once they are\u00a0in.'}</p>
                </div>
                <Link href={`/case/${t.id}/edit`} className="btn outline">Open it<span className="hidden">: {t.name}</span></Link>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
