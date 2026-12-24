import type { Metadata } from 'next';
import Link from 'next/link';
import { Switch } from '@/components/cases/cases';
import css from '@/components/cases/cases.module.css';
import { getBoard, getDue } from '@/lib/cases';
import { dueShort } from '@/lib/due';
import { left, percent } from '@/lib/progress';
import { dayOf } from '@/lib/time';

export const metadata: Metadata = { title: 'College requirements' };

const COURSES = [['MCN', 'Maternal and Child'], ['CHN', 'Community Health'], ['MS', 'Medical-Surgical'], ['PSYCH', 'Psychiatric'], ['RESEARCH', 'Research']];

export default async function College({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const [board, due, { course }] = await Promise.all([getBoard(), getDue(), searchParams]);
  const today = dayOf(Date.now());
  const all = board.filter((r) => r.track === 'COLLEGE');
  const n = all.filter(left).length;
  const [code, name] = COURSES.find(([c]) => c === course) ?? COURSES[0];
  const items = all.filter((r) => r.course_code === code);
  return (
    <>
      <div className={css.head}>
        <h1>{n ? <>{n}&nbsp;requirement{n > 1 && 's'} to&nbsp;go.</> : <>College is&nbsp;done.</>}</h1>
        <Switch on="College" prc={percent(board.filter((r) => r.track === 'PRC'))} college={percent(all)} />
      </div>
      <p className="lead">{n ? <>Pick a course to see what is&nbsp;left.</> : <>Every requirement is done. Go&nbsp;celebrate.</>}</p>
      <nav aria-label="Course" className={css.courses}>
        {COURSES.map(([c, label]) => {
          const p = percent(all.filter((r) => r.course_code === c));
          return (
            <Link key={c} href={`/cases?course=${c}`} scroll={false} aria-current={c === code ? 'true' : undefined} className={css.course}>
              {label}<span><strong>{p}%</strong><span aria-hidden="true" className={css.bar}><i style={{ width: `${p}%` }} /></span></span>
            </Link>
          );
        })}
      </nav>
      <section>
        <div className={css.sum}><h2>{name}</h2><p>{items.filter((r) => !left(r)).length} of {items.length} done</p></div>
        <ul className={css.rows}>
          {items.map((r) => (
            <li key={r.id}>
              <Link href={`/cases/${r.id}`} className={css.row}>
                <b>{r.name}{due[r.id] && left(r) > 0 && <small>{dueShort(due[r.id], today)}</small>}</b>
                <span aria-hidden="true" className={css.dots}>{Array.from({ length: r.required }, (_, i) => <i key={i} className={i < r.done ? css.on : undefined} />)}</span>
                <span>{r.done} of {r.required}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
