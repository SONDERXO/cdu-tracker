import assert from 'node:assert/strict';
import test from 'node:test';
import { nextWeek, quickDays, sections, shortDay } from './todo.ts';

const today = '2027-01-13'; // a Wednesday
const todo = (id: string, day: string | null, done = false) => ({ id, day, done });

test('next week starts on Monday', () => {
  assert.equal(nextWeek(today), '2027-01-18');
  assert.equal(nextWeek('2027-01-17'), '2027-01-18', 'on a Sunday it is tomorrow');
  assert.equal(nextWeek('2027-01-18'), '2027-01-25', 'on a Monday it is a week away');
  assert.equal(nextWeek('2026-12-30'), '2027-01-04');
});

test('the quick dates', () => {
  assert.deepEqual(quickDays(today), [['No date', ''], ['Today', '2027-01-13'], ['Tomorrow', '2027-01-14'], ['Next week', '2027-01-18']]);
  assert.equal(shortDay('2027-01-18'), 'Mon, Jan 18');
});

test('the list goes by time, and leaves out empty sections', () => {
  const all = [
    todo('ticked', '2027-01-10', true), todo('no date', null), todo('in three weeks', '2027-02-03'), todo('sunday after', '2027-01-24'), todo('monday', '2027-01-18'),
    todo('sunday', '2027-01-17'), todo('friday', '2027-01-15'), todo('tomorrow', '2027-01-14'), todo('today', '2027-01-13'), todo('yesterday', '2027-01-12'), todo('last year', '2026-12-30'),
  ];
  assert.deepEqual(sections(all, today).map((s) => [s.name, ...s.todos.map((t) => t.id)]), [
    ['Late', 'last year', 'yesterday'], ['Today', 'today'], ['Tomorrow', 'tomorrow'], ['This week', 'friday', 'sunday'], ['Next week', 'monday', 'sunday after'],
    ['Later', 'in three weeks'], ['No date', 'no date'], ['Done', 'ticked'],
  ]);
  assert.deepEqual(sections([todo('a', null)], today).map((s) => s.name), ['No date']);
});

test('a quick date lands in the section with the same name, on every day of the week', () => {
  for (let d = 10; d < 17; d++) {
    const day = `2027-01-${d}`;
    for (const [label, due] of quickDays(day)) {
      const [{ name }] = sections([todo('a', due || null)], day);
      assert.equal(name, label === 'Next week' && due === quickDays(day)[2][1] ? 'Tomorrow' : label, day);
    }
  }
});
