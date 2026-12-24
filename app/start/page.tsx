import type { Metadata } from 'next';
import { Tour } from '@/components/tour/tour';
import css from '@/components/tour/tour.module.css';
import { getBoard, getFields, getStudent } from '@/lib/cases';
import { needsSignature } from '@/lib/progress';

export const metadata: Metadata = { title: 'How it works' };

export default async function Start() {
  const [{ first, color, dark, toured }, board, fields] = await Promise.all([getStudent(), getBoard(), getFields()]);
  // Everyone practices on an empty tracker, also a student who comes back for another look.
  const empty = board.map((r) => ({ ...r, entries: [], done: 0 }));
  const items = empty.filter((r) => r.track === 'PRC' && needsSignature(r));
  const others = empty.filter((r) => !items.includes(r)).map(({ id, name, required, done }) => ({ id, name, required, done }));
  return (
    <div className={css.page} data-color={color} data-dark={dark}>
      <Tour first={first} again={toured} fresh={board.every((r) => !r.entries.length)} color={color} dark={dark} items={items} others={others} fields={fields} now={Date.now()} />
    </div>
  );
}
