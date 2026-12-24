import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { guide, TASKS, type Task } from './tour.ts';

const done = (...tasks: Task[]) => Object.fromEntries(TASKS.map((t) => [t, tasks.includes(t)])) as Record<Task, boolean>;
const free = { listed: false, planning: false };

test('the tour asks for one press after the other, up to the last one', () => {
  const steps = [
    guide(done(), '/cases', free), guide(done(), '/log', free),
    guide(done('log'), '/cases', free), guide(done('log'), '/', free),
    guide(done('log', 'sign'), '/', free), guide(done('log', 'sign'), '/todo', free), guide(done('log', 'sign'), '/todo', { ...free, listed: true }),
    guide(done('log', 'sign', 'todo'), '/todo', free), guide(done('log', 'sign', 'todo'), '/duty', free), guide(done('log', 'sign', 'todo'), '/duty', { ...free, planning: true }),
    guide(done(...TASKS), '/duty', free),
  ];
  assert.deepEqual(steps.map((s) => s.press), ['log', 'save', 'today', 'sign', 'todo', 'idea', 'tick', 'duty', 'plan', 'save', 'finish']);
  assert.equal(new Set(steps.map((s) => s.line)).size, steps.length, 'each step has its own big line');
});

test('on another screen the big line says what that screen is for, and the next press stays the same', () => {
  assert.deepEqual(guide(done('log'), '/duty', free), { ...guide(done('log'), '/cases', free), line: 'Duty is your calendar.' });
  assert.equal(guide(done('todo', 'duty'), '/cases', free).press, 'log', 'what was skipped comes back');
  assert.equal(guide(done('log', 'todo'), '/', free).press, 'sign', 'and so does what was undone');
});

test('the screens of the tour save only through useActions, so practice never reaches the database', () => {
  for (const file of ['log/log', 'shared/tasks', 'todos/todos', 'duty/duty', 'cases/prc', 'cases/cases', 'shared/nav']) assert.ok(!readFileSync(`components/${file}.tsx`, 'utf8').includes('@/app/actions'), file);
});
