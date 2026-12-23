import type { Metadata } from 'next';
import { Albert_Sans } from 'next/font/google';
import { connection } from 'next/server';
import { Suspense, type ReactNode } from 'react';
import { Nav } from '@/components/nav';
import navCss from '@/components/nav.module.css';
import { getToday } from '@/lib/today';
import './globals.css';

const font = Albert_Sans({ subsets: ['latin'], variable: '--font' });

export const metadata: Metadata = {
  title: { default: 'Case Tracker', template: '%s | Case Tracker' },
  description: 'Log your hospital cases, get them verified, and see what is left.',
};

/** The number beside "Today". The menu still works when it cannot load. */
async function OpenCount() {
  await connection();
  const n = await getToday().then(({ tasks }) => tasks.filter((t) => !t.done).length, () => 0);
  return n ? <span className={navCss.count}>{n}<span className="hidden"> to do</span></span> : null;
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>
        <a href="#main" className="skip">Skip to main content</a>
        <div className="shell">
          <Nav badge={<Suspense><OpenCount /></Suspense>} />
          <main id="main" tabIndex={-1}>{children}</main>
        </div>
      </body>
    </html>
  );
}
