'use client';

import LoadError from '../(app)/error';

export default function StartError({ retry }: { retry: () => void }) {
  return <main id="main" tabIndex={-1}><LoadError retry={retry} /></main>;
}
