'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { saveScore } from '@/app/actions';
import { MISSES, START, step } from '@/lib/apples';
import type { Score } from '@/lib/cases';
import { fed } from '@/lib/voice';
import { useSave } from '@/components/shared/hooks';
import { Apple } from '@/components/shared/icon';
import { happy } from '@/components/shared/stallion';
import { Problem } from '@/components/shared/tasks';
import css from './apples.module.css';

/** The horse is from Font Awesome Free 6.7.2 (fontawesome.com), license CC BY 4.0. The basket is ours, and fills up with the first three apples. */
const Horse = ({ apples }: { apples: number }) => (
  <svg aria-hidden="true" viewBox="0 -70 576 582" fill="currentColor">
    <path d="M448 238.1l0-78.1 16 0 9.8 19.6c12.5 25.1 42.2 36.4 68.3 26c20.5-8.2 33.9-28 33.9-50.1L576 80c0-19.1-8.4-36.3-21.7-48l5.7 0c8.8 0 16-7.2 16-16s-7.2-16-16-16L480 0 448 0C377.3 0 320 57.3 320 128l-96 0-20.8 0-54.4 0c-30.7 0-57.6 16.3-72.5 40.8C33.2 174.5 0 211.4 0 256l0 56c0 13.3 10.7 24 24 24s24-10.7 24-24l0-56c0-13.4 6.6-25.2 16.7-32.5c1.6 13 6.3 25.4 13.6 36.4l28.2 42.4c8.3 12.4 6.4 28.7-1.2 41.6c-16.5 28-20.6 62.2-10 93.9l17.5 52.4c4.4 13.1 16.6 21.9 30.4 21.9l33.7 0c21.8 0 37.3-21.4 30.4-42.1l-20.8-62.5c-2.1-6.4-.5-13.4 4.3-18.2l12.7-12.7c13.2-13.2 20.6-31.1 20.6-49.7c0-2.3-.1-4.6-.3-6.9l84 24c4.1 1.2 8.2 2.1 12.3 2.8L320 480c0 17.7 14.3 32 32 32l32 0c17.7 0 32-14.3 32-32l0-164.3c19.2-19.2 31.5-45.7 32-75.7c0 0 0 0 0 0l0-1.9zM496 64a16 16 0 1 1 0 32 16 16 0 1 1 0-32z" />
    <g className={css.load}>{[[118, 4], [196, 0], [158, -34]].slice(0, apples).map(([x, y]) => <Apple key={x} x={x} y={y} width="96" height="96" />)}</g>
    <path stroke="var(--blue)" strokeWidth="12" strokeLinejoin="round" d="M112 62H300L284 146H130Z" />
    <path stroke="var(--blue)" strokeWidth="7" d="M122 90H292M128 116H288" />
  </svg>
);
const vars = (all: Record<string, number>) => all as CSSProperties;

