'use client';

import { useTransition } from 'react';

export default function LoadError({ retry }: { retry: () => void }) {
  const [trying, start] = useTransition();
  return (
    <div role="alert">
      <h1>That didn’t&nbsp;load.</h1>
      <p className="lead">Your cases are safe. Check your connection, then try&nbsp;again.</p>
      <button type="button" className="btn solid" style={{ marginTop: 'var(--space-6)' }} disabled={trying} onClick={() => start(() => retry())}>
        {trying ? 'Trying…' : 'Try again'}
      </button>
    </div>
  );
}
