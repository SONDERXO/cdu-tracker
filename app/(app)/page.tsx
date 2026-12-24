import type { Metadata } from 'next';
import Link from 'next/link';
import { AppleGame } from '@/components/apples';
import { Apple, Icon } from '@/components/icon';
import { SignTask } from '@/components/tasks';
import { TodoTile } from '@/components/todos';
import tasksCss from '@/components/tasks.module.css';
import { getBoard, getDuties, getScores, getToday } from '@/lib/cases';
import { dueLine } from '@/lib/due';
import { AREAS, headline, needs, plus, soon, withShift } from '@/lib/duty';
import { dayOf, dayWord, timeLeft } from '@/lib/time';
import { caughtUp, greeting, hungry } from '@/lib/voice';
import css from './today.module.css';

export const metadata: Metadata = { title: 'Today' };

export default async function Today() {
  const [{ first, toSign, toFinish, toHandIn, todos, later, count: n }, plan, board] = await Promise.all([getToday(), getDuties(), getBoard()]);
  const now = Date.now(), today = dayOf(now);
  const days = soon(plan, today), empty = !n && !toSign.length && !days.length;
  const open = toSign.filter((t) => !t.done);
  const which = n === 1 ? 'It' : 'The first one', one = n === 1 ? 'It' : 'One';
  const due = [...toHandIn, ...todos].flatMap((t) => t.day ?? []).sort()[0];
  const hint = open.length
    ? timeLeft(open[0].due, now).late ? `${which} is past 24\u00a0hours.` : `${which} runs out\u00a0${dayWord(open[0].due, now)}.`
    : due < today ? `${one} is past its due\u00a0date.`
    : due <= plus(today, 1) ? `${one} is due\u00a0${due === today ? 'today' : 'tomorrow'}.`
    : n ? 'Nothing is urgent\u00a0now.' : later ? `Your ${later > 1 ? `${later} to\u2011dos` : 'to\u2011do'} can\u00a0wait.` : caughtUp(now);

  return (
    <>
      <div className={css.head}>
        <div>
          <h1 aria-live="polite">{n || 'Nothing'}{n ? `\u00a0thing${n > 1 ? 's' : ''}` : ''} to&nbsp;do.</h1>
          <p className="lead">{greeting(first, now)} {hint}</p>
        </div>
        {!empty && <Link href="/play" prefetch={false} className={`btn outline ${css.play}`}><Apple width="24" height="24" /><span>Play<span className="hidden"> the apple game</span></span></Link>}
      </div>
      {!n && <Link href="/log" className={`btn solid ${css.log}`}>Log a case</Link>}
      <div className={css.list}>
        {empty && <AppleGame line={hungry(now)} scores={await getScores()} />}
        {toSign.map((t) => <SignTask key={t.id} task={t} now={now} quiet={t.id !== open[0]?.id} link />)}
        {days.map((day) => {
          const { area, shift } = plan[day], need = needs(area, board), more = need.length - 3;
          return (
            <section key={day} className={`tile ${tasksCss.signed}`}>
              <span className={tasksCss.tick}><Icon name="duty" size={26} /></span>
              <div>
                <h2>{withShift(headline(area, day, today), shift)}</h2>
                {need.length > 0 && <p>Still needed: {need.slice(0, 3).map((r) => `${r.name}\u00a0(${r.n})`).join(', ')}{more > 0 && ` and ${more}\u00a0more`}.</p>}
                <p>{AREAS[area].bring}</p>
              </div>
              <Link href="/duty" className="btn outline">See my duty</Link>
            </section>
          );
        })}
        {todos.length + toHandIn.length + toFinish.length > 0 && (
          <div className={css.two}>
            {todos.map((t) => <TodoTile key={t.id} todo={t} today={today} />)}
            {toHandIn.map(({ item, day }) => (
              <section key={item.id} className={`tile ${tasksCss.small}`}>
                <div><h2>Hand in your {item.name.replace('-', '\u2011')}</h2><p>{dueLine(day, today)}</p></div>
                <Link href={`/cases/${item.id}`} className="btn outline">Open it<span className="hidden">: {item.name}</span></Link>
              </section>
            ))}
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
