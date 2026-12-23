'use client';

import { useEffect, useRef, useState, useTransition } from 'react';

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
