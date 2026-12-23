import { redirect } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { Nav } from '@/components/nav';
import navCss from '@/components/nav.module.css';
import { getAccount, getToday } from '@/lib/cases';

/** The number beside "Today", or the mark that lets the stallion sleep. The menu still works when it cannot load. */
async function OpenCount() {
  const { count: n, free } = await getToday().catch(() => ({ count: 0, free: false }));
  return free ? <span hidden data-free="" /> : n ? <span className={navCss.count}>{n}<span className="hidden"> to do</span></span> : null;
}

export default async function AppLayout({ children }: { children: ReactNode }) {
  // Without an answer the page itself shows what is wrong, in blue.
  const profile = await getAccount().then((a) => a?.profile, () => null);
  if (profile && !profile.toured) redirect('/start'); // the first visit
  return (
    <div className="shell" data-color={profile?.color ?? 'blue'} data-dark={profile?.dark ?? false}>
      <Nav badge={<Suspense><OpenCount /></Suspense>} />
      <main id="main" tabIndex={-1}>{children}</main>
    </div>
  );
}
