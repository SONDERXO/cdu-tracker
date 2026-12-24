import type { Metadata } from 'next';
import { DutyPlan } from '@/components/duty/duty';
import { getBoard, getDuties, getFields } from '@/lib/cases';
import { AREAS, needs, type Area, type Need } from '@/lib/duty';
import { dayOf } from '@/lib/time';

export const metadata: Metadata = { title: 'Duty' };

export default async function Duty() {
  const [plan, board, fields] = await Promise.all([getDuties(), getBoard(), getFields()]);
  const need = Object.fromEntries((Object.keys(AREAS) as Area[]).map((a) => [a, needs(a, board)])) as Record<Area, Need[]>;
  return <DutyPlan plan={plan} need={need} hospitals={fields.find((f) => f.key === 'agency')?.options ?? []} today={dayOf(Date.now())} />;
}
