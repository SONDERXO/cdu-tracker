import type { Metadata } from 'next';
import { AddTodo, TodoRow } from '@/components/todos';
import css from '@/components/todos.module.css';
import { getTodos } from '@/lib/cases';
import { dayOf } from '@/lib/time';

export const metadata: Metadata = { title: 'To-do' };

export default async function Todo() {
  const todos = await getTodos(), today = dayOf(Date.now());
  const n = todos.filter((t) => !t.done).length;
  return (
    <>
      <h1 aria-live="polite">{n || 'No'}&nbsp;to-do{n !== 1 && 's'}{!n && '\u00a0left'}.</h1>
      <p className="lead">Your own list. A task with a date also shows on Today when it is due&nbsp;soon.</p>
      <AddTodo />
      {todos.length > 0 && <ul aria-label="Your to-dos" className={css.list}>{todos.map((t) => <TodoRow key={t.id} todo={t} today={today} />)}</ul>}
    </>
  );
}
