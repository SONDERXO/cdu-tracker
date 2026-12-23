import type { Metadata } from 'next';
import Link from 'next/link';
import { Blocks, Switch } from '@/components/cases';
import css from '@/components/cases.module.css';
import { getBoard } from '@/lib/cases';
import { left, percent } from '@/lib/progress';

export const metadata: Metadata = { title: 'PRC cases' };

export default async function Prc() {
  const board = await getBoard();
  const items = board.filter((r) => r.track === 'PRC');
  const n = items.reduce((sum, r) => sum + left(r), 0);
  return (
    <>
      <div className={css.head}>
        <h1>{n ? <>{n}&nbsp;case{n > 1 && 's'} to&nbsp;go.</> : <>All cases&nbsp;done.</>}</h1>
        <Switch on="PRC" prc={percent(items)} college={percent(board.filter((r) => r.track === 'COLLEGE'))} />
      </div>
      <p className="lead">{n ? <>Finished one? Pick an empty block to log&nbsp;it.</> : <>Every PRC case is&nbsp;logged.</>}</p>
      <div className={css.board}>
        {items.map((r) => (
          <section key={r.id}>
            <Link href={`/cases/${r.id}`} className={css.type}><h2>{r.name}</h2><p>{left(r) ? `${r.done} of ${r.required}` : 'Complete'}</p></Link>
            <Blocks item={r} className={css.slots} />
          </section>
        ))}
      </div>
    </>
  );
}
