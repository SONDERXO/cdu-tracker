import assert from 'node:assert/strict';
import test from 'node:test';
import { changes, headline, hours, month, needs, nextDuty, quick, shift, soon, withShift, type Area, type Shift } from './duty.ts';

const today = '2027-01-13'; // a Wednesday
const at = (area: Area, shift: Shift | null = null) => ({ area, shift });

test('a month knows its name, its days and where it starts', () => {
  const jan = month('2027-01');
  assert.equal(jan.name, 'January 2027');
  assert.equal(jan.blanks, 5);
  assert.equal(jan.days.length, 31);
  assert.equal(jan.days[0], '2027-01-01');
  assert.equal(month('2028-02').days.length, 29);
  assert.equal(shift('2027-01', -1), '2026-12');
  assert.equal(shift('2026-12', 1), '2027-01');
});

test('the next duty is today or later', () => {
  const plan = { '2027-01-22': at('DR'), '2027-01-12': at('OR'), '2027-01-15': at('OR') };
  assert.equal(nextDuty(plan, today), '2027-01-15');
  assert.equal(nextDuty({ '2027-01-13': at('OR') }, today), '2027-01-13');
  assert.equal(nextDuty({ '2027-01-12': at('OR') }, today), undefined);
});

test('the big line says where and when', () => {
  assert.equal(headline('OR', '2027-01-13', today), 'Operating Room today');
  assert.equal(headline('OR', '2027-01-14', today), 'Operating Room tomorrow');
  assert.equal(headline('OR', '2027-01-15', today), 'Operating Room on Friday');
  assert.equal(headline('DR', '2027-01-19', today), 'Delivery Room on Tuesday');
  assert.equal(headline('DR', '2027-01-20', today), 'Delivery Room on January 20');
});

test('a shift has its short name and its hours', () => {
  assert.equal(withShift('Operating Room today', 'Morning'), 'Operating Room today, AM\u00a0shift');
  assert.equal(withShift('Operating Room today', 'Afternoon'), 'Operating Room today, PM\u00a0shift');
  assert.equal(withShift('Operating Room today', 'Night'), 'Operating Room today, night\u00a0shift');
  assert.equal(withShift('Operating Room today', null), 'Operating Room today');
  assert.deepEqual((['Morning', 'Afternoon', 'Night'] as const).map((s) => hours(s).replaceAll('\u00a0', ' ')), ['6:00 AM to 2:00 PM', '2:00 PM to 10:00 PM', '10:00 PM to 6:00 AM']);
});

test('a duty lists only what is still open there', () => {
  const item = (id: string, done: number, required = 3) => ({ id, name: id, done, required });
  assert.deepEqual(needs('OR', [item('ms-or-minor', 0), item('prc-or-major', 1), item('prc-or-circulating', 3), item('prc-dr-handled', 0)]),
    [{ id: 'prc-or-major', name: 'prc-or-major', n: 2 }, { id: 'ms-or-minor', name: 'ms-or-minor', n: 3 }]);
});

test('only changed days are saved', () => {
  assert.deepEqual(changes({ a: at('OR'), b: at('OR'), c: at('DR'), e: at('OR', 'Night') }, { a: at('OR'), b: at('DR', 'Night'), d: at('CHN'), e: at('OR', 'Morning') }),
    { set: [{ day: 'b', area: 'DR', shift: 'Night' }, { day: 'd', area: 'CHN', shift: null }, { day: 'e', area: 'OR', shift: 'Morning' }], drop: ['c'] });
});

test('Today shows duty from the day before, and says the same place only once', () => {
  assert.deepEqual(soon({ '2027-01-12': at('OR'), '2027-01-15': at('OR') }, today), []);
  assert.deepEqual(soon({ '2027-01-14': at('DR') }, today), ['2027-01-14']);
  assert.deepEqual(soon({ '2027-01-13': at('OR'), '2027-01-14': at('DR') }, today), ['2027-01-13', '2027-01-14']);
  assert.deepEqual(soon({ '2027-01-13': at('OR'), '2027-01-14': at('OR') }, today), ['2027-01-13']);
  assert.deepEqual(soon({ '2027-01-13': at('OR', 'Night'), '2027-01-14': at('OR', 'Morning') }, today), ['2027-01-13', '2027-01-14'], 'another shift is worth saying');
  assert.deepEqual(soon({ '2027-02-01': at('OR') }, '2027-01-31'), ['2027-02-01']);
});

test('the log form starts with what is still open at the duty of today or last night', () => {
  const item = (id: string, done = 0) => ({ id, name: id, done, required: 3 });
  const usual = ['prc-dr-assisted', 'prc-dr-handled', 'prc-dr-cord-care', 'prc-or-major', 'prc-or-circulating'];
  const items = [...usual.map((id) => item(id)), item('ms-or-minor'), item('chn-wound')];
  assert.deepEqual(quick(items, {}, today), { ids: usual, area: undefined });
  assert.deepEqual(quick(items, { [today]: at('OR') }, today), { ids: ['prc-or-major', 'prc-or-circulating', 'ms-or-minor', 'prc-dr-assisted', 'prc-dr-handled'], area: 'OR' });
  assert.equal(quick(items, { '2027-01-12': at('CHN') }, today).ids[0], 'chn-wound', 'a night duty is logged the next morning');
  assert.equal(quick(items, { '2027-01-12': at('CHN'), [today]: at('OR') }, today).area, 'OR');
  assert.deepEqual(quick(items, { [today]: at('MS') }, today), { ids: usual, area: undefined }, 'readings are not logged here');
  const full = items.map((r) => (r.id === 'prc-or-major' ? item(r.id, 3) : r));
  assert.deepEqual(quick(full, { [today]: at('OR') }, today).ids.slice(0, 2), ['prc-or-circulating', 'ms-or-minor']);
});
