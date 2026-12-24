import type { Metadata } from 'next';
import { AppleGame } from '@/components/play/apples';
import { Back } from '@/components/cases/cases';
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
      <p className="lead">A short round, then back to&nbsp;work.</p>
      <div className={css.list}><AppleGame line={hungry(Date.now())} scores={scores} /></div>
    </>
  );
}
