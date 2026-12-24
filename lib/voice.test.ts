import assert from 'node:assert/strict';
import test from 'node:test';
import { casesLine, caughtUp, fed, goal, greeting, hungry, logLine, todoLine } from './voice.ts';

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

test('the next case says how far it still is', () => {
  assert.match(goal({ done: 0, required: 3 }), /start/);
  assert.match(goal({ done: 1, required: 3 }), /^2 more/);
  assert.match(goal({ done: 2, required: 3 }), /^One more/);
});

test('the PRC line follows the progress, and names the last case', () => {
  const rows = (...done: number[]) => done.map((n, i) => ({ name: ['Major operation', 'Cord care'][i], done: n, required: 3 }));
  assert.match(casesLine(rows(0, 0)), /first/);
  assert.match(casesLine(rows(1, 0)), /before you/);
  assert.match(casesLine(rows(2, 1)), /Halfway/);
  assert.equal(casesLine(rows(3, 2)), 'One more cord care. You’ve got\u00a0this.');
  assert.match(casesLine(rows(3, 5)), /celebrate/);
  assert.match(casesLine(rows(5, 0)), /Halfway/, 'extra cases of one type do not count for another');
});

test('the to-do line says what comes first', () => {
  const line = (...days: (string | null)[]) => todoLine(days.map((day) => ({ day, done: false })), '2027-01-13').replaceAll('\u00a0', ' ');
  assert.equal(line('2027-01-15', null, '2027-01-10'), 'One is past its due date.');
  assert.equal(line('2027-01-12', null, '2027-01-10'), '2 are past their due date.');
  assert.equal(line('2027-01-13', '2027-01-15'), 'One is due today.');
  assert.equal(line('2027-01-13', '2027-01-13'), '2 are due today.');
  assert.equal(line('2027-01-15', '2027-01-20'), 'The next one is due on Friday.');
  assert.equal(line('2027-01-14', '2027-01-14', null), '2 are due tomorrow.');
  assert.equal(line('2027-01-10'), 'It is past its due date.');
  assert.equal(line('2027-02-01'), 'It is due on February 1.');
  assert.equal(line(null, null), 'No dates, so no rush.');
  assert.match(todoLine([], '2027-01-13'), /Write down/);
  assert.match(todoLine([{ day: '2027-01-10', done: true }], '2027-01-13'), /Nice/);
});

test('the apple game sends people to bed too, and counts the days', () => {
  assert.match(hungry(at('23:00')), /sleep/);
  assert.match(hungry(at('13:00')), /hungry/);
  assert.equal(fed(1).replaceAll('\u00a0', ' '), 'That keeps the doctor away for a day.');
  assert.equal(fed(12).replaceAll('\u00a0', ' '), 'That keeps the doctor away for 12 days.');
  assert.match(fed(0), /forgives/);
});
