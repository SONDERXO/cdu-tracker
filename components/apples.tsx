'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { MISSES, START, step } from '@/lib/apples';
import { fed } from '@/lib/voice';
import { Stallion } from './icon';
import { nibble } from './stallion';
import css from './apples.module.css';

const Apple = ({ className, style }: { className?: string; style?: CSSProperties }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={className} style={style} fill="currentColor">
    <path d="M12 8.2C9.4 6 3.2 6.6 3.2 13.2C3.2 18 6.6 22 9.4 22C10.6 22 11 21.4 12 21.4S13.4 22 14.6 22C17.4 22 20.8 18 20.8 13.2C20.8 6.6 14.6 6 12 8.2Z" />
    <path fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" d="M12 8C12 5.8 11.4 4 10 2.6" />
    <path d="M12.8 5.4C13.8 2.8 16.8 2 19.2 3C18 5.4 15.4 6.4 12.8 5.4Z" />
  </svg>
);
const at = (x: number, y = 0) => ({ '--x': x, '--y': y }) as CSSProperties;

/** For a Today screen with nothing on it. Nothing moves before "Play". */
export function AppleGame({ line }: { line: string }) {
  const [part, setPart] = useState<'ready' | 'on' | 'over'>('ready'), on = part === 'on';
  const [game, setGame] = useState(START), { caught, missed } = game;
  const { x, apples } = on ? game : START;
  const field = useRef<HTMLElement>(null), stallion = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!on) return;
    let g = START, last = 0, to = g.x, push = 0, frame = requestAnimationFrame(function draw(now) {
      const box = field.current!, size = stallion.current!.offsetWidth;
      const next = step(g, last && Math.min((now - last) / 1000, 0.05), { to, push, mouth: 1 - 0.27 * size / box.clientHeight, reach: 0.27 * size / box.clientWidth }); // a hidden tab stops the clock
      if (push) to = next.x;
      if (next.caught > g.caught) nibble(stallion.current!.firstElementChild!);
      last = now;
      setGame(g = next);
      if (g.missed < MISSES) frame = requestAnimationFrame(draw); else setPart('over');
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

  return (
    <section ref={field} aria-label="Apple game" className={css.field} data-on={on || undefined}>
      <div ref={stallion} className={css.stallion} style={at(x)}><Stallion />{on && caught > 0 && <span key={caught} className={css.crumbs} />}</div>
      {apples.map((a) => <Apple key={a.id} className={css.apple} style={at(a.x, a.y)} />)}
      {on && <p className={css.score}><strong>{caught}</strong><span> caught</span></p>}
      <div className={css.words}>
        <div aria-live="polite">
          {part === 'ready' && <><h2>An apple a&nbsp;day.</h2><p>{line}</p><p>Use your mouse, a finger or the arrow keys. <span className={css.whole}>Miss three and it’s over.</span></p></>}
          {part === 'over' && <><h2>{caught || 'No'} apple{caught === 1 ? '' : 's'}.</h2><p>{fed(caught)}</p></>}
        </div>
        {on && <p className={css.left}><span className="hidden">{MISSES - missed} misses left</span>{Array.from({ length: MISSES }, (_, i) => <Apple key={i} className={i < missed ? css.lost : undefined} />)}</p>}
        <button type="button" className={`btn ${on ? 'ghost' : 'white'}`} onClick={() => { setGame(START); setPart(on ? 'ready' : 'on'); field.current!.scrollIntoView({ block: 'nearest' }); }}>{on ? 'Stop' : part === 'over' ? 'Play again' : 'Play'}</button>
      </div>
    </section>
  );
}
