import type { Metadata } from 'next';
import { Albert_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import './globals.css';

const font = Albert_Sans({ subsets: ['latin'], variable: '--font' });

export const metadata: Metadata = {
  title: { default: 'CDU Case Tracker', template: '%s | CDU Case Tracker' },
  description: 'Log your hospital cases and see what is left.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={font.variable}>
      <body>
        <a href="#main" className="skip">Skip to main content</a>
        {children}
      </body>
    </html>
  );
}
