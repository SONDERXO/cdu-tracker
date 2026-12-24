import assert from 'node:assert/strict';
import test from 'node:test';
import { MISSES, START, step, type Game } from './apples.ts';

const hand = { to: 0.5, push: 0, mouth: 0.9, reach: 0.05 };
const game = (more: Partial<Game>): Game => ({ ...START, x: 0.5, apples: [], wait: 99, ...more });
/** Plays in steps of 1/60 second. */
const run = (g: Game, seconds: number, how = hand, random = () => 0.5) => { for (let i = 0; i < seconds * 60; i++) g = step(g, 1 / 60, how, random); return g; };

test('an apple that reaches the mouth is caught, one beside it is missed', () => {
  const near = run(game({ apples: [{ id: 1, x: 0.54, y: 0.8 }] }), 1);
  assert.deepEqual([near.caught, near.missed, near.apples.length], [1, 0, 0]);
  const far = run(game({ apples: [{ id: 1, x: 0.58, y: 0.8 }] }), 2);
  assert.deepEqual([far.caught, far.missed, far.apples.length], [0, 1, 0]);
});

test('a slow screen does not let an apple fall through the mouth', () => {
  assert.equal(step(game({ apples: [{ id: 1, x: 0.5, y: 0.89 }] }), 0.5, hand).caught, 1);
});

test('the stallion follows the pointer and the keys, and stays in the field', () => {
  assert.ok(Math.abs(run(game({}), 1, { ...hand, to: 0.2 }).x - 0.2) < 0.01);
  assert.ok(run(game({}), 0.2, { ...hand, push: -1 }).x < 0.5);
  assert.equal(run(game({}), 5, { ...hand, push: 1 }).x, 1);
  assert.equal(run(game({}), 5, { ...hand, to: -3 }).x >= 0, true);
});

test('apples keep coming, faster and faster, where the stallion can reach them', () => {
  const g = run(game({ wait: 0 }), 10, { ...hand, reach: 9 });
  assert.ok(g.caught > 3);
  const falls = (time: number) => step(game({ time, apples: [{ id: 1, x: 0, y: 0 }] }), 0.1, hand).apples[0].y;
  assert.ok(falls(60) > falls(0) * 1.5);
  assert.equal(falls(60), falls(600), 'but not without end');
  for (const r of [0, 1]) { const { x } = step(game({ wait: 0 }), 0.01, hand, () => r).apples[0]; assert.ok(x > 0.03 && x < 0.97); }
});

test('every apple has its own id, and a game left alone ends', () => {
  let g = START;
  for (let i = 0; g.missed < MISSES; i++) {
    assert.ok(i < 60 * 30, 'over within half a minute');
    g = step(g, 1 / 60, { ...hand, to: -1, reach: 0 });
    assert.equal(new Set(g.apples.map((a) => a.id)).size, g.apples.length);
  }
  assert.equal(g.caught, 0);
});
