'use client';

import Link from 'next/link';
import { useEffect, useOptimistic, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { Todo } from '@/lib/cases';
import { dueLine } from '@/lib/due';
import { dayOf } from '@/lib/time';
import { quickDays, sections, shortDay } from '@/lib/todo';
import { useActions } from '@/components/shared/actions';
import { confetti } from '@/components/shared/confetti';
import { useGlide, useNow, useSave } from '@/components/shared/hooks';
import { Icon } from '@/components/shared/icon';
import { Problem } from '@/components/shared/tasks';
import css from './todos.module.css';
import tasks from '@/components/shared/tasks.module.css';

/** With `href` it is work for the College, which is finished on its own page. */
export type Line = Todo & { href?: string };

// A line can move to another section, where it is a new element. This is what gets the keyboard once it is there.
let keyboard = '';
/** The line `id` closes, moves or goes away. Its keyboard goes to `to`, unless the student is already busy elsewhere. */
function handOver(id: string, to: string) {
  const at = document.activeElement;
  if (at === document.body || at?.closest(`[data-line="${id}"]`)) keyboard = to;
}
function handToNext(id: string) {
  const all = [...document.querySelectorAll<HTMLElement>('li[data-line]')].map((e) => e.dataset.line), at = all.indexOf(id), next = all[at + 1] ?? all[at - 1];
  handOver(id, next ? `[data-line="${next}"] :is(input, a)` : '#main');
}

export function Todos({ lines, now }: { lines: Line[]; now: number }) {
  const today = dayOf(useNow(now));
  const list = useGlide<HTMLDivElement>();
  const [open, setOpen] = useState<string[]>([]); // the lines being changed
  useEffect(() => {
    const control = keyboard && document.querySelector<HTMLElement>(keyboard);
    if (!control) return;
    keyboard = '';
    control.focus({ preventScroll: true });
  });

  return (
    <div className={css.split}>
      <TodoForm today={today} />
      <div ref={list} className={`tile ${css.list}`}>
        {sections(lines, today).map(({ name, todos }) => {
          // Under "Today" and "Tomorrow" every line has the same date, so the heading says it once.
          const date = (name === 'Today' || name === 'Tomorrow') && todos[0].day;
          return (
            <section key={name} className={name === 'Late' ? css.late : undefined}>
              <h2 data-line={name}>{name === 'Late' && <Icon name="clock" size={20} weight={2.6} />}{name}{date && <span>{shortDay(date)}</span>}</h2>
              <ul>
                {todos.map((t) => {
                  const words = <span className={css.words}><b>{t.text}</b>{t.day && !date && !t.done && <span>{shortDay(t.day)}</span>}</span>;
                  return (
                    <li key={t.id} data-line={t.id}>
                      {t.href ? <Link href={t.href} className={css.open}><span className={css.school}><Icon name="cases" size={20} /></span>{words}<Icon name="next" size={20} /></Link>
                        : open.includes(t.id) ? <TodoForm todo={t} today={today} onClose={() => { handOver(t.id, `[data-line="${t.id}"] > button`); setOpen((all) => all.filter((id) => id !== t.id)); }} />
                        : <Row todo={t} onOpen={() => setOpen((all) => [...all, t.id])}>{words}</Row>}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {!lines.length && <Ideas />}
      </div>
    </div>
  );
}

/** Adds a to-do, or changes `todo` in its place in the list. */
function TodoForm({ todo, today, onClose }: { todo?: Todo; today: string; onClose?: () => void }) {
  const { saving, error, save } = useSave();
  const { deleteTodo, saveTodo } = useActions();
  const form = useRef<HTMLFormElement>(null), date = useRef<HTMLInputElement>(null), other = useRef<HTMLInputElement>(null);
  const quick = quickDays(today), chosen = quick.find(([, day]) => day === (todo?.day ?? ''))?.[0];
  const [pick, setPick] = useState(!chosen), [day, setDay] = useState(chosen ? '' : todo?.day ?? '');
  const pickDate = () => { other.current!.checked = true; setPick(true); };
  const [open, setOpen] = useState(false); // on a phone, the dates show once the student starts typing

  // On a phone the words would open the keyboard on top of the dates.
  useEffect(() => { if (todo) form.current?.querySelector<HTMLElement>(matchMedia('(pointer: coarse)').matches ? ':checked' : '[name=text]')?.focus({ preventScroll: true }); }, []);

  return (
    <form ref={form} className={todo ? css.edit : css.panel} noValidate data-open={open || undefined} onFocus={() => setOpen(true)}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose?.(); }}
      onSubmit={(e) => {
        e.preventDefault();
        // Past dates are blocked, but a late to-do may keep the date it has.
        const { text, day } = e.currentTarget;
        if (!text.reportValidity() || (pick && day.value !== todo?.day && !day.reportValidity())) return;
        const data = new FormData(e.currentTarget);
        save(() => saveTodo(todo?.id ?? null, String(data.get('text')), String(data.get(pick ? 'day' : 'when'))), () => {
          if (onClose) return onClose();
          form.current?.reset();
          setPick(false);
          setDay('');
          form.current?.querySelector('input')?.focus();
        });
      }}>
      <label className={css.what}><span className={todo && 'hidden'}>What do you need to do?</span>
        <input name="text" required maxLength={200} autoComplete="off" defaultValue={todo?.text} placeholder="Buy a new notebook" />
      </label>
      <fieldset className={css.when}>
        <legend className={todo && 'hidden'}>When</legend>
        {quick.map(([label, day]) => (
          <label key={label}><input type="radio" name="when" value={day} defaultChecked={label === chosen} onChange={() => setPick(false)} />{label}{day && <span><i>{shortDay(day).slice(0, 5)}</i>{shortDay(day).slice(5)}</span>}</label>
        ))}
        <div className={css.pick} data-on={pick || undefined}>
          {/* A click opens the calendar at once. Arrow keys only choose, so they never open it by surprise.
              On a touch screen the date field lies on top, unseen, and the words show the date: an iPhone draws an empty field as a blank box. */}
          <label onClick={(e) => { if (!e.detail || pick) return; flushSync(() => setPick(true)); try { date.current!.showPicker(); } catch { /* an older browser: the field is there to tap */ } }}>
            <input ref={other} type="radio" name="when" value="" defaultChecked={!chosen} onChange={() => setPick(true)} />{pick && day ? shortDay(day) : 'Pick a date'}<Icon name="duty" size={20} />
          </label>
          <input ref={date} type="date" name="day" aria-label="Date" min={today} required defaultValue={chosen ? '' : todo?.day ?? ''} onFocus={pickDate} onClick={pickDate} onChange={(e) => setDay(e.target.value)} />
        </div>
      </fieldset>
      <div className={css.act}>
        {todo ? (
          <>
            <button className="btn solid" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
            <button type="button" className="btn outline" disabled={saving} onClick={onClose}>Cancel</button>
            <button type="button" className="btn outline" disabled={saving} onClick={() => save(() => deleteTodo(todo.id), () => handToNext(todo.id))}>Remove</button>
          </>
        ) : <button className="btn white" disabled={saving}>{saving ? 'Saving…' : <><Icon name="plus" size={20} weight={2.8} />Add to my list</>}</button>}
        <Problem text={error} />
      </div>
    </form>
  );
}

/** One to-do. A ticked one stays until midnight, so it can be undone. */
function Row({ todo: { id, text, done }, onOpen, children }: { todo: Todo; onOpen: () => void; children: ReactNode }) {
  const { error, save } = useSave();
  const { tickTodo } = useActions();
  const [on, show] = useOptimistic(done);
  const tick = (value: boolean) => save(async () => {
    show(value);
    const rest = new Promise((over) => setTimeout(over, 700));
    const problem = await tickTodo(id, value);
    if (problem) return problem;
    if (value) confetti(text);
    await rest; // the line moves a moment later, so the next one does not jump away from under a quick finger
    return null;
  }, () => handToNext(id));

  return (
    <>
      <label className={css.tick}>
        <input type="checkbox" aria-label={`Done: ${text}`} checked={on} onChange={(e) => tick(e.target.checked)} />
        <span className={css.box}><Icon name="check" size={20} weight={3.2} /></span>
      </label>
      <button type="button" className={css.open} onClick={onOpen}><span className="hidden">Change: </span>{children}<Icon name="pen" size={20} /></button>
      <Problem text={error} />
    </>
  );
}

const IDEAS = ['Buy a new notebook', 'Iron my uniform', 'Print my case forms'];
function Ideas() {
  const { saving, error, save } = useSave();
  const { saveTodo } = useActions();
  return (
    <section>
      <h2>Not sure where to&nbsp;start?</h2>
      <ul>
        {IDEAS.map((text) => (
          <li key={text}><button type="button" className={css.open} disabled={saving} onClick={() => save(() => saveTodo(null, text, ''), () => { keyboard = 'li[data-line] input'; })}><span className={css.school}><Icon name="plus" size={20} weight={2.8} /></span><span className={css.words}><b>{text}</b><span>Tap to add</span></span></button></li>
        ))}
      </ul>
      <Problem text={error} />
    </section>
  );
}

/** A to-do that is due soon, on Today. */
export function TodoTile({ todo: { id, text, day }, today }: { todo: Todo; today: string }) {
  const { saving, error, save } = useSave();
  const { tickTodo } = useActions();
  return (
    <section className={`tile ${tasks.small}`}>
      <div><h2>{text}</h2><p>{dueLine(day!, today)}</p></div>
      <button type="button" className="btn outline" disabled={saving} onClick={() => save(() => tickTodo(id, true), () => { confetti(text); document.getElementById('main')?.focus(); })}>{saving ? 'Saving…' : <><Icon name="check" size={20} weight={2.8} />Done<span className="hidden">: {text}</span></>}</button>
      <Problem text={error} />
    </section>
  );
}
