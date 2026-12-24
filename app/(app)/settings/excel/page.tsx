import type { Metadata } from 'next';
import { Back } from '@/components/cases/cases';
import { ExcelImport } from '@/components/settings/excel';
import { getBoard, getStudent } from '@/lib/cases';

export const metadata: Metadata = { title: 'Bring in your Excel file' };

export default async function Excel() {
  const [{ name }, board] = await Promise.all([getStudent(), getBoard()]);
  return (
    <>
      <Back href="/settings">Settings</Back>
      <ExcelImport me={name} items={board.map((r) => ({ id: r.id, name: r.name, track: r.track, required: r.required, entries: r.entries.map((e) => e.id) }))} />
    </>
  );
}
