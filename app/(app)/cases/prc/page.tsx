import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Blocks, Switch } from '@/components/cases';
import css from '@/components/cases.module.css';
import { Icon } from '@/components/icon';
import { getBoard, type Item } from '@/lib/cases';
import { AREAS } from '@/lib/duty';
import { left, nextStep, percent } from '@/lib/progress';
import { clock, timeLeft } from '@/lib/time';
import { casesLine } from '@/lib/voice';

export const metadata: Metadata = { title: 'PRC cases' };

export default async function Prc() {
  const board = await getBoard();
  const items = board.filter((r) => r.track === 'PRC');
  const n = items.reduce((sum, r) => sum + left(r), 0), all = items.reduce((sum, r) => sum + r.required, 0);
  return (
    <>
      <div className={css.head}>
        <h1>{n ? <>{n}&nbsp;case{n > 1 && 's'} to&nbsp;go.</> : <>All cases&nbsp;done.</>}</h1>
        <Switch on="PRC" prc={percent(items)} college={percent(board.filter((r) => r.track === 'COLLEGE'))} />
      </div>
      <p className="lead">{casesLine(items)}</p>
      <div className={css.prc}>
        <Next items={items}>
          <p className={css.big}><strong>{all - n}</strong><span>of {all}<br />logged</span></p>
          <span aria-hidden="true" className={css.bar}><i style={{ width: `${((all - n) / all) * 100}%` }} /></span>
        </Next>
        <div>
          {[AREAS.OR, AREAS.DR].map(({ name, code }) => {
            const here = items.filter((r) => r.course_code === code), open = here.reduce((sum, r) => sum + left(r), 0);
            return (
              <section key={code} className={css.room}>
                <div className={css.sum}><h2>{name}</h2><p>{open ? `${open}\u00a0to\u00a0go` : 'Complete'}</p></div>
                {here.map((r) => (
                  <div key={r.id} className={css.kind}>
                    <Link href={`/cases/${r.id}`} className={css.type}><h3>{r.name}</h3><p>{left(r) ? `${r.done} of ${r.required}` : 'Complete'}</p></Link>
                    <Blocks item={r} className={css.slots} />
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}

/** The one large tile. It is dark when a case waits for the student. */
function Next({ items, children }: { items: Item[]; children: ReactNode }) {
  const step = nextStep(items);
  const { title, text, href, label } = words(step);
  return (
    <section className={`${css.next} ${step?.entry ? css.now : ''}`}>
      {children}
      <div><h2>{title}</h2><p>{text}</p></div>
      <Link href={href} className="btn white">{step && !step.entry && <Icon name="plus" size={20} weight={2.8} />}{label}</Link>
    </section>
  );
}

function words(step: ReturnType<typeof nextStep<Item>>) {
  if (!step) return { title: 'That was the last one.', text: 'Now see what the College still needs from\u00a0you.', href: '/cases', label: 'Go to College' };
  const { item, entry, state } = step, name = item.name.toLowerCase(), now = Date.now();
  if (entry && state === 'unsigned') {
    const due = Date.parse(entry.occurred_at!) + 86_400_000;
    return { title: `Get your ${name} signed`, text: timeLeft(due, now).late ? 'The 24\u00a0hours are over. Get it signed\u00a0anyway.' : `You have until ${clock(due, now)}.`, href: `/case/${entry.id}`, label: 'Open the case' };
  }
  if (entry) return { title: `${state === 'returned' ? 'Fix' : 'Finish'} your ${name}`, text: state === 'returned' ? 'Your teacher sent it\u00a0back.' : 'Some details are still\u00a0missing.', href: `/case/${entry.id}/edit`, label: 'Open the case' };
  const text = !item.done ? 'A good one to start\u00a0with.' : left(item) === 1 ? 'One more and it is\u00a0complete.' : `${left(item)} more and it is\u00a0complete.`;
  return { title: item.name, text, href: `/log?for=${item.id}`, label: 'Log it' };
}
