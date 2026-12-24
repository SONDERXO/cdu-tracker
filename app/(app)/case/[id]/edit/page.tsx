import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Back } from '@/components/cases/cases';
import { CaseForm } from '@/components/log/log';
import css from '@/components/log/log.module.css';
import { getBoard, getFields, getStudent } from '@/lib/cases';

export const metadata: Metadata = { title: 'Edit a case' };

export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, board, fields, student] = await Promise.all([params, getBoard(), getFields(), getStudent()]);
  const item = board.find((r) => r.entries.some((e) => e.id === id)), entry = item?.entries.find((e) => e.id === id);
  if (!item || entry?.student_id !== student.id) notFound();
  return (
    <div className={css.narrow}>
      <Back href={`/case/${id}`}>Back to the case</Back>
      <h1>Edit your {item.name.toLowerCase().replace(/s$/, '')}.</h1>
      <CaseForm items={[item]} fields={fields} entry={entry} now={Date.now()} last={{}} />
    </div>
  );
}
