import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Apple, Icon } from '@/components/shared/icon';
import { SignTask } from '@/components/shared/tasks';
import { TodoTile } from '@/components/todos/todos';
import tasksCss from '@/components/shared/tasks.module.css';
import { getBoard, getDuties, getToday } from '@/lib/cases';
import { dueLine } from '@/lib/due';
import { AREAS, headline, needs, nextDuty, plus, SHIFTS, soon, withShift } from '@/lib/duty';
import { nextStep } from '@/lib/progress';
import { dayOf, dayWord, timeLeft } from '@/lib/time';
import { caughtUp, goal, greeting } from '@/lib/voice';
import css from './today.module.css';

export const metadata: Metadata = { title: 'Today' };

export default async function Today() {
  const [{ first, toSign, toFinish, toHandIn, todos, later, count: n }, plan, board] = await Promise.all([getToday(), getDuties(), getBoard()]);
  const now = Date.now(), today = dayOf(now);
  const open = toSign.filter((t) => !t.done);
  const which = n === 1 ? 'It' : 'The first one', one = n === 1 ? 'It' : 'One';
  const due = [...toHandIn, ...todos].flatMap((t) => t.day ?? []).sort()[0];
  const hint = open.length
    ? timeLeft(open[0].due, now).late ? `${which} is past 24\u00a0hours.` : `${which} runs out\u00a0${dayWord(open[0].due, now)}.`
    : due < today ? `${one} is past its due\u00a0date.`
    : due <= plus(today, 1) ? `${one} is due\u00a0${due === today ? 'today' : 'tomorrow'}.`
    : n ? 'Nothing is urgent\u00a0now.' : later ? `Your ${later > 1 ? `${later} to\u2011dos` : 'to\u2011do'} can\u00a0wait.` : caughtUp(now);

  // Nothing waits, so the screen shows what comes next: a PRC case, or when those are done, something for the College.
  const [next] = n ? [] : ['PRC', 'COLLEGE'].flatMap((track) => nextStep(board.filter((r) => r.track === track))?.item ?? []);
  const close = soon(plan, today), ahead = nextDuty(plan, today);

  return (
    <>
      <div className={css.head}>
        <div>
          <h1 aria-live="polite">{n || 'Nothing'}{n ? `\u00a0thing${n > 1 ? 's' : ''}` : ''} to&nbsp;do.</h1>
          <p className="lead">{greeting(first, now)} {hint}</p>
        </div>
        <Link href="/play" prefetch={false} className={`btn outline ${css.play}`}><Apple width="24" height="24" /><span>Play<span className="hidden"> the apple game</span></span></Link>
      </div>
      <div className={css.list}>
        {toSign.map((t) => <SignTask key={t.id} task={t} now={now} quiet={t.id !== open[0]?.id} link />)}
        {next && (
          <section className={`tile ${tasksCss.focus} ${tasksCss.next}`}>
            <div className={tasksCss.say}><h2>Next up: {next.name}</h2><p>{goal(next)}</p></div>
            <div className={tasksCss.time}>
              <p><strong>{next.done}</strong> <span>of {next.required}<br />done</span></p>
              <span aria-hidden="true" className={tasksCss.track}><span style={{ '--part': next.done / next.required } as CSSProperties} /></span>
            </div>
            <div className={tasksCss.act}>
              {next.date_field || next.guidebook_fields.length
                ? <Link href={`/log?for=${next.id}`} className="btn white"><Icon name="plus" size={20} weight={2.8} />Log it</Link>
                : <Link href={`/cases/${next.id}`} className="btn white">Open it</Link>}
              <Link href={next.track === 'PRC' ? '/cases/prc' : '/cases'} className="btn ghost">See all cases</Link>
            </div>
          </section>
        )}
        {close.map((day) => {
          const { area, shift, hospital } = plan[day], need = needs(area, board), more = need.length - 3;
          return (
            <section key={day} className={`tile ${tasksCss.signed}`}>
              <span className={tasksCss.tick}><Icon name="duty" size={26} /></span>
              <div>
                <h2>{withShift(headline(area, day, today), shift)}</h2>
                {shift && <p>{SHIFTS[shift].hours}</p>}
                {hospital && <p>{hospital}</p>}
                {need.length > 0 && <p>Still needed: {need.slice(0, 3).map((r) => `${r.name}\u00a0(${r.n})`).join(', ')}{more > 0 && ` and ${more}\u00a0more`}.</p>}
                <p>{AREAS[area].bring}</p>
              </div>
              <Link href="/duty" className="btn outline">See my duty</Link>
            </section>
          );
        })}
        {!n && (
          <div className={css.two}>
            {!close.length && (
              <section className={`tile ${tasksCss.small}`}>
                {ahead
                  ? <div><h2>{withShift(headline(plan[ahead].area, ahead, today), plan[ahead].shift)}</h2>{plan[ahead].hospital && <p>{plan[ahead].hospital}</p>}<p>{AREAS[plan[ahead].area].bring}</p></div>
                  : <div><h2>When is your next&nbsp;duty?</h2><p>Add your dates. Today reminds you the day&nbsp;before.</p></div>}
                <Link href="/duty" className="btn outline">{ahead ? 'See my duty' : 'Add duty dates'}</Link>
              </section>
            )}
            <section className={`tile ${tasksCss.small}`}>
              {later
                ? <div><h2>{later} to&#8209;do{later > 1 && 's'} for&nbsp;later</h2><p>Nothing on your list is due&nbsp;soon.</p></div>
                : <div><h2>Anything to&nbsp;remember?</h2><p>Write it on your to&#8209;do&nbsp;list.</p></div>}
              <Link href="/todo" className="btn outline">Open my list</Link>
            </section>
          </div>
        )}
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
