import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { CaseForm } from '@/components/log';
import { getBoard, getFields, getStudent } from '@/lib/cases';
import { lastUsed } from '@/lib/progress';
import { logLine } from '@/lib/voice';

export const metadata: Metadata = { title: 'Log a case' };

export default async function Log({ searchParams }: { searchParams: Promise<{ for?: string }> }) {
  const [board, fields, student, { for: wanted }] = await Promise.all([getBoard(), getFields(), getStudent(), searchParams]);
  const items = board.filter((r) => r.date_field || r.guidebook_fields.length);
  const start = board.find((r) => r.id === wanted);
  if (start && !items.includes(start)) redirect(`/cases/${start.id}`); // a reading or a document has nothing to fill in
  return (
    <>
      <h1>What did you&nbsp;do?</h1>
      <p className="lead">{logLine(Date.now())}</p>
      <CaseForm items={items} fields={fields} start={start?.id} now={Date.now()} last={lastUsed(board.flatMap((r) => r.entries).filter((e) => e.student_id === student.id))} />
    </>
  );
}
