import type { Metadata } from 'next';
import Link from 'next/link';
import css from './privacy.module.css';

export const metadata: Metadata = { title: 'Privacy' };

/** Google asks for this page. Keep it true: change it when the site starts to store or show something else. */
export default function Privacy() {
  return (
    <main id="main" tabIndex={-1} className={css.page}>
      <h1>Your cases stay&nbsp;yours.</h1>
      <p className="lead">What My Case Tracker keeps, why, and who can see&nbsp;it. Last changed on December&nbsp;24,&nbsp;2026.</p>

      <h2>What it keeps</h2>
      <ul>
        <li><strong>From Google, when you sign in:</strong> your name, your school email address and the link to your profile picture. Never your password, and nothing else from your Google account.</li>
        <li><strong>What you type in:</strong> your cases, duty days, due dates, to-dos and settings. A duty day can have the place, the shift and the hospital. A case can have dates, the hospital, the names of nurses and teachers, medical details such as a diagnosis, and the patient’s initials, case number or admission number.</li>
        <li><strong>From the apple game:</strong> your best score.</li>
        <li><strong>To keep the site safe and working:</strong> technical records, such as when you signed in and your IP address.</li>
      </ul>
      <p>Your Excel tracker never leaves your device. Only the number of cases in it is&nbsp;saved.</p>

      <h2>Patients</h2>
      <p>Never write a patient’s full name anywhere on this site, also not in a to-do. Use initials only, and follow the rules of your hospital and the&nbsp;College.</p>

      <h2>What it is for</h2>
      <p>Only to show you your own progress and to run the site. Nothing is sold, there are no ads, and nobody is&nbsp;tracked.</p>

      <h2>Who can see it</h2>
      <ul>
        <li><strong>Other students</strong> never see your cases or your lists. If you play the apple game, they can see your first name, one letter of your last name and your best score.</li>
        <li><strong>The person who runs the site</strong> can reach the database, to fix problems. A copy of it is saved on their own computer every day, in case something gets lost, and deleted after about 30 days.</li>
        <li><strong>Supabase and Vercel</strong> store the data and run the site for us, in Singapore. They may handle technical records in other countries. Google handles the sign-in.</li>
      </ul>

      <h2>Cookies</h2>
      <p>Only the ones that keep you signed&nbsp;in.</p>

      <h2>Change or delete it</h2>
      <p>You can change or remove your own cases, duty days, due dates and to-dos on the site at any time. The rest stays as long as you have an account. To get a copy of your data, or to have your account and everything in it deleted, write to the support email that Google shows when you sign&nbsp;in. The daily copies still have it for about 30&nbsp;days.</p>

      <Link href="/settings" className="btn solid">Back to My Case&nbsp;Tracker</Link>
    </main>
  );
}
