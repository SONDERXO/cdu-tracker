// The apple game (`/play`). Places are parts of the field, so 0 is its left or top, and 1 its right or bottom.
/** `x` is the middle of the horse, `speed` how fast it goes, `way` where it looks (-1 is left), and `from` how far beside it the last apple was caught. */
export type Game = { x: number; speed: number; way: 1 | -1; from: number; apples: { id: number; x: number; y: number }[]; made: number; wait: number; caught: number; over: boolean };
/** Where the student wants the horse (`to`, or `push` -1 and 1 for the keys), how high its back is, and how far beside its middle still counts. */
export type Hand = { to: number; push: number; top: number; reach: number };

/** How much of the field an apple falls in a second. Every ten caught it goes up, by less each time, and never past 0.8: hard, but a quick student can still get there. */
const fall = (caught: number) => 0.8 - 0.45 * 0.8 ** Math.floor(caught / 10);
/** What stands still before the game is also its first moment. The first apple falls on the horse by itself, so it shows how it works. */
export const START: Game = { x: 0.5, speed: 0, way: 1, from: 0, apples: [{ id: 1, x: 0.5, y: 0.58 }], made: 1, wait: 0.2, caught: 0, over: false };

/** One moment further. The horse has one life, so the first apple on the ground ends the game. */
export function step(g: Game, dt: number, { to, push, top, reach }: Hand, random = Math.random): Game {
  const pace = fall(g.caught);
  const x = Math.min(1, Math.max(0, push ? g.x + push * dt * 1.4 : g.x + (to - g.x) * (1 - Math.exp(-dt * 16))));
  const speed = dt > 0 ? g.speed + ((x - g.x) / dt - g.speed) * (1 - Math.exp(-dt * 14)) : g.speed;
  const way = Math.abs(speed) < 0.12 ? g.way : speed > 0 ? 1 : -1;
  let { made, caught, over, from } = g, wait = g.wait - dt;
  const apples = g.apples.flatMap((a) => {
    const y = a.y + dt * pace;
    if (y >= top && a.y < top + 0.06 && Math.abs(a.x - x) <= reach) { caught++; from = a.x - x; return []; }
    if (y > 1.1) { over = true; return []; }
    return { ...a, y };
  });
  if (wait <= 0) { apples.push({ id: ++made, x: 0.08 + random() * 0.84, y: -0.1 }); wait += 0.45 / pace; }
  return { x, speed, way, from, apples, made, wait, caught, over };
}
