'use client';

import { useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { endTour } from '@/app/actions';
import list from '@/app/(app)/today.module.css';
import type { Color, Field, Item, Todo } from '@/lib/cases';
import { closeBy } from '@/lib/due';
import { AREAS, needs, quick, type Area, type Need, type Plan } from '@/lib/duty';
import { countDone, type Entry } from '@/lib/progress';
import { dayOf, instant } from '@/lib/time';
import { guide, TASKS, type Press } from '@/lib/tour';
import { Actions, type Saves } from '@/components/shared/actions';
import { DutyPlan } from '@/components/duty/duty';
import { Front } from '@/components/login/front';
import { scale, useNow, useSave } from '@/components/shared/hooks';
import { Stallion } from '@/components/shared/icon';
import { CaseForm } from '@/components/log/log';
import { LookPicker } from '@/components/settings/look';
import { Nav } from '@/components/shared/nav';
import { PrcBoard } from '@/components/cases/prc';
import { Problem, SignTask } from '@/components/shared/tasks';
import { Todos, TodoTile } from '@/components/todos/todos';
import front from '@/components/login/front.module.css';
import nav from '@/components/shared/nav.module.css';
import css from './tour.module.css';

const HOUR = 3_600_000;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The blue page: in the menu, on half of the screen, or on all of it. */
const blue = () => document.querySelector<HTMLElement>(`.${css.page} > :not(.${css.tour}, .${css.look}), .${css.tour} > header, .${css.look} > :first-child`)!;

/** The view transition of tour.module.css for phones, with the page itself instead of pictures of it. The larger blue page is cut to the size of the smaller one. Places are parts of its size, so the zoom does not matter. */
function glide(change: () => void, closing: boolean) {
  const old = blue(), places = (e: HTMLElement) => [e, e.querySelector('svg')!].map((x) => x.getBoundingClientRect());
  let page = old, small = places(old);
  if (closing) {
    // React takes the old page away, so a copy closes over the menu.
    page = old.cloneNode(true) as HTMLElement;
    page.inert = true;
    page.querySelector('#main')!.removeAttribute('id');
    page.style.cssText = `position: fixed; inset: calc(${-scrollY}px / var(--zoom)) 0 auto; z-index: 2; pointer-events: none`;
  }
  change();
  if (closing) { small = places(blue()); document.body.append(page); } else page = blue();

  const horse = page.querySelector('svg')!, [[to, head], [from, mark]] = [places(page), small];
  const part = (length: number, whole: number) => `${(length / whole) * 100}%`;
  const how = { duration: 550, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' }, way = (cut: string, full: string) => (closing ? [full, cut] : [cut, full]);
  page.animate({ clipPath: way(`inset(${part(from.top - to.top, to.height)} ${part(to.right - from.right, to.width)} ${part(to.bottom - from.bottom, to.height)} ${part(from.left - to.left, to.width)} round var(--round-xl))`, 'inset(0% 0% 0% 0% round var(--round-xl))') }, how);
  // The stallion stands in the lower left of its box, which is not always square. A very low screen has none.
  if (head.width && mark.width) horse.animate({ transformOrigin: ['0 100%', '0 100%'], transform: way(`translate(${part(mark.left - head.left, head.width)}, ${part(mark.bottom - head.bottom, head.height)}) scale(${Math.min(mark.width, mark.height) / Math.min(head.width, head.height)})`, 'translate(0%, 0%) scale(1)') }, how);
  const words = [...page.children, ...(closing ? [] : page.parentElement!.children)].filter((e) => e !== page && e !== horse);
  for (const e of words) e.animate({ opacity: closing ? [1, 0] : [0, 1] }, closing ? { duration: 150, fill: 'forwards' } : { delay: 150, duration: 300, fill: 'backwards' });
  if (closing) page.animate({ opacity: [1, 0] }, { delay: 400, duration: 150, fill: 'forwards' }).finished.finally(() => page.remove());
}

/** `again` is true for a student who has seen the tour, `fresh` when their own tracker is still empty. `items` are the cases to practice with, `others` the rest of what is needed, all without progress. */
type Props = { first: string; again: boolean; fresh: boolean; color: Color; dark: boolean; items: Item[]; others: { id: string; name: string; required: number; done: number }[]; fields: Field[]; now: number };

/** The first visit: a welcome, the site itself with practice cases, a color, and a choice of how to start. */
export function Tour({ first, again, fresh, color, dark, ...practice }: Props) {
  const [part, setPart] = useState<'hello' | 'try' | 'look' | 'end'>('hello');
  /** The blue page closes into the menu, and opens again at the end: halfway for the color, then all the way. */
  const show = (next: typeof part) => {
    const change = () => { flushSync(() => setPart(next)); window.scrollTo(0, 0); document.getElementById('main')!.focus({ preventScroll: true }); };
    // Safari 27 crashes on a view transition inside the zoom of the page when the screen is as narrow as a phone.
    if (calm()) change(); else if (matchMedia('(max-width: 760px)').matches) glide(change, next === 'try'); else if (document.startViewTransition) document.startViewTransition(change); else change();
  };

  if (part === 'try') return <Practice {...practice} onEnd={() => show(again ? 'end' : 'look')} />; // who comes back has seen the colors on Settings
  if (part === 'hello') return (
    <Front>
      <h1 className={front.huge}>{again ? 'How it works.' : `You’re in, ${first}.`}</h1>
      <p className="lead">{again ? 'Try the site with practice cases.' : 'See how it works before you start.'} It takes 2&nbsp;minutes, and nothing you do here is&nbsp;saved.</p>
      <div className={front.act}>
        <button type="button" className={`btn white ${front.go}`} onClick={() => show('try')}>Show me how</button>
        <Leave className="btn ghost">Skip</Leave>
      </div>
    </Front>
  );
  // Not practice: this one is saved.
  if (part === 'look') return (
    <div className={css.look}>
      <div className={front.front}><Stallion className={front.giant} /><p className={front.name}>My Case Tracker</p></div>
      <main id="main" tabIndex={-1}>
        <h1>Make it&nbsp;yours.</h1>
        <p className="lead">Pick a color, and light or dark. Your choice is saved, and you can change it later in&nbsp;Settings.</p>
        <LookPicker color={color} dark={dark} />
        <button type="button" className={`btn solid ${front.go}`} onClick={() => show('end')}>Next</button>
      </main>
    </div>
  );
  return (
    <Front>
      <h1 className={front.huge}>You’re ready, {first}.</h1>
      <p className="lead">{fresh ? <>Your own tracker is still empty. Bring in your cases from the Excel tracker, or start&nbsp;fresh.</> : <>Your own cases are just as you left&nbsp;them.</>}</p>
      <div className={front.act}>
        {fresh && <Leave excel className={`btn white ${front.go}`}>Bring in my Excel file</Leave>}
        <Leave className={fresh ? 'btn ghost' : `btn white ${front.go}`}>{fresh ? 'Start fresh' : 'Go to Today'}</Leave>
      </div>
    </Front>
  );
}

/** Leaves the tour for the real site. */
function Leave({ excel = false, className, children }: { excel?: boolean; className: string; children: ReactNode }) {
  const { saving, error, save } = useSave();
  return (
    <>
      <button type="button" className={className} disabled={saving} onClick={() => save(() => endTour(excel))}>{saving ? 'Opening…' : children}</button>
      <Problem text={error} />
    </>
  );
}

const SCREENS = ['/cases', '/log', '/todo', '/duty'];
/** Where the thing to press is. */
const PLACES: Record<Press, string> = {
  log: 'header [href="/log"]', today: 'nav [href="/"]', todo: 'nav [href="/todo"]', duty: 'nav [href="/duty"]',
  save: 'main .solid', finish: 'main .solid', sign: 'main .btn.white', plan: 'main .btn.white', idea: 'main li button', tick: 'main li input + span',
};

/** The real screens. What the student does stays in this component, and is gone when the tour ends. */
function Practice({ items, others, fields, now, onEnd }: Omit<Props, 'first' | 'again' | 'fresh' | 'color' | 'dark'> & { onEnd: () => void }) {
  const time = useNow(now), today = dayOf(time);
  const [at, setAt] = useState('/cases');
  const [kind, setKind] = useState<string>(); // the case that a "Log it" block asked for
  const [cases, setCases] = useState<Entry[]>([]);
  const [todos, setTodos] = useState<Todo[]>([]);
  const [plan, setPlan] = useState<Plan>({});
  const [planning, setPlanning] = useState(false);

  // The same as in app/actions.ts, without the database.
  const saves: Saves = {
    async saveCase(_, requirement_id, form) {
      const occurred_at = instant(form.get('day'), form.get('time')), id = new Date().toISOString();
      if (!occurred_at) return 'Pick the date and the time.';
      setCases((all) => [...all, { id, requirement_id, student_id: '', status: 'submitted', occurred_at, signed_at: instant(form.get('signedDay'), form.get('signedTime')), fields: {}, review_comment: null, created_at: id, carried: false }]);
      return null;
    },
    async markSigned(id, signed) {
      setCases((all) => all.map((e) => (e.id === id ? { ...e, signed_at: signed ? new Date().toISOString() : null } : e)));
      return null;
    },
    async saveTodo(id, words, day) {
      const text = words.trim();
      if (!text) return 'Write what you want to do.';
      setTodos((all) => (id ? all.map((t) => (t.id === id ? { ...t, text, day: day || null } : t)) : [...all, { id: new Date().toISOString(), text, day: day || null, done: false }]));
      return null;
    },
    async tickTodo(id, done) {
      setTodos((all) => all.map((t) => (t.id === id ? { ...t, done } : t)));
      return null;
    },
    async deleteTodo(id) {
      setTodos((all) => all.filter((t) => t.id !== id));
      return null;
    },
    async saveDuties(set, drop) {
      setPlan((old) => Object.fromEntries([...Object.entries(old).filter(([day]) => !drop.includes(day)), ...set.map(({ day, ...duty }) => [day, duty] as const)]));
      return null;
    },
  };

  const board = items.map((r) => { const entries = cases.filter((e) => e.requirement_id === r.id); return { ...r, entries, done: countDone(r, entries) }; });
  const tasks = board.flatMap((r) => r.entries.map((e) => ({ id: e.id, name: r.name.toLowerCase(), due: Date.parse(e.occurred_at!) + 24 * HOUR, done: !!e.signed_at })));
  const open = tasks.filter((t) => !t.done), soon = closeBy(todos, today), count = open.length + soon.length;
  const need = Object.fromEntries((Object.keys(AREAS) as Area[]).map((a) => [a, needs(a, [...board, ...others])])) as Record<Area, Need[]>;
  const done = { log: cases.length > 0, sign: tasks.some((t) => t.done), todo: todos.some((t) => t.done), duty: Object.keys(plan).length > 0 };
  const { line, how, name, press } = guide(done, at, { listed: todos.length > 0, planning }), tried = TASKS.filter((t) => done[t]).length;

  const go = (path: string) => { setAt(SCREENS.find((s) => path.startsWith(s)) ?? '/'); window.scrollTo(0, 0); };
  /** The links of the site open the practice screens instead. */
  const stay = (e: MouseEvent) => {
    const link = (e.target as Element).closest('a');
    if (!link) return;
    e.preventDefault();
    setKind(new URLSearchParams(link.search).get('for') ?? undefined);
    go(link.pathname);
  };

  useEffect(() => {
    const next = document.querySelector<HTMLElement>(PLACES[press]), low = next ? next.getBoundingClientRect().bottom * scale() + 24 : Infinity;
    // Back up to the big line, but what to press stays in view when it is.
    window.scrollTo({ top: low <= innerHeight + 24 ? Math.max(0, scrollY + low - innerHeight) : 0, behavior: calm() ? 'instant' : 'smooth' });
    if (document.activeElement === document.body) next?.focus({ preventScroll: true }); // the button that was pressed is gone
    next?.setAttribute('data-press', '');
    return () => next?.removeAttribute('data-press');
  }, [line, press]);

  return (
    <Actions value={saves}>
      <div className={`shell ${css.tour}`} onClickCapture={stay}>
        <Nav at={at} badge={count > 0 && <span className={nav.count}>{count}<span className="hidden"> to do</span></span>} />
        <main id="main" tabIndex={-1}>
          <div className={css.head}>
            <div aria-live="polite">
              <h1>{line}</h1>
              <p className="lead">{how}{name && <> Press&nbsp;<b>{name}</b>.</>}</p>
            </div>
            <div className={css.steps}>
              <p>{tried} of {TASKS.length}<span className="hidden"> done</span></p>
              <span aria-hidden="true">{TASKS.map((t, i) => <i key={t} className={i < tried ? css.on : undefined} />)}</span>
              {press === 'finish' ? <button type="button" className="btn solid" onClick={onEnd}>Finish</button> : <Leave className="btn outline">Skip</Leave>}
            </div>
          </div>
          {at === '/cases' && <PrcBoard items={board} />}
          {at === '/log' && <CaseForm items={items} fields={fields} now={now} last={{}} top={quick(items, {}, today).ids} start={kind} when={Math.floor((time - 2 * HOUR) / 300_000) * 300_000} onSaved={() => go('/cases')} />}
          {at === '/' && (
            <div className={list.list}>
              {tasks.map((t) => <SignTask key={t.id} task={t} now={now} quiet={t.id !== open[0]?.id} />)}
              {soon.map((t) => <TodoTile key={t.id} todo={t} today={today} />)}
            </div>
          )}
          {at === '/todo' && <Todos lines={todos} now={now} />}
          {at === '/duty' && <DutyPlan plan={plan} need={need} hospitals={fields.find((f) => f.key === 'agency')?.options ?? []} today={today} onPlan={setPlanning} />}
        </main>
      </div>
    </Actions>
  );
}
