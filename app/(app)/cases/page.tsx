import type { Metadata } from 'next';
import { Switch } from '@/components/cases/cases';
import css from '@/components/cases/cases.module.css';
import { Courses } from '@/components/cases/courses';
import { getBoard, getDue } from '@/lib/cases';
import { dueShort } from '@/lib/due';
import { left, percent } from '@/lib/progress';
import { dayOf } from '@/lib/time';

export const metadata: Metadata = { title: 'College requirements' };

export default async function College() {
  const [board, due] = await Promise.all([getBoard(), getDue()]);
  const today = dayOf(Date.now());
  const all = board.filter((r) => r.track === 'COLLEGE');
  const n = all.filter(left).length;
  return (
    <>
      <div className={css.head}>
        <h1>{n ? <>{n}&nbsp;requirement{n > 1 && 's'} to&nbsp;go.</> : <>College is&nbsp;done.</>}</h1>
        <Switch on="College" prc={percent(board.filter((r) => r.track === 'PRC'))} college={percent(all)} />
      </div>
      <p className="lead">{n ? <>Pick a course to see what is&nbsp;left.</> : <>Every requirement is done. Go&nbsp;celebrate.</>}</p>
      <Courses rows={all.map((r) => ({ id: r.id, name: r.name, course: r.course_code, required: r.required, done: r.done, due: !!due[r.id] && left(r) > 0 && dueShort(due[r.id], today) }))} />
    </>
  );
}
