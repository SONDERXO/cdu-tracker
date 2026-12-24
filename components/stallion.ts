/** What each marked part of `Stallion` (icon.tsx) does. All of them rest at both ends, so the logo never changes. */
type Moves = Record<string, Keyframe[]>;
const MOUTH_SHUT = { opacity: 0, easing: 'step-end' };

const HAPPY: Moves = {
  bust: [{}, { transform: 'rotate(3deg)', offset: 0.07 }, { transform: 'translateY(-2px) rotate(-9deg)', offset: 0.2 }, { transform: 'rotate(3deg)', offset: 0.33 }, { transform: 'translateY(-2px) rotate(-8deg)', offset: 0.47 }, { transform: 'rotate(1deg)', offset: 0.62 }, { transform: 'none', offset: 0.72 }, {}],
  ear: [{}, { transform: 'rotate(-17deg)', offset: 0.1 }, { transform: 'rotate(5deg)', offset: 0.22 }, { transform: 'rotate(-13deg)', offset: 0.35 }, { transform: 'rotate(5deg)', offset: 0.5 }, { transform: 'none', offset: 0.7 }, {}],
  smile: [{ opacity: 0 }, { opacity: 1, offset: 0.03 }, { opacity: 1, offset: 0.97 }, { opacity: 0 }],
};
const NEIGH: Moves = {
  bust: [{}, { transform: 'rotate(3deg)', offset: 0.1 }, { transform: 'rotate(-11deg)', offset: 0.28 }, { transform: 'rotate(-9deg)', offset: 0.36 }, { transform: 'rotate(-12deg)', offset: 0.44 }, { transform: 'rotate(-9deg)', offset: 0.52 }, { transform: 'rotate(-11.5deg)', offset: 0.6 }, { transform: 'rotate(-10deg)', offset: 0.68 }, { transform: 'rotate(1.5deg)', offset: 0.88 }, {}],
  ear: [{}, { transform: 'rotate(-20deg)', offset: 0.28 }, { transform: 'rotate(-20deg)', offset: 0.68 }, {}],
  mouth: [MOUTH_SHUT, { opacity: 1, offset: 0.14, easing: 'step-end' }, { ...MOUTH_SHUT, offset: 0.8 }, MOUTH_SHUT],
  jaw: [{}, { transform: 'none', offset: 0.14 }, { transform: 'rotate(17deg)', offset: 0.28 }, { transform: 'rotate(11deg)', offset: 0.36 }, { transform: 'rotate(18deg)', offset: 0.44 }, { transform: 'rotate(11deg)', offset: 0.52 }, { transform: 'rotate(17deg)', offset: 0.6 }, { transform: 'none', offset: 0.8 }, {}],
};
const STAMP: Moves = {
  bust: [{}, { transform: 'rotate(-12deg)', offset: 0.2 }, { transform: 'rotate(-12deg)', offset: 0.32 }, { transform: 'rotate(-8deg)', offset: 0.38 }, { transform: 'rotate(-12deg)', offset: 0.54 }, { transform: 'rotate(-8deg)', offset: 0.6 }, { transform: 'rotate(-9deg)', offset: 0.76 }, {}],
  leg: [{}, { transform: 'translateY(30px)', offset: 0.08 }, { transform: 'none', offset: 0.24 }, { transform: 'none', offset: 0.32, easing: 'ease-in' }, { transform: 'translateY(3px)', offset: 0.38 }, { transform: 'none', offset: 0.52, easing: 'ease-in' }, { transform: 'translateY(3px)', offset: 0.6 }, { transform: 'translateY(3px)', offset: 0.76 }, {}],
  shin: [{ transform: 'rotate(24deg)' }, { transform: 'rotate(24deg)', offset: 0.32, easing: 'ease-in' }, { transform: 'none', offset: 0.38 }, { transform: 'rotate(24deg)', offset: 0.52, easing: 'ease-in' }, { transform: 'none', offset: 0.6 }, { transform: 'none' }],
};

/** The big stallion on a laptop, the one in the header on a phone. */
const seen = () => [...document.querySelectorAll('[data-stallion]')].filter((e) => e.getClientRects().length).at(-1);

function play(moves: Moves, duration: number) {
  const stallion = seen();
  if (!stallion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const a of stallion.getAnimations({ subtree: true })) a.cancel();
  for (const [part, frames] of Object.entries(moves)) stallion.querySelector(`[data-${part}]`)?.animate(frames.map((f) => ({ easing: 'ease-in-out', ...f })), duration);
}

/** Something is done or signed: it tosses its head twice and smiles. */
export const happy = () => play(HAPPY, 1900);

/** Every minute it neighs or stamps its hoof, in turn and without sound. Not in a hidden tab, and never in the middle of being happy. */
export function everyMinute() {
  let neighs = false;
  const timer = setInterval(() => {
    if (document.hidden || seen()?.getAnimations({ subtree: true }).length) return;
    neighs = !neighs;
    if (neighs) play(NEIGH, 1700); else play(STAMP, 1900);
  }, 60_000);
  return () => clearInterval(timer);
}
