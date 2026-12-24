'use client';

import { useRouter } from 'next/navigation';
import { useOptimistic, useState, useTransition, type ReactNode } from 'react';
import { deleteCase, saveCase, tickTopic } from '@/app/actions';
import type { Item } from '@/lib/cases';
import { confetti } from '@/components/shared/confetti';
import { useSave } from '@/components/shared/hooks';
import { Icon } from '@/components/shared/icon';
import { Problem } from '@/components/shared/tasks';
import css from './cases.module.css';

/** For work with nothing to fill in, such as a case study. */
export function SaveDone({ id, white = false }: { id: string; white?: boolean }) {
  const { saving, error, save } = useSave();
  return (
    <div className={css.under}>
      <button type="button" className={`btn ${white ? 'white' : 'solid'}`} disabled={saving} onClick={() => save(() => saveCase(null, id, new FormData()), confetti)}>
        {saving ? 'Saving…' : <><Icon name="check" size={20} weight={2.8} />Mark as done</>}
      </button>
      <Problem text={error} />
    </div>
  );
}

export function Reading({ item, ticks, children }: { item: Item; ticks: string[]; children: ReactNode }) {
  const [on, flip] = useOptimistic(ticks, (now, topic: string) => (now.includes(topic) ? now.filter((t) => t !== topic) : [...now, topic]));
  const [, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const n = item.checklist.filter((t) => on.includes(t)).length, open = item.checklist.length - n;
  const tick = (topic: string, value: boolean) => start(async () => {
    flip(topic);
    const problem = await tickTopic(item.id, topic, value).catch(() => 'Not saved. Check your connection, then try again.');
    start(() => setError(problem));
  });
  return (
    <>
      <h1 aria-live="polite">{item.name}, {item.done ? 'done.' : open ? `${open}\u00a0topic${open > 1 ? 's' : ''} to\u00a0go.` : 'ready.'}</h1>
      <p className="lead">{item.description}</p>
      {children}
      <div className={css.split}>
        <ul className={`tile ${css.topics}`}>
          {item.checklist.map((t) => (
            <li key={t}><label><input type="checkbox" checked={on.includes(t)} onChange={(e) => tick(t, e.target.checked)} /><span className={css.box}><Icon name="check" size={20} weight={3.2} /></span>{t}</label></li>
          ))}
        </ul>
        <section className={css.count}>
          <p className={css.big}><strong>{n}</strong><span>of {item.checklist.length} topics<br />written</span></p>
          {item.rules.length > 0 && <ul className={css.lines}>{item.rules.map((r) => <li key={r}>{r}</li>)}</ul>}
          <Problem text={error} />
          <div className={css.foot}>
            {item.done ? <><p>{item.entries[0].carried ? <>Done in your Excel&nbsp;tracker.</> : <>Marked as&nbsp;done.</>}</p><DeleteCase id={item.entries[0].id} to={`/cases/${item.id}`} label="Not done yet" /></>
              : open ? <p>Tick every topic to finish&nbsp;it.</p> : <SaveDone id={item.id} white />}
          </div>
        </section>
      </div>
    </>
  );
}

export function DeleteCase({ id, to, label }: { id: string; to: string; label?: string }) {
  const [asking, setAsking] = useState(false);
  const { saving, error, save } = useSave();
  const router = useRouter();
  const go = () => save(() => deleteCase(id), () => router.push(to));
  if (label) return <><button type="button" className="btn ghost" disabled={saving} onClick={go}>{saving ? 'Saving…' : label}</button><Problem text={error} /></>;
  return (
    <div className={css.under}>
      {asking ? (
        <>
          <p role="status">Delete it for good?</p>
          <button type="button" className="btn solid" disabled={saving} onClick={go}>{saving ? 'Deleting…' : 'Delete'}</button>
          <button type="button" className="btn outline" autoFocus disabled={saving} onClick={() => setAsking(false)}>Keep it</button>
        </>
      ) : <button type="button" className="btn outline" onClick={() => setAsking(true)}>Delete this case</button>}
      <Problem text={error} />
    </div>
  );
}
