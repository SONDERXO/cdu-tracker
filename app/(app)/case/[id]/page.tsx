import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Back } from '@/components/cases/cases';
import css from '@/components/cases/cases.module.css';
import { DeleteCase } from '@/components/cases/finish';
import { Icon } from '@/components/shared/icon';
import { SignTask } from '@/components/shared/tasks';
import { getBoard, getFields, getStudent } from '@/lib/cases';
import { needsDetails, stateOf } from '@/lib/progress';
import { moment, shortDate } from '@/lib/time';

export const metadata: Metadata = { title: 'One case' };

const TILE = {
  logged: ['Logged', 'It counts toward your\u00a0total.'],
  verified: ['Verified', 'Your teacher checked it. If you edit it, it needs checking\u00a0again.'],
  draft: ['Not finished', 'It counts once every date is\u00a0in.'],
  returned: ['Sent back', ''],
};

export default async function Case({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, board, fields, student] = await Promise.all([params, getBoard(), getFields(), getStudent()]);
  const item = board.find((r) => r.entries.some((e) => e.id === id)), entry = item?.entries.find((e) => e.id === id);
  if (!item || !entry) notFound();
  const mine = entry.student_id === student.id, state = stateOf(entry, item);
  const at = entry.occurred_at && Date.parse(entry.occurred_at), timed = fields.find((f) => f.key === item.date_field)?.type === 'datetime';
  const facts: [string, string][] = [
    ...(at ? [['When', timed ? moment(at) : shortDate(at)] as [string, string]] : []),
    ...(entry.signed_at ? [['Signed', moment(Date.parse(entry.signed_at))] as [string, string]] : []),
    ...fields.filter((f) => item.guidebook_fields.includes(f.key)).map((f): [string, string] => [f.label, show(entry.fields[f.key], f.type)]),
  ];
  return (
    <>
      <Back href={`/cases/${item.id}`}>{item.name}</Back>
      <div className={css.head}>
        <h1>{item.name}, {at ? `${shortDate(at).replace(' ', '\u00a0')}.` : (entry.fields.caseLoadType?.toLowerCase() ?? 'done') + '.'}</h1>
        {mine && facts.length > 0 && <Link href={`/case/${id}/edit`} className="btn outline">Edit</Link>}
      </div>
      {state === 'unsigned' && mine && at && <div style={{ marginTop: 'var(--space-7)' }}><SignTask task={{ id, name: item.name.toLowerCase(), due: at + 86_400_000, done: false }} now={Date.now()} /></div>}
      <div className={css.one} style={state === 'unsigned' ? { marginTop: 'var(--space-4)' } : undefined}>
        {state !== 'unsigned' && (
          <section className={css.ok}>
            <Icon name={state === 'logged' || state === 'verified' ? 'check' : 'pen'} size={64} weight={2.4} />
            <div><h2>{TILE[state][0]}</h2><p>{entry.review_comment ?? (needsDetails(entry, item) ? 'It came from your Excel tracker and counts already. Add the details when you have\u00a0time.' : TILE[state][1])}</p></div>
          </section>
        )}
        {facts.length > 0 && <dl className={`tile ${css.facts}`}>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      </div>
      {mine && ['draft', 'submitted'].includes(entry.status) && <DeleteCase id={id} to={`/cases/${item.id}`} />}
    </>
  );
}

function show(value: string | undefined, type: string) {
  if (!value) return 'Not\u00a0added';
  if (type === 'date') return shortDate(Date.parse(`${value}T00:00+08:00`));
  return type === 'datetime' ? moment(Date.parse(`${value}+08:00`)) : value;
}
