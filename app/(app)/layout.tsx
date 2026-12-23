import { Suspense, type ReactNode } from 'react';
import { Finished } from '@/components/finished';
import { Nav } from '@/components/nav';
import navCss from '@/components/nav.module.css';
import { getBoard, getToday } from '@/lib/cases';
import { left } from '@/lib/progress';
import { finishLine } from '@/lib/voice';

/** The number beside "Today". The menu still works when it cannot load. */
async function OpenCount() {
  const n = await getToday().then(({ toSign, toFinish }) => toSign.filter((t) => !t.done).length + toFinish.length, () => 0);
  return n ? <span className={navCss.count}>{n}<span className="hidden"> to do</span></span> : null;
}

/** Tells the finish screen which requirements are complete. */
async function Complete() {
  const board = await getBoard().catch(() => null);
  if (!board) return null;
  const open = (track: string) => board.filter((r) => r.track === track).reduce((n, r) => n + (track === 'PRC' ? left(r) : Math.min(1, left(r))), 0);
  return <Finished done={board.filter((r) => !left(r)).map(({ id, name, track }) => ({ id, name, line: finishLine(track, open(track)) }))} />;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <Nav badge={<Suspense><OpenCount /></Suspense>} />
      <Suspense><Complete /></Suspense>
      <main id="main" tabIndex={-1}>{children}</main>
    </div>
  );
}
