import { createHash } from 'node:crypto';
import { timeOf } from './time.ts';

// A small secret for one person. This code is public, so it only knows a fingerprint of the name.
const KEY = '902ad47a676541cf2bda04e381f8e78efa3e0d4729592486ad3ec9359671f80e';
const DAY = ['I hope you have a great day\u00a0:)', 'I’m so proud of\u00a0you.', 'You’ve got this. I\u00a0believe in\u00a0you.', 'Take it easy today,\u00a0okay?', 'Drink some water\u00a0:)', 'I\u00a0love\u00a0you.'];
const EVENING = ['I hope your day went well\u00a0:)', 'I’m so proud of\u00a0you.', 'Rest a little tonight,\u00a0okay?', 'You did great today. I\u00a0love\u00a0you.'];
const LATE = ['Get some rest,\u00a0okay?', 'Sweet dreams. I\u00a0love\u00a0you.', 'You did enough today. Sleep well\u00a0:)'];

/** A last line for Today, or null. It comes and goes every ten minutes. It stands after the deadline, so that stays clear. */
export function sweet(name: string, now: number, key = KEY) {
  const turn = Math.floor(now / 600_000), hour = parseInt(timeOf(now));
  if (turn % 2 === 0 || createHash('sha256').update(name.trim().toLowerCase().replace(/\s+/g, ' ')).digest('hex') !== key) return null;
  const lines = hour >= 22 || hour < 5 ? LATE : hour >= 18 ? EVENING : DAY;
  return lines[(turn >> 1) % lines.length];
}
