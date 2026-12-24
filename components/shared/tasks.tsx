'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import type * as Cases from '@/lib/cases';
import { clock, SIGNED_STAYS, timeLeft } from '@/lib/time';
import { useActions } from './actions';
import { confetti } from './confetti';
import { useFocusOnChange, useNow, useSave } from './hooks';
import { Icon } from './icon';
import css from './tasks.module.css';

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
export const Problem = ({ id, text }: { id?: string; text: string | null }) => (text ? <p id={id} role="alert" className={css.problem}>{text}</p> : null);

/** A delivery nobody has signed yet. `quiet` is for the second one and further, because only one tile per screen is large and dark. */
export function SignTask({ task, now, quiet = false, link = false }: { task: Cases.SignTask; now: number; quiet?: boolean; link?: boolean }) {
  const { saving, error, save } = useSave();
  const { markSigned } = useActions();
  const time = useNow(now);
  const left = timeLeft(task.due, time);
  const box = useFocusOnChange<HTMLElement>(task.done ? 'done' : 'open');
  const [closed, setClosed] = useState(false);

  const close = async () => {
    const tile = box.current;
    if (!tile) return; // closed already
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await tile.animate({ height: [`${tile.offsetHeight}px`, '0px'], paddingBlock: ['', '0px'], opacity: [1, 0] }, { duration: 300, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }).finished;
    if (tile.contains(document.activeElement)) document.getElementById('main')?.focus({ preventScroll: true });
    setClosed(true);
  };
  useEffect(() => {
    if (!task.done) return;
    const timer = setTimeout(close, SIGNED_STAYS); // by then the server leaves it out too
    return () => { clearTimeout(timer); setClosed(false); };
  }, [task.done]);

  if (task.done) return closed ? null : (
    <section ref={box} className={`tile ${css.signed}`}>
      <span className={css.tick}><Icon name="check" size={26} weight={3} /></span>
      <div><h2>{capital(task.name)} signed</h2><p>It counts now.</p></div>
      <button type="button" className="btn outline" disabled={saving} onClick={() => save(() => markSigned(task.id, false))}>{saving ? 'Saving…' : 'Undo'}</button>
      <button type="button" className={css.close} aria-label="Close" onClick={close}><Icon name="close" size={20} weight={2.6} /></button>
      <Problem text={error} />
    </section>
  );
  return (
    <section ref={box} className={`tile ${css.focus} ${quiet ? css.quiet : ''}`}>
      <div className={css.say}>
        <h2>Get your {task.name}&nbsp;signed</h2>
        {left.late
          ? <p>The 24&nbsp;hours are over.<br />Get it signed anyway, then your teacher decides if it&nbsp;counts.</p>
          : <p>Ask your Clinical Instructor (CI).<br />After 24&nbsp;hours the case may not&nbsp;count.</p>}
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
