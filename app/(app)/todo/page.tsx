import type { Metadata } from 'next';
import { Todos, type Line } from '@/components/todos/todos';
import { getBoard, getDue, getTodos } from '@/lib/cases';
import { dated } from '@/lib/due';
import { dayOf } from '@/lib/time';
import { todoLine } from '@/lib/voice';

export const metadata: Metadata = { title: 'To-do' };

export default async function Todo() {
  const [todos, board, due] = await Promise.all([getTodos(), getBoard(), getDue()]);
  const now = Date.now();
  const lines: Line[] = [...todos, ...dated(board, due).map(({ item, day }) => ({ id: item.id, text: `Hand in your ${item.name}`, day, done: false, href: `/cases/${item.id}` }))];
  const n = lines.filter((t) => !t.done).length;
  return (
    <>
      <h1 aria-live="polite">{n || 'No'}&nbsp;to-do{n !== 1 && 's'}{!n && (lines.length ? '\u00a0left' : '\u00a0yet')}.</h1>
      <p className="lead">{todoLine(lines, dayOf(now))}</p>
      <Todos lines={lines} now={now} />
    </>
  );
}
