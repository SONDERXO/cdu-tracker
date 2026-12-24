'use client';

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from 'react';

/** Runs a server action. The action returns what went wrong, or null. A lost connection also becomes a message, so the page never crashes. */
export function useSave() {
  const [saving, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const save = (action: () => Promise<string | null>, onSaved?: () => void) =>
    start(async () => {
      const problem = await action().catch(() => 'Not saved. Check your connection, then try again.');
      start(() => { setError(problem); if (!problem) onSaved?.(); });
    });
  return { saving, error, save };
}

/** The current time, kept fresh so a page left open never shows old hours. Starts with the server's time, so the first paint matches. */
export function useNow(first: number) {
  const [now, setNow] = useState(first);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** What to multiply `getBoundingClientRect` by to compare it with the pointer or the window. It is 1, but Safari 18 measures without the zoom of the page. */
export const scale = () => document.documentElement.clientWidth / document.body.getBoundingClientRect().width;

/** When `step` changes, moves the keyboard to the first control of the new step. The button that was pressed is gone by then. */
export function useFocusOnChange<T extends HTMLElement>(step: string) {
  const box = useRef<T>(null);
  const last = useRef(step);
  useEffect(() => {
    if (last.current === step) return;
    last.current = step;
    box.current?.querySelector<HTMLElement>('input, button, a')?.focus();
  }, [step]);
  return box;
}

/** What is marked with `data-line` glides to its new place. The lines themselves move, so a tap still counts meanwhile. The browser's own view transitions move pictures of them, and lose the tap. */
export function useGlide<T extends HTMLElement>() {
  const box = useRef<T>(null), places = useRef<Map<string, number>>(null);
  useLayoutEffect(() => {
    const list = box.current!, lines = [...list.querySelectorAll<HTMLElement>('[data-line]')], was = places.current;
    for (const a of list.getAnimations()) a.cancel(); // its final height counts, not the one on the way
    const height = list.offsetHeight;
    places.current = new Map([['', height], ...lines.map((e): [string, number] => [e.dataset.line!, e.offsetTop])]);
    if (!was || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const how = { duration: 300, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' };
    for (const e of lines) {
      const from = was.get(e.dataset.line!);
      if (from === undefined) e.animate({ opacity: [0, 1] }, how);
      else if (from !== e.offsetTop) e.animate({ transform: [`translateY(${from - e.offsetTop}px)`, 'none'] }, { ...how, composite: 'add' }); // "add" carries on from a glide that still runs
    }
    if (was.get('') !== height) list.animate({ height: [`${was.get('')}px`, `${height}px`] }, how);
  });
  return box;
}
