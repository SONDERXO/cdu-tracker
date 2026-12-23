import assert from 'node:assert/strict';
import test from 'node:test';
import { closeBy, dated, dueLine, dueShort, upcoming } from './due.ts';

const today = '2027-01-13';

test('a due date in words', () => {
  assert.equal(dueLine('2027-01-13', today), 'Due today.');
  assert.equal(dueLine('2027-01-14', today), 'Due tomorrow.');
  assert.equal(dueLine('2027-01-22', today), 'Due Friday, January 22.');
  assert.equal(dueLine('2027-01-12', today), 'It was due Tuesday, January 12.');
  assert.equal(dueLine('2027-02-01', '2027-01-31'), 'Due tomorrow.');
});

test('a due date in a list', () => {
  assert.equal(dueShort('2027-01-13', today), 'Due today');
  assert.equal(dueShort('2027-01-14', today), 'Due tomorrow');
  assert.equal(dueShort('2027-01-22', today), 'Due Jan 22');
  assert.equal(dueShort('2027-01-12', today), 'Was due Jan 12');
});

test('the to-do list has all open work with a due date, however far away', () => {
  const item = (id: string, done = 0) => ({ id, done, required: 1 });
  const due = { far: '2027-06-01', late: '2027-01-01', finished: '2027-01-14' };
  assert.deepEqual(dated([item('far'), item('late'), item('finished', 1), item('no-date')], due).map((t) => [t.item.id, t.day]), [['late', '2027-01-01'], ['far', '2027-06-01']]);
});

test('Today lists open work from two weeks before, the most urgent first, and late work until it is done', () => {
  const item = (id: string, done = 0) => ({ id, done, required: 1 });
  const items = [item('late'), item('soon'), item('two-weeks'), item('later'), item('finished', 1), item('no-date')];
  const due = { soon: '2027-01-14', late: '2027-01-01', 'two-weeks': '2027-01-27', later: '2027-01-28', finished: '2027-01-14' };
  assert.deepEqual(upcoming(items, due, today).map((t) => [t.item.id, t.day]), [['late', '2027-01-01'], ['soon', '2027-01-14'], ['two-weeks', '2027-01-27']]);
});

test('Today shows a to-do from three days before, and until it is done', () => {
  const todo = (id: string, day: string | null, done = false) => ({ id, day, done });
  const all = [todo('late', '2027-01-10'), todo('in three days', '2027-01-16'), todo('in four days', '2027-01-17'), todo('no date', null), todo('ticked', '2027-01-13', true)];
  assert.deepEqual(closeBy(all, today).map((t) => t.id), ['late', 'in three days']);
});
