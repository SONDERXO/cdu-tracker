import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clock, dayOf, dayWord, instant, moment, timeLeft, timeOf } from './time.ts';

const at = (s: string) => Date.parse(`${s}+08:00`);
const now = at('2027-01-13T16:25:00');
const left = (due: string) => { const { n, unit, late } = timeLeft(at(due), now); return `${n} ${unit}${late ? ' late' : ''}`; };

test('time left counts whole hours, then minutes, then says it is late', () => {
  assert.equal(left('2027-01-13T21:40:00'), '5 hours');
  assert.equal(left('2027-01-13T17:25:00'), '1 hour');
  assert.equal(left('2027-01-13T17:24:59'), '59 minutes');
  assert.equal(left('2027-01-13T16:25:30'), '1 minute');
  assert.equal(left('2027-01-13T16:25:00'), '0 hours late');
  assert.equal(timeLeft(now + 6 * 3_600_000, now).part, 0.25);
});

test('days follow Philippine time, not the server clock', () => {
  assert.equal(dayOf(Date.parse('2027-01-13T16:30:00Z')), '2027-01-14');
  assert.equal(clock(at('2027-01-13T21:40:00'), now), '9:40 tonight');
  assert.equal(clock(at('2027-01-13T17:05:00'), now), '5:05 pm today');
  assert.equal(dayWord(at('2027-01-13T12:30:00'), at('2027-01-13T09:00:00')), 'today');
});

test('a night deadline is never called tomorrow, and a day deadline never tonight', () => {
  assert.equal(clock(at('2027-01-14T00:05:00'), now), '12:05 am tonight');
  assert.equal(clock(at('2027-01-14T01:49:00'), at('2027-01-13T20:20:00')), '1:49 am tonight');
  assert.equal(clock(at('2027-01-14T01:00:00'), at('2027-01-13T09:00:00')), '1:00 am tomorrow');
  assert.equal(clock(at('2027-01-14T05:00:00'), at('2027-01-13T22:00:00')), '5:00 am tomorrow');
  assert.equal(clock(at('2027-01-14T13:30:00'), at('2027-01-14T02:00:00')), '1:30 pm today');
});

test('a day and a time from a form mean Philippine time, and must be real', () => {
  assert.equal(instant('2027-01-13', '22:30'), '2027-01-13T14:30:00.000Z');
  assert.equal(instant('2027-01-13'), '2027-01-12T16:00:00.000Z');
  for (const bad of ['', '2027-02-31', '13/01/2027', null, undefined, {}]) assert.equal(instant(bad, '10:00'), null);
  for (const bad of ['', '24:00', '9:00', '10:00:00', null]) assert.equal(instant('2027-01-13', bad), null);
  const t = Date.parse('2027-01-13T14:30:00Z');
  assert.equal(timeOf(t), '22:30');
  assert.equal(timeOf(Date.parse('2027-01-12T16:05:00Z')), '00:05');
  assert.equal(moment(t), 'Jan 13, 10:30 pm');
});
