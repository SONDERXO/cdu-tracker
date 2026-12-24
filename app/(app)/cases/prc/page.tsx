import type { Metadata } from 'next';
import { Switch } from '@/components/cases/cases';
import css from '@/components/cases/cases.module.css';
import { PrcBoard } from '@/components/cases/prc';
import { getBoard } from '@/lib/cases';
import { left, percent } from '@/lib/progress';
import { casesLine } from '@/lib/voice';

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
      <p className="lead">{casesLine(items)}</p>
      <PrcBoard items={items} />
    </>
  );
}
