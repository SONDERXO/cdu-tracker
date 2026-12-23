'use client';

import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import { markSigned } from '@/app/actions';
import type * as Cases from '@/lib/cases';
import { clock, moment, timeLeft } from '@/lib/time';
import { confetti } from './confetti';
import { useFocusOnChange, useNow, useSave } from './hooks';
import { Icon } from './icon';
import css from './tasks.module.css';

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
export const Problem = ({ id, text }: { id?: string; text: string | null }) => (text ? <p id={id} role="alert" className={css.problem}>{text}</p> : null);

/** Ink on paper. It lands only when the signature is new. */
export const Stamp = ({ at, land }: { at: string; land: boolean }) => (
  <span aria-hidden="true" className={`${css.stamp} ${land ? css.land : ''}`}><strong>Signed</strong>{moment(Date.parse(at))}</span>
);

/** A delivery nobody has signed yet. `quiet` is for the second one and further, because only one tile per screen is large and dark. */
export function SignTask({ task, now, quiet = false, link = false }: { task: Cases.SignTask; now: number; quiet?: boolean; link?: boolean }) {
  const { saving, error, save } = useSave();
  const time = useNow(now);
  const [old] = useState(task.done); // already signed when the page opened
  const left = timeLeft(task.due, time);
  const box = useFocusOnChange<HTMLElement>(task.done ? 'done' : 'open');

  if (task.done) return (
    <section ref={box} className={`tile ${css.signed}`}>
      {task.signed && <Stamp at={task.signed} land={!old} />}
      <div><h2>{capital(task.name)} signed</h2><p>It counts now.</p></div>
      <button type="button" className="btn outline" disabled={saving} onClick={() => save(() => markSigned(task.id, false))}>{saving ? 'Saving…' : 'Undo'}</button>
      <Problem text={error} />
    </section>
  );
  return (
    <section ref={box} className={`tile ${css.focus} ${quiet ? css.quiet : ''}`}>
      <div className={css.say}>
        <h2>Get your {task.name}&nbsp;signed</h2>
        {left.late
          ? <p>The 24&nbsp;hours are over.<br />Get it signed anyway, then your teacher decides if it&nbsp;counts.</p>
          : <p>Ask the nurse on duty.<br />After 24&nbsp;hours the case may not&nbsp;count.</p>}
      </div>
      <div className={css.time}>
        <p><strong>{left.n}</strong> <span>{left.unit} left{!left.late && <>,<br />until {clock(task.due, time)}</>}</span></p>
        <span aria-hidden="true" className={css.track}><span style={{ '--part': left.part } as CSSProperties} /></span>
      </div>
      <div className={css.act}>
        <button type="button" className={`btn ${quiet ? 'solid' : 'white'}`} disabled={saving} onClick={() => save(() => markSigned(task.id, true), confetti)}>{saving ? 'Saving…' : <><Icon name="check" size={20} weight={2.8} />It’s signed</>}</button>
        {link && <Link href={`/case/${task.id}`} className={`btn ${quiet ? 'outline' : 'ghost'}`}>See the case</Link>}
        <Problem text={error} />
      </div>
    </section>
  );
}
