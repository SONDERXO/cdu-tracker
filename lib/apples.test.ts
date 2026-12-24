import assert from 'node:assert/strict';
import test from 'node:test';
import { START, step, type Game } from './apples.ts';

const hand = { to: 0.5, push: 0, top: 0.8, reach: 0.05 };
const game = (more: Partial<Game>): Game => ({ ...START, x: 0.5, apples: [], wait: 1e9, ...more });
/** Plays in steps of 1/60 second. */
const run = (g: Game, seconds: number, how = hand, random = () => 0.5) => { for (let i = 0; i < seconds * 60; i++) g = step(g, 1 / 60, how, random); return g; };

test('an apple that touches the horse is caught, front or back, and one beside it is missed', () => {
  for (const [x, caught, over] of [[0.54, 1, false], [0.46, 1, false], [0.58, 0, true]] as const) {
    const g = run(game({ apples: [{ id: 1, x, y: 0.7 }] }), 2);
    assert.deepEqual([g.caught, g.over, g.apples.length], [caught, over, 0], `at ${x}`);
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

const fall = (caught: number) => step(game({ caught, apples: [{ id: 1, x: 0, y: 0 }] }), 0.1, hand).apples[0].y * 10;
test('the apples get faster with every ten caught, and only then', () => {
  assert.equal(fall(9), fall(0));
  for (let n = 10; n <= 200; n += 10) assert.ok(fall(n) > fall(n - 1), `at ${n}`);
  assert.ok(fall(10) > fall(0) * 1.2, 'the first time is easy to notice');
});

test('it is never too fast: whoever always goes to the lowest apple with the keys can catch them all', () => {
  assert.ok(fall(9999) < 0.9, 'an apple is in the air for at least a second');
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let g = START;
  for (let i = 0; i < 60 * 240; i++) {
    const next = g.apples.reduce((a, b) => (b.y > a.y ? b : a), { x: g.x, y: -1 }), away = next.x - g.x;
    g = step(g, 1 / 60, { ...hand, push: Math.abs(away) < 0.03 ? 0 : Math.sign(away), to: g.x, reach: 0.1 }, random);
    assert.ok(!g.over, `lost after ${g.caught}`);
  }
  assert.ok(g.caught > 200);
});

test('apples fall where the horse can reach them', () => {
  for (const r of [0, 1]) { const { x } = step(game({ wait: 0 }), 0.01, hand, () => r).apples[0]; assert.ok(x > 0.03 && x < 0.97); }
});

test('every apple has its own id, and the first miss ends the game', () => {
  let g = START;
  for (let i = 0; !g.over; i++) {
    assert.ok(i < 60 * 10, 'a game left alone is over in ten seconds');
    g = step(g, 1 / 60, { ...hand, to: -1, reach: 0 });
    assert.equal(new Set(g.apples.map((a) => a.id)).size, g.apples.length);
  }
  assert.equal(g.caught, 0);
});
