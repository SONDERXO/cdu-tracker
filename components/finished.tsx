'use client';

import { useEffect, useRef, useState } from 'react';
import { confetti } from './confetti';
import { Stallion } from './icon';
import css from './finished.module.css';

type Done = { id: string; name: string; line: string };

/** One big screen when a requirement becomes complete. `done` comes from the server after every save, so a new one in the list is the news. */
export function Finished({ done }: { done: Done[] }) {
  const known = useRef(new Set(done.map((d) => d.id)));
  const box = useRef<HTMLDialogElement>(null);
  const [news, setNews] = useState<Done>();
  useEffect(() => {
    const next = done.find((d) => !known.current.has(d.id));
    done.forEach((d) => known.current.add(d.id)); // undo and redo does not celebrate twice
    if (next) setNews(next);
  }, [done]);
  useEffect(() => {
    if (!news) return;
    box.current?.showModal();
    confetti();
  }, [news]);
  return (
    <dialog ref={box} className={css.finished} aria-labelledby="finished">
      <Stallion className={css.giant} />
      <div className={css.words}>
        <h2 id="finished">{news?.name}. Done.</h2>
        <p>{news?.line}</p>
        <form method="dialog"><button className="btn white">Keep going</button></form>
      </div>
    </dialog>
  );
}
