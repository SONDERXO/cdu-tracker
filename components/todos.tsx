'use client';

import { useOptimistic, useRef } from 'react';
import { addTodo, deleteTodo, tickTodo } from '@/app/actions';
import type { Todo } from '@/lib/cases';
import { dueShort } from '@/lib/due';
import { confetti } from './confetti';
import { useSave } from './hooks';
import { Icon } from './icon';
import { Problem } from './tasks';
import cases from './cases.module.css';
import css from './todos.module.css';

/** The student's own to-dos, and a line to add one. A ticked one stays until midnight, so it can be undone. */
export function Todos({ todos, today }: { todos: Todo[]; today: string }) {
  const { saving, error, save } = useSave();
  const text = useRef<HTMLInputElement>(null);
  return (
    <section className={`tile ${css.todos}`}>
      <h2 className="hidden">Your own to-dos</h2>
      {todos.length > 0 && <ul>{todos.map((t) => <Row key={t.id} todo={t} today={today} />)}</ul>}
      <form className={`${cases.due} ${css.add}`} onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget, data = new FormData(form);
        save(() => addTodo(String(data.get('text')), String(data.get('day'))), () => { form.reset(); text.current?.focus(); });
      }}>
        <input ref={text} name="text" required maxLength={200} autoComplete="off" aria-label="Your own to-do. No patient names." placeholder="Add your own. No patient names." />
        <label>Due <input type="date" name="day" min="2000-01-01" /></label>
        <button className="btn outline" disabled={saving}>{saving ? 'Saving…' : 'Add'}</button>
        <Problem text={error} />
      </form>
    </section>
  );
}

function Row({ todo: { id, text, day, done }, today }: { todo: Todo; today: string }) {
  const { saving, error, save } = useSave();
  const [on, show] = useOptimistic(done);
  const tick = (value: boolean) => save(async () => {
    show(value);
    const problem = await tickTodo(id, value);
    if (value && !problem) confetti();
    return problem;
  });
  return (
    <li>
      <label>
        <input type="checkbox" checked={on} onChange={(e) => tick(e.target.checked)} />
        <span className={css.box}><Icon name="check" size={20} weight={3.2} /></span>
        <span className={css.text}><b>{text}</b>{day && !on && <small>{dueShort(day, today)}</small>}</span>
      </label>
      <button type="button" aria-label={`Remove: ${text}`} disabled={saving} onClick={() => save(() => deleteTodo(id))}><Icon name="close" size={20} weight={2.4} /></button>
      <Problem text={error} />
    </li>
  );
}
