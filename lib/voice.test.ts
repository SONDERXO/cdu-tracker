import assert from 'node:assert/strict';
import test from 'node:test';
import { casesLine, caughtUp, finishLine, greeting, logLine } from './voice.ts';

const at = (hour: string) => Date.parse(`2027-01-13T${hour}:00+08:00`);

test('the greeting follows the hour in the Philippines', () => {
  assert.equal(greeting('Mika', at('05:00')), 'Good morning, Mika.');
  assert.equal(greeting('Mika', at('12:00')), 'Good afternoon, Mika.');
  assert.equal(greeting('Mika', at('18:00')), 'Good evening, Mika.');
  assert.equal(greeting('Mika', at('22:00')), 'Up late, Mika?');
  assert.equal(greeting('Mika', at('04:59')), 'Up late, Mika?');
});

test('at night the site sends people to bed, by day it feeds them', () => {
  assert.match(caughtUp(at('23:00')), /sleep/);
  assert.match(caughtUp(at('13:00')), /eat/);
  assert.match(logLine(at('02:00')), /sleep/);
  assert.match(logLine(at('13:00')), /Pick one/);
});

test('the PRC line follows the progress, and names the last case', () => {
  const rows = (...done: number[]) => done.map((n, i) => ({ name: ['Major operation', 'Cord care'][i], done: n, required: 3 }));
  assert.match(casesLine(rows(0, 0)), /first/);
  assert.match(casesLine(rows(1, 0)), /empty block/);
  assert.match(casesLine(rows(2, 1)), /Halfway/);
  assert.equal(casesLine(rows(3, 2)), 'One more cord care. You’ve got\u00a0this.');
  assert.match(casesLine(rows(3, 5)), /celebrate/);
  assert.match(casesLine(rows(5, 0)), /Halfway/, 'extra cases of one type do not count for another');
});

test('the finish screen says what is left, and knows the last one', () => {
  assert.equal(finishLine('PRC', 8), '8 PRC cases to\u00a0go.');
  assert.equal(finishLine('PRC', 1), '1 PRC case to\u00a0go.');
  assert.equal(finishLine('COLLEGE', 1), '1 College requirement to\u00a0go.');
  assert.match(finishLine('COLLEGE', 0), /last/);
});
