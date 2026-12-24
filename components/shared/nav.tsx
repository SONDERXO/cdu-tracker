'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Icon, Stallion, type IconName } from './icon';
import { neighNowAndThen } from './stallion';
import css from './nav.module.css';

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: '/', label: 'Today', icon: 'today' },
  { href: '/todo', label: 'To-do', icon: 'todo' },
  { href: '/cases', label: 'Cases', icon: 'cases' },
  { href: '/duty', label: 'Duty', icon: 'duty' },
];

/** The tour stays on one page, so it says which screen it shows (`at`). */
export function Nav({ badge, at }: { badge: ReactNode; at?: string }) {
  const here = usePathname(), path = at ?? here;
  useEffect(neighNowAndThen, []);
  // One case lives at /case/…, and belongs to Cases. The game belongs to Today.
  const current = (href: string) => ((href === '/' ? path === '/' || path === '/play' : path.startsWith(href.replace('/cases', '/case'))) ? 'page' : undefined);
  return (
    <header className={css.side}>
      <div className={css.top}>
        <Link href="/" className={css.brand}><Stallion className={css.mark} /><span>My Case Tracker</span></Link>
        <Link href="/settings" prefetch={false} className={css.gear} aria-label="Settings" aria-current={current('/settings')}><Icon name="settings" size={24} /></Link>
        <Link href="/log" prefetch={false} className={`btn white ${css.log}`} aria-current={current('/log')}><Icon name="plus" size={20} weight={2.8} />Log a case</Link>
      </div>
      <nav aria-label="Main" className={css.tabs}>
        {TABS.map((t) => (
          <Link key={t.href} href={t.href} prefetch={false} className={css.tab} aria-current={current(t.href)}>
            <Icon name={t.icon} />{t.label}{t.href === '/' && badge}
          </Link>
        ))}
      </nav>
      <Stallion className={css.horse} />
    </header>
  );
}
