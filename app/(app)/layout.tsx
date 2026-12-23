import { Suspense, type ReactNode } from 'react';
import { Nav } from '@/components/nav';
import navCss from '@/components/nav.module.css';
import { getAccount, getToday } from '@/lib/cases';

/** The number beside "Today". The menu still works when it cannot load. */
async function OpenCount() {
  const n = await getToday().then(({ toSign, toFinish }) => toSign.filter((t) => !t.done).length + toFinish.length, () => 0);
  return n ? <span className={navCss.count}>{n}<span className="hidden"> to do</span></span> : null;
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  // Without an answer the page itself shows what is wrong, in blue.
  const profile = await getAccount().then((a) => a?.profile, () => null);
  return (
    <div className="shell" data-color={profile?.color ?? 'blue'} data-dark={profile?.dark ?? false}>
      <Nav badge={<Suspense><OpenCount /></Suspense>} />
      <main id="main" tabIndex={-1}>{children}</main>
    </div>
  );
}
