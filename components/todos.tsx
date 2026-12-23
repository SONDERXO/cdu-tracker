'use client';

import { useOptimistic, useRef } from 'react';
import { addTodo, deleteTodo, tickTodo } from '@/app/actions';
import type { Todo } from '@/lib/cases';
import { dueLine, dueShort } from '@/lib/due';
import { confetti } from './confetti';
import { useSave } from './hooks';
import { Icon } from './icon';
import { Problem } from './tasks';
import css from './todos.module.css';
import tasks from './tasks.module.css';

/** When a to-do leaves the screen, the keyboard goes back to the page instead of getting lost. */
const toPage = () => document.getElementById('main')?.focus();

export function AddTodo() {
  const { saving, error, save } = useSave();
  const text = useRef<HTMLInputElement>(null);
  return (
    <form className={`tile ${css.add}`} onSubmit={(e) => {
      e.preventDefault();
      const form = e.currentTarget, data = new FormData(form);
      save(() => addTodo(String(data.get('text')), String(data.get('day'))), () => { form.reset(); text.current?.focus(); });
    }}>
      <label className={css.what}>What do you need to do?<input ref={text} name="text" required maxLength={200} autoComplete="off" placeholder="No patient names" /></label>
      <label>Due date, if any<input type="date" name="day" min="2000-01-01" /></label>
      <button className="btn solid" disabled={saving}>{saving ? 'Saving…' : 'Add'}</button>
      <Problem text={error} />
    </form>
  );
}

/** One line of the list. A ticked one stays until midnight, so it can be undone. */
export function TodoRow({ todo: { id, text, day, done }, today }: { todo: Todo; today: string }) {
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
        <b>{text}</b>
        {day && !on && <span className={css.day}>{dueShort(day, today)}</span>}
      </label>
      <button type="button" aria-label={`Remove: ${text}`} disabled={saving} onClick={() => save(() => deleteTodo(id), toPage)}><Icon name="close" size={20} weight={2.4} /></button>
      <Problem text={error} />
    </li>
  );
}

/** A to-do that is due soon, on Today. */
export function TodoTile({ todo: { id, text, day }, today }: { todo: Todo; today: string }) {
  const { saving, error, save } = useSave();
  return (
    <section className={`tile ${tasks.small}`}>
      <div><h2>{text}</h2><p>{dueLine(day!, today)}</p></div>
      <button type="button" className="btn outline" disabled={saving} onClick={() => save(() => tickTodo(id, true), () => { confetti(); toPage(); })}>{saving ? 'Saving…' : <><Icon name="check" size={20} weight={2.8} />Done<span className="hidden">: {text}</span></>}</button>
      <Problem text={error} />
    </section>
  );
}
