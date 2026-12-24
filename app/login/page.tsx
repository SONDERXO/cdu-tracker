import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Front, NotStudent, SignIn } from '@/components/login/front';
import { getAccount } from '@/lib/cases';

export const metadata: Metadata = { title: 'Sign in' };

export default async function Login({ searchParams }: { searchParams: Promise<{ failed?: string }> }) {
  const account = await getAccount();
  if (account?.profile) redirect('/');
  const { failed } = await searchParams;
  return <Front>{account ? <NotStudent /> : <SignIn failed={failed !== undefined} local={process.env.NODE_ENV === 'development'} />}</Front>;
}
