'use client';

import Link from 'next/link';
import { useId, useState, type CSSProperties } from 'react';
import { markTask, sendDate } from '@/app/actions';
import { clock, dayOf, longDate, timeLeft } from '@/lib/time';
import type * as Today from '@/lib/today';
import { useFocusOnChange, useNow, useSave } from './hooks';
import { Icon } from './icon';
import css from './tasks.module.css';

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
const Problem = ({ id, text }: { id?: string; text: string | null }) => (text ? <p id={id} role="alert" className={css.problem}>{text}</p> : null);

export function SignTask({ task, now }: { task: Today.SignTask; now: number }) {
  const { saving, error, save } = useSave();
  const time = useNow(now);
  const left = timeLeft(task.due, time);
  const box = useFocusOnChange<HTMLElement>(task.done ? 'done' : 'open');

  if (task.done) return (
    <section ref={box} className={`tile ${css.signed}`}>
      <span className={css.tick}><Icon name="check" size={26} weight={3} /></span>
      <div><h2>{capital(task.name)} signed</h2><p>{task.teacher} can check it now.</p></div>
      <button type="button" className="btn outline" disabled={saving} onClick={() => save(() => markTask(task.id, false))}>{saving ? 'Saving…' : 'Undo'}</button>
      <Problem text={error} />
    </section>
  );
  return (
    <section ref={box} className={`tile ${css.focus}`}>
      <div className={css.say}>
        <h2>Get your {task.name}&nbsp;signed</h2>
        {left.late
          ? <p>The 24&nbsp;hours are over.<br />Get it signed anyway, then {task.teacher} decides if it&nbsp;counts.</p>
          : <p>Ask the nurse on duty.<br />After 24&nbsp;hours the case may not&nbsp;count.</p>}
      </div>
      <div className={css.time}>
        <p><strong>{left.n}</strong> <span>{left.unit} left{!left.late && <>,<br />until {clock(task.due, time)}</>}</span></p>
        <span aria-hidden="true" className={css.track}><span style={{ '--part': left.part } as CSSProperties} /></span>
      </div>
      <div className={css.act}>
        <button type="button" className="btn white" disabled={saving} onClick={() => save(() => markTask(task.id, true))}>{saving ? 'Saving…' : <><Icon name="check" size={20} weight={2.8} />It’s signed</>}</button>
        <Link href={`/cases/${task.id}`} prefetch={false} className="btn ghost">See the case</Link>
        <Problem text={error} />
      </div>
    </section>
  );
}

export function ReturnedTask({ task, now }: { task: Today.ReturnedTask; now: number }) {
  const [editing, setEditing] = useState(false);
  const { saving, error, save } = useSave();
  const id = useId();
  const box = useFocusOnChange<HTMLElement>(task.done ? 'done' : editing ? 'editing' : 'open');

  if (task.done) return (
    <section ref={box} className={`tile ${css.small}`}>
      <div><h2>{capital(task.name)} sent&nbsp;again</h2><p>{task.teacher} will check the new&nbsp;date.</p></div>
      <div className={css.act}>
        <button type="button" className="btn outline" disabled={saving} onClick={() => save(() => markTask(task.id, false))}>{saving ? 'Saving…' : 'Undo'}</button>
        <Problem text={error} />
      </div>
    </section>
  );
  if (editing) return (
    <section ref={box} className={`tile ${css.small}`}>
      <form className={css.fix} onSubmit={(e) => {
        e.preventDefault();
        const date = String(new FormData(e.currentTarget).get('date'));
        save(() => sendDate(task.id, date), () => setEditing(false));
      }}>
        <h2><label htmlFor={id}>When was the {task.name}?</label></h2>
        <input id={id} name="date" type="date" required max={dayOf(now)} defaultValue={task.date} aria-invalid={!!error} aria-describedby={error ? `${id}-problem` : undefined} />
        <Problem id={`${id}-problem`} text={error} />
        <div className={css.act}>
          <button className="btn solid" disabled={saving}>{saving ? 'Sending…' : 'Send it again'}</button>
          <button type="button" className="btn outline" disabled={saving} onClick={() => setEditing(false)}>Cancel</button>
        </div>
      </form>
    </section>
  );
  return (
    <section ref={box} className={`tile ${css.small}`}>
      <div><h2>Fix the date on your {task.name}</h2><p>{task.teacher} sent it back: “{task.comment}”</p></div>
      <button type="button" className="btn solid" onClick={() => setEditing(true)}>Fix the date</button>
    </section>
  );
}

export function DueTask({ task }: { task: Today.DueTask }) {
  return (
    <section className={`tile ${css.small}`}>
      <div><h2>Write your {task.name.replaceAll('-', '\u2011')}</h2><p>{task.group && 'With your group. '}Due {longDate(task.due)}.</p></div>
      <Link href={task.href} prefetch={false} className="btn outline">Open it<span className="hidden">: {task.name}</span></Link>
    </section>
  );
}
