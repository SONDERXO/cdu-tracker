import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Not here' };

export default function NotFound() {
  return (
    <>
      <h1>This page isn’t&nbsp;here.</h1>
      <p className="lead">The link may be old, or this screen is still being&nbsp;built.</p>
      <Link href="/" className="btn solid" style={{ marginTop: 'var(--space-6)' }}>Back to Today</Link>
    </>
  );
}
