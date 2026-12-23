import { Suspense, type ReactNode } from 'react';
import { Nav } from '@/components/nav';
import navCss from '@/components/nav.module.css';
import { getToday } from '@/lib/cases';

/** The number beside "Today". The menu still works when it cannot load. */
async function OpenCount() {
  const n = await getToday().then(({ toSign, toFinish }) => toSign.filter((t) => !t.done).length + toFinish.length, () => 0);
  return n ? <span className={navCss.count}>{n}<span className="hidden"> to do</span></span> : null;
}

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <Nav badge={<Suspense><OpenCount /></Suspense>} />
      <main id="main" tabIndex={-1}>{children}</main>
    </div>
  );
}
