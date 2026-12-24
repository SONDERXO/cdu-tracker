import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { CaseForm } from '@/components/log/log';
import { getBoard, getDuties, getFields, getStudent } from '@/lib/cases';
import { AREAS, quick } from '@/lib/duty';
import { lastUsed } from '@/lib/progress';
import { dayOf } from '@/lib/time';
import { logLine } from '@/lib/voice';

export const metadata: Metadata = { title: 'Log a case' };

export default async function Log({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const [board, fields, student, plan, { for: wanted }] = await Promise.all([getBoard(), getFields(), getStudent(), getDuties(), searchParams]);
  const items = board.filter((r) => r.date_field || r.guidebook_fields.length);
  const start = board.find((r) => r.id === wanted);
  if (start && !items.includes(start)) redirect(`/cases/${start.id}`); // a reading or a document has nothing to fill in
  const now = Date.now(), { ids, area } = quick(items, plan, dayOf(now));
  return (
    <>
      <h1>What did you&nbsp;do?</h1>
      <p className="lead">{area ? <>The {AREAS[area].name} cases you still need are on&nbsp;top.</> : logLine(now)}</p>
      <CaseForm items={items} fields={fields} top={ids} start={start?.id} now={now} last={lastUsed(board.flatMap((r) => r.entries).filter((e) => e.student_id === student.id))} />
    </>
  );
}
