'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import type { MouseEvent } from 'react';
import { left, percent } from '@/lib/progress';
import css from './cases.module.css';

const COURSES = [['MCN', 'Maternal and Child'], ['CHN', 'Community Health'], ['MS', 'Medical-Surgical'], ['PSYCH', 'Psychiatric'], ['GER', 'Gerontology'], ['RESEARCH', 'Research']];

type Row = { id: string; name: string; course: string | null; required: number; done: number; due: string | false };

/** The courses of the College and what is in the chosen one. All of them are on the page already, so a tap switches at once. */
export function Courses({ rows }: { rows: Row[] }) {
  const course = useSearchParams().get('course');
  const [code, name] = COURSES.find(([c]) => c === course) ?? COURSES[0];
  const items = rows.filter((r) => r.course === code);
  /** Only the address changes, without a visit to the server. A click that opens a new tab stays a link. */
  const pick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (e.currentTarget.href !== location.href) history.pushState(null, '', e.currentTarget.href);
  };
  return (
    <>
      <nav aria-label="Course" className={css.courses}>
        {COURSES.map(([c, label]) => {
          const p = percent(rows.filter((r) => r.course === c));
          return (
            <Link key={c} href={`/cases?course=${c}`} prefetch={false} scroll={false} onClick={pick} aria-current={c === code ? 'true' : undefined} className={css.course}>
              {label}<span><strong>{p}%</strong><span aria-hidden="true" className={css.bar}><i style={{ width: `${p}%` }} /></span></span>
            </Link>
          );
        })}
      </nav>
      <section>
        <div className={css.sum}><h2>{name}</h2><p>{items.length ? `${items.filter((r) => !left(r)).length} of ${items.length} done` : 'The requirements of this course are not on the site\u00a0yet.'}</p></div>
        <ul className={css.rows}>
          {items.map((r) => (
            <li key={r.id}>
              <Link href={`/cases/${r.id}`} className={css.row}>
                <b>{r.name}{r.due && <small>{r.due}</small>}</b>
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
