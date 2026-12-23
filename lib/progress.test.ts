import assert from 'node:assert/strict';
import test from 'node:test';
import { countDone, lastUsed, left, percent, stateOf, type Entry } from './progress.ts';

const entry = (more: Partial<Entry> = {}): Entry => ({ id: '1', requirement_id: 'x', student_id: 's', status: 'submitted', occurred_at: null, signed_at: null, fields: {}, review_comment: null, created_at: '', ...more });
const delivery = { date_field: 'deliveryDateTime', unit: 'case' as const }, wound = { date_field: 'datePerformed', unit: 'case' as const };
const load = { date_field: null, unit: 'caseLoad' as const };

test('a delivery counts once it is signed, other cases count at once', () => {
  assert.equal(stateOf(entry(), delivery), 'unsigned');
  assert.equal(stateOf(entry({ signed_at: '2026-01-05' }), delivery), 'logged');
  assert.equal(countDone(delivery, [entry(), entry({ signed_at: '2026-01-05' })]), 1);
  assert.equal(countDone(wound, [entry()]), 1);
});

test('drafts and returned entries do not count, verified ones do', () => {
  assert.equal(countDone(wound, [entry({ status: 'draft' }), entry({ status: 'returned' }), entry({ status: 'verified' })]), 1);
});

test('two case loads of one type count once', () => {
  assert.equal(countDone(load, ['Morbid', 'Morbid', 'Antepartum'].map((caseLoadType) => entry({ fields: { caseLoadType } }))), 2);
});

test('the worked example of the brief gives 46%, and extra cases never push it past 100%', () => {
  const rows = [3, 1, 2, 0, 1].map((done) => ({ done, required: 3 }));
  assert.equal(percent(rows), 46);
  assert.equal(rows.reduce((n, r) => n + left(r), 0), 8);
  assert.equal(percent([{ done: 5, required: 3 }]), 100);
  assert.equal(left({ done: 5, required: 3 }), 0);
  assert.equal(percent([3, 3, 3].map((done) => ({ done, required: 3 }))), 100);
  assert.equal(percent([]), 0);
});

test('the form starts with the newest hospital, nurse and teacher, and never with a patient or an operation', () => {
  const used = lastUsed([
    entry({ created_at: '2026-01-01', fields: { agency: 'Old', clinicalTeacher: 'D. Ramos', motherInitials: 'M.S.', operationPerformed: 'Hernia repair' } }),
    entry({ created_at: '2026-01-03', fields: { agency: 'New' } }),
    entry({ created_at: '2026-01-02', fields: { agency: 'Old', nurseOnDuty: 'R. Cortez, RN' } }),
  ]);
  assert.deepEqual(used, { agency: ['New', 'Old'], nurseOnDuty: ['R. Cortez, RN'], clinicalTeacher: ['D. Ramos'] });
});
