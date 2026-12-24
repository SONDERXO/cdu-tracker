import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { sweet } from './sweet.ts';

const key = createHash('sha256').update('ana sample').digest('hex');
const at = (time: string) => Date.parse(`2027-01-13T${time}:00+08:00`);

test('one person gets an extra line, everybody else nothing', () => {
  assert.equal(sweet('Ben Sample', at('09:10'), key), null);
  assert.equal(sweet('Ana', at('09:10'), key), null);
  for (const name of ['Ana Sample', 'ANA  SAMPLE', ' ana sample ']) assert.ok(sweet(name, at('09:10'), key));
});

test('it comes and goes every ten minutes, and all lines come by', () => {
  const day = Array.from({ length: 48 }, (_, i) => sweet('Ana Sample', at('06:00') + i * 600_000, key));
  assert.ok(day.every((line, i) => !line === (i % 2 === 0)));
  assert.ok(new Set(day).size > 4);
});

test('it knows what time it is', () => {
  const all = (from: string, n: number) => Array.from({ length: n }, (_, i) => sweet('Ana Sample', at(from) + i * 600_000, key) ?? '').join('|');
  assert.match(all('06:00', 24), /great day/);
  assert.doesNotMatch(all('18:00', 48), /great day/);
  assert.match(all('22:00', 12), /sleep|rest/i);
});
