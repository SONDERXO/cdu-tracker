import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Front, PickSection } from '@/components/front';
import { getAccount, getSections } from '@/lib/cases';

export const metadata: Metadata = { title: 'Your section' };

export default async function Start() {
  const profile = (await getAccount())?.profile;
  if (!profile) redirect('/login');
  if (profile.section) redirect('/');
  return (
    <Front>
      <h1>Hi {profile.name.split(' ')[0]}. Which&nbsp;section?</h1>
      <p className="lead">Pick your year, then your&nbsp;section.</p>
      <PickSection sections={await getSections()} />
      <p style={{ marginTop: 18 }}>Not sure? Ask your teacher. You can pick only&nbsp;once.</p>
    </Front>
  );
}
