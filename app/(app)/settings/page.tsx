import type { Metadata } from 'next';
import { signOut } from '@/app/actions';
import css from '@/components/cases.module.css';
import { getStudent } from '@/lib/cases';

export const metadata: Metadata = { title: 'Settings' };

export default async function Settings() {
  const { name, email, sectionName } = await getStudent();
  return (
    <>
      <h1>Your account.</h1>
      <p className="lead">Something wrong here? Tell your&nbsp;teacher.</p>
      <dl className={`tile ${css.facts}`} style={{ marginTop: 'var(--space-7)' }}>
        <div><dt>Name</dt><dd>{name}</dd></div>
        <div><dt>School account</dt><dd>{email}</dd></div>
        <div><dt>Section</dt><dd>{sectionName}</dd></div>
      </dl>
      <form action={signOut} className={css.under}><button className="btn outline">Sign out</button></form>
    </>
  );
}
