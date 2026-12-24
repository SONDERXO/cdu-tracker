import type { Metadata } from 'next';
import Link from 'next/link';
import { signOut } from '@/app/actions';
import { LookPicker } from '@/components/settings/look';
import css from '@/components/settings/look.module.css';
import { getStudent } from '@/lib/cases';

export const metadata: Metadata = { title: 'Settings' };

export default async function Settings() {
  const { name, email, color, dark } = await getStudent();
  return (
    <>
      <h1>Make it&nbsp;yours.</h1>
      <p className="lead">Saved to your account, so your phone and laptop&nbsp;match.</p>
      <div className={css.set}>
        <LookPicker color={color} dark={dark} />
        <div className={css.side}>
          <section className={`tile ${css.pad}`}>
            <h2>Your account</h2>
            <dl className={css.facts}>
              <div><dt>Name</dt><dd>{name}</dd></div>
              <div><dt>School account</dt><dd>{email}</dd></div>
            </dl>
            <form action={signOut}><button className="btn outline">Sign out</button></form>
          </section>
          <section className={`tile ${css.pad} ${css.wide}`}>
            <div><h2>How it works</h2><p>Practice the site&nbsp;again.</p></div>
            <Link href="/start" className="btn outline">Show me how</Link>
          </section>
        </div>
        <section className={`tile ${css.pad} ${css.wide}`}>
          <div><h2>Your Excel tracker</h2><p>Copy your cases from the UPSILON case&nbsp;tracker.</p></div>
          <Link href="/settings/excel" className="btn outline">Bring in my Excel file</Link>
        </section>
        <section className={`tile ${css.pad} ${css.wide}`}>
          <div><h2>Privacy</h2><p>What we keep about you, and who can see&nbsp;it.</p></div>
          <Link href="/privacy" className="btn outline">See what we keep</Link>
        </section>
      </div>
    </>
  );
}
