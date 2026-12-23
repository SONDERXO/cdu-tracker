import type { Metadata } from 'next';
import Link from 'next/link';
import { signOut } from '@/app/actions';
import { LookPicker } from '@/components/look';
import css from '@/components/look.module.css';
import { getStudent } from '@/lib/cases';

export const metadata: Metadata = { title: 'Settings' };

export default async function Settings() {
  const { name, email, sectionName, color, dark } = await getStudent();
  return (
    <>
      <h1>Make it&nbsp;yours.</h1>
      <p className="lead">Saved to your account, so your phone and laptop&nbsp;match.</p>
      <div className={css.set}>
        <LookPicker color={color} dark={dark} />
        <section className={`tile ${css.pad}`}>
          <h2>Your account</h2>
          <dl className={css.facts}>
            <div><dt>Name</dt><dd>{name}</dd></div>
            <div><dt>School account</dt><dd>{email}</dd></div>
            <div><dt>Section</dt><dd>{sectionName}</dd></div>
          </dl>
          <form action={signOut}><button className="btn outline">Sign out</button></form>
        </section>
        <section className={`tile ${css.pad} ${css.excel}`}>
          <div><h2>Your Excel tracker</h2><p>Copy your cases from the UPSILON case&nbsp;tracker.</p></div>
          <Link href="/settings/excel" className="btn outline">Bring in my Excel file</Link>
        </section>
      </div>
    </>
  );
}
