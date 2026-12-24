import type { Metadata } from 'next';
import { AppleGame } from '@/components/apples';
import { Back } from '@/components/cases';
import { getScores } from '@/lib/cases';
import { hungry } from '@/lib/voice';
import css from '../today.module.css';

export const metadata: Metadata = { title: 'Take a break' };

export default async function Play() {
  const scores = await getScores();
  return (
    <>
      <Back href="/">Today</Back>
      <h1>Take a&nbsp;break.</h1>
      <p className="lead">A round takes a minute or&nbsp;two.</p>
      <div className={`${css.list} ${css.break}`}><AppleGame line={hungry(Date.now())} scores={scores} /></div>
    </>
  );
}
