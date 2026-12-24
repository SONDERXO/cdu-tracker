// The apple game (`/play`, and an empty Today). Places are parts of the field, so 0 is its left or top, and 1 its right or bottom.
/** `x` is the middle of the horse, `speed` how fast it goes, `way` where it looks (-1 is left), and `from` how far beside it the last apple was caught. */
export type Game = { x: number; speed: number; way: 1 | -1; from: number; apples: { id: number; x: number; y: number }[]; made: number; wait: number; time: number; caught: number; missed: number };
/** Where the student wants the horse (`to`, or `push` -1 and 1 for the keys), how high its back is, and how far beside its middle still counts. */
export type Hand = { to: number; push: number; top: number; reach: number };

export const MISSES = 3;
/** What stands still before the game is also its first moment. The first apple falls on the horse by itself, so it shows how it works. */
export const START: Game = { x: 0.5, speed: 0, way: 1, from: 0, apples: [{ id: 1, x: 0.5, y: 0.58 }], made: 1, wait: 0.2, time: 0, caught: 0, missed: 0 };

export function step(g: Game, dt: number, { to, push, top, reach }: Hand, random = Math.random): Game {
  const time = g.time + dt, hurry = time / 60;
  const x = Math.min(1, Math.max(0, push ? g.x + push * dt * 1.4 : g.x + (to - g.x) * (1 - Math.exp(-dt * 16))));
  const speed = dt > 0 ? g.speed + ((x - g.x) / dt - g.speed) * (1 - Math.exp(-dt * 14)) : g.speed;
  const way = Math.abs(speed) < 0.12 ? g.way : speed > 0 ? 1 : -1;
  let { made, caught, missed, from } = g, wait = g.wait - dt;
  const apples = g.apples.flatMap((a) => {
    const y = a.y + dt * (0.27 + 0.4 * hurry);
    if (y >= top && a.y < top + 0.06 && Math.abs(a.x - x) <= reach) { caught++; from = a.x - x; return []; }
    if (y > 1.1) { missed++; return []; }
    return { ...a, y };
  });
  if (wait <= 0) { apples.push({ id: ++made, x: 0.08 + random() * 0.84, y: -0.1 }); wait += 1.5 / (1 + 1.3 * hurry); }
  return { x, speed, way, from, apples, made, wait, time, caught, missed };
}
