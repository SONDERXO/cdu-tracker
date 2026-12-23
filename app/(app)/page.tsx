import type { Metadata } from 'next';
import Link from 'next/link';
import { Icon } from '@/components/icon';
import { SignTask } from '@/components/tasks';
import tasksCss from '@/components/tasks.module.css';
import { getBoard, getDuties, getToday } from '@/lib/cases';
import { AREAS, headline, needs, soon } from '@/lib/duty';
import { dayOf, dayWord, timeLeft } from '@/lib/time';
import { caughtUp, greeting } from '@/lib/voice';
import css from './today.module.css';

export const metadata: Metadata = { title: 'Today' };

export default async function Today() {
  const [{ first, toSign, toFinish }, plan, board] = await Promise.all([getToday(), getDuties(), getBoard()]);
  const now = Date.now(), today = dayOf(now);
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
        {soon(plan, today).map((day) => {
          const area = plan[day], need = needs(area, board), more = need.length - 3;
          return (
            <section key={day} className={`tile ${tasksCss.signed}`}>
              <span className={tasksCss.tick}><Icon name="duty" size={26} /></span>
              <div>
                <h2>{headline(area, day, today)}</h2>
                {need.length > 0 && <p>Still needed: {need.slice(0, 3).map((r) => `${r.name}\u00a0(${r.n})`).join(', ')}{more > 0 && ` and ${more}\u00a0more`}.</p>}
                <p>{AREAS[area].bring}</p>
              </div>
              <Link href="/duty" className="btn outline">See my duty</Link>
            </section>
          );
        })}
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
