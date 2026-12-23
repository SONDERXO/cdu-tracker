import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Back, Blocks } from '@/components/cases';
import css from '@/components/cases.module.css';
import { DueDate } from '@/components/due';
import { Reading, SaveDone } from '@/components/finish';
import { getBoard, getDue, getTicks } from '@/lib/cases';
import { left } from '@/lib/progress';
import { dayOf } from '@/lib/time';

type Props = { params: Promise<{ requirement: string }> };
const find = async (params: Props['params']) => {
  const { requirement } = await params;
  return (await getBoard()).find((r) => r.id === requirement);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await find(params))?.name };
}

export default async function Requirement({ params }: Props) {
  const item = await find(params);
  if (!item) notFound();
  const n = left(item);
  const back = item.track === 'PRC' ? <Back href="/cases/prc">All cases</Back> : <Back href={`/cases?course=${item.course_code}`}>All requirements</Back>;

  const plain = !item.date_field && !item.guidebook_fields.length; // nothing to fill in, so it is only done or not
  const due = plain && n > 0 && <DueDate id={item.id} day={(await getDue())[item.id]} today={dayOf(Date.now())} />;
  if (item.unit === 'checklist') return <>{back}<Reading item={item} ticks={await getTicks(item.id)}>{due}</Reading></>;
  return (
    <>
      {back}
      <h1>{item.name}, {plain ? (n ? 'to\u00a0do.' : 'done.') : n ? `${n}\u00a0to\u00a0go.` : 'done.'}</h1>
      <p className="lead">{item.description}</p>
      {due}
      {plain && n ? <SaveDone id={item.id} group={item.scope === 'group'} /> : <Blocks item={item} className={css.three} words />}
      {item.rules.length + item.suggested_examples.length + item.document_contents.length > 0 && (
        <div className={css.pair}>
          {item.rules.length > 0 && (
            <section className={`tile ${css.pad}`}><h2>To count, it needs</h2><ul className={css.lines}>{item.rules.map((r) => <li key={r}>{r}</li>)}</ul></section>
          )}
          {item.suggested_examples.length > 0 && (
            <section className={`tile ${css.pad}`}>
              <h2>For example</h2>
              {item.suggested_examples.map((x) => <p key={x} className={css.example}>{x}</p>)}
              <p className={css.soft}>Only examples. Your teacher decides what&nbsp;counts.</p>
            </section>
          )}
          {item.document_contents.length > 0 && (
            <section className={`tile ${css.pad}`} style={{ gridColumn: '1 / -1' }}><h2>What goes in it</h2><ul className={css.lines}>{item.document_contents.map((r) => <li key={r}>{r}</li>)}</ul></section>
          )}
        </div>
      )}
    </>
  );
}
