import assert from 'node:assert/strict';
import test from 'node:test';
import { MISSES, START, step, type Game } from './apples.ts';

const hand = { to: 0.5, push: 0, top: 0.8, reach: 0.05 };
const game = (more: Partial<Game>): Game => ({ ...START, x: 0.5, apples: [], wait: 1e9, ...more });
/** Plays in steps of 1/60 second. */
const run = (g: Game, seconds: number, how = hand, random = () => 0.5) => { for (let i = 0; i < seconds * 60; i++) g = step(g, 1 / 60, how, random); return g; };

test('an apple that touches the horse is caught, front or back, and one beside it is missed', () => {
  for (const [x, caught, missed] of [[0.54, 1, 0], [0.46, 1, 0], [0.58, 0, 1]]) {
    const g = run(game({ apples: [{ id: 1, x, y: 0.7 }] }), 2);
    assert.deepEqual([g.caught, g.missed, g.apples.length], [caught, missed, 0], `at ${x}`);
  }
});

test('a slow screen does not let an apple fall through the horse', () => {
  const g = step(game({ apples: [{ id: 1, x: 0.52, y: 0.79 }] }), 0.5, hand);
  assert.equal(g.caught, 1);
  assert.ok(Math.abs(g.from - 0.02) < 1e-9, 'and it knows where it came from');
});

test('the horse follows the pointer and the keys, and stays in the field', () => {
  assert.ok(Math.abs(run(game({}), 1, { ...hand, to: 0.2 }).x - 0.2) < 0.01);
  assert.ok(run(game({}), 0.2, { ...hand, push: -1 }).x < 0.5);
  assert.equal(run(game({}), 5, { ...hand, push: 1 }).x, 1);
  assert.equal(run(game({}), 5, { ...hand, to: -3 }).x, 0);
});

test('it looks where it goes, keeps looking there when it stands still, and does not turn for a trembling hand', () => {
  const left = run(game({}), 0.2, { ...hand, push: -1 });
  assert.equal(left.way, -1);
  const still = run(left, 1, { ...hand, to: left.x });
  assert.equal(still.way, -1);
  assert.ok(Math.abs(still.speed) < 0.01);
  let g = game({});
  for (let i = 0; i < 60; i++) { g = step(g, 1 / 60, { ...hand, to: 0.5 + (i % 2 ? 0.004 : -0.004) }); assert.equal(g.way, 1); }
});

test('apples keep coming, faster and faster, where the horse can reach them', () => {
  assert.ok(run(game({ wait: 0 }), 10, { ...hand, reach: 9 }).caught > 3);
  const falls = (time: number) => step(game({ time, apples: [{ id: 1, x: 0, y: 0 }] }), 0.1, hand).apples[0].y;
  assert.ok(falls(60) > falls(0) * 1.5);
  assert.ok(falls(180) > falls(60) * 1.5, 'without end, so every round ends');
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
