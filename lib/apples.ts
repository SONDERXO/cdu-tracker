// The small game on an empty Today screen: catch the apples. Places are parts of the field, so 0 is its left or top, and 1 its right or bottom.
export type Game = { x: number; apples: { id: number; x: number; y: number }[]; made: number; wait: number; time: number; caught: number; missed: number };
/** Where the student wants the mouth (`to`, or `push` -1 and 1 for the keys), how high it is, and how far beside it still counts. */
export type Hand = { to: number; push: number; mouth: number; reach: number };

export const MISSES = 3;
/** What stands still before the game is also its first moment. */
export const START: Game = { x: 0.84, apples: [{ id: 1, x: 0.86, y: 0.5 }, { id: 2, x: 0.68, y: 0.22 }, { id: 3, x: 0.93, y: 0.1 }], made: 3, wait: 1.4, time: 0, caught: 0, missed: 0 };

export function step(g: Game, dt: number, { to, push, mouth, reach }: Hand, random = Math.random): Game {
  const time = g.time + dt, hurry = Math.min(time / 60, 1); // at its fastest after a minute
  const x = Math.min(1, Math.max(0, push ? g.x + push * dt * 1.3 : g.x + (to - g.x) * (1 - Math.exp(-dt * 16))));
  let { made, caught, missed } = g, wait = g.wait - dt;
  const apples = g.apples.flatMap((a) => {
    const y = a.y + dt * (0.27 + 0.4 * hurry);
    if (y >= mouth && a.y < mouth + 0.05 && Math.abs(a.x - x) <= reach) { caught++; return []; }
    if (y > 1.1) { missed++; return []; }
    return { ...a, y };
  });
  if (wait <= 0) { apples.push({ id: ++made, x: 0.07 + random() * 0.86, y: -0.1 }); wait += 1.5 - 0.85 * hurry; }
  return { x, apples, made, wait, time, caught, missed };
}