/** Nothing moves before "Play". `scores` is null when the list did not load. */
export function AppleGame({ line, scores }: { line: string; scores: Score[] | null }) {
  const [part, setPart] = useState<'ready' | 'on' | 'over'>('ready'), on = part === 'on';
  const [game, setGame] = useState(START), { caught, missed } = game;
  const { x, speed, way, from, apples } = on ? game : START;
  const field = useRef<HTMLElement>(null), horse = useRef<HTMLDivElement>(null), unsaved = useRef(0);
  const { saving, error, save } = useSave();
  const best = scores?.find((s) => s.me)?.best ?? 0;

  const keep = (n: number) => {
    unsaved.current = Math.max(n, unsaved.current); // a score that did not get through goes along with the next one
    if (unsaved.current > best) save(() => saveScore(unsaved.current), () => { unsaved.current = 0; happy(); });
  };
  const end = (n: number) => { setPart('over'); keep(n); };

  useEffect(() => {
    if (!on) return;
    let g = START, last = 0, to = g.x, push = 0, frame = requestAnimationFrame(function draw(now) {
      const box = field.current!, size = horse.current!.offsetWidth;
      g = step(g, last && Math.min((now - last) / 1000, 0.05), { to, push, top: 1 - 0.82 * size / box.clientHeight, reach: (size / 2 + 14) / box.clientWidth }); // a hidden tab stops the clock
      if (push) to = g.x;
      last = now;
      setGame(g);
      if (g.missed < MISSES) frame = requestAnimationFrame(draw); else end(g.caught);
    });
    const point = (e: PointerEvent) => { const box = field.current!.getBoundingClientRect(); to = (e.clientX - box.left) / box.width; };
    const key = (e: KeyboardEvent) => {
      const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!way) return;
      e.preventDefault();
      if (e.type === 'keydown') push = way; else if (push === way) push = 0;
    };
    const events = new AbortController(), { signal } = events;
    for (const type of ['pointerdown', 'pointermove'] as const) window.addEventListener(type, point, { signal });
    for (const type of ['keydown', 'keyup'] as const) window.addEventListener(type, key, { signal });
    window.addEventListener('blur', () => { push = 0; }, { signal });
    return () => { cancelAnimationFrame(frame); events.abort(); };
  }, [on]);

  const press = () => {
    if (on) return end(caught);
    setGame(START);
    setPart('on');
    field.current!.scrollIntoView({ block: 'nearest' });
  };
  return (
    <div className={css.game}>
      <section ref={field} aria-label="Apple game" className={css.field} data-on={on || undefined}>
        <div ref={horse} className={css.horse} style={vars({ '--x': x, '--way': way, '--hop': Math.min(1, Math.abs(speed) * 2) * Math.sin(x * 36) })}>
          <Horse apples={on ? caught : 0} />
          {on && caught > 0 && <Apple key={caught} className={css.into} style={vars({ '--from': from })} />}
        </div>
        {apples.map((a) => <Apple key={a.id} className={css.apple} style={vars({ '--x': a.x, '--y': a.y })} />)}
        {on && <p className={css.score}><strong>{caught}</strong><span> caught</span></p>}
        <div className={css.words}>
          <div aria-live="polite">
            {part === 'ready' && <><h2>An apple a&nbsp;day.</h2><p>{line}</p><p>Use your mouse, a finger or the arrow keys. <span className={css.whole}>Miss three and it’s over.</span></p></>}
            {part === 'over' && <><h2>{caught || 'No'} apple{caught === 1 ? '' : 's'}.</h2><p>{fed(caught)}</p>{scores && caught > 0 && <p>{caught >= best ? <>Your best so&nbsp;far.</> : <>Your best is&nbsp;{best}.</>}</p>}</>}
          </div>
          {on && <p className={css.left}><span className="hidden">{MISSES - missed} misses left</span>{Array.from({ length: MISSES }, (_, i) => <Apple key={i} className={i < missed ? css.lost : undefined} />)}</p>}
          <button type="button" className={`btn ${on ? 'ghost' : 'white'}`} onClick={press}>{on ? 'Stop' : part === 'over' ? 'Play again' : 'Play'}</button>
          {part === 'over' && error && <><Problem text={error} /><button type="button" className="btn ghost" disabled={saving} onClick={() => keep(0)}>{saving ? 'Saving…' : 'Save my score'}</button></>}
        </div>
      </section>
      <section className={`tile ${css.board}`}>
        <h2>Best scores</h2>
        {!scores ? <p>The list did not load. Reload the&nbsp;page.</p> : scores.length ? (
          <ol>{scores.map((s, i) => <li key={i} className={s.me ? css.me : undefined}><span>{s.place}</span><b>{s.name}{s.me && ' (you)'}</b><span>{s.best}</span></li>)}</ol>
        ) : <p>Nobody has played yet. Be the&nbsp;first.</p>}
        <p>Your best goes on this list. Other students see&nbsp;it.</p>
      </section>
    </div>
  );
}
