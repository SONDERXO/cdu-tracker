/** What each marked part of `Stallion` (icon.tsx) does. All of them rest at both ends, so the logo never changes. */
type Moves = Record<string, Keyframe[]>;

const HAPPY: Moves = {
  bust: [{}, { transform: 'rotate(3deg)', offset: 0.07 }, { transform: 'translateY(-2px) rotate(-9deg)', offset: 0.2 }, { transform: 'rotate(3deg)', offset: 0.33 }, { transform: 'translateY(-2px) rotate(-8deg)', offset: 0.47 }, { transform: 'rotate(1deg)', offset: 0.62 }, { transform: 'none', offset: 0.72 }, {}],
  ear: [{}, { transform: 'rotate(-17deg)', offset: 0.1 }, { transform: 'rotate(5deg)', offset: 0.22 }, { transform: 'rotate(-13deg)', offset: 0.35 }, { transform: 'rotate(5deg)', offset: 0.5 }, { transform: 'none', offset: 0.7 }, {}],
  smile: [{ opacity: 0 }, { opacity: 1, offset: 0.03 }, { opacity: 1, offset: 0.97 }, { opacity: 0 }],
};
const NEIGH: Moves = {
  bust: [{}, { transform: 'rotate(2deg)', offset: 0.14 }, { transform: 'rotate(-9deg)', offset: 0.4 }, { transform: 'rotate(-8deg)', offset: 0.48 }, { transform: 'rotate(-9deg)', offset: 0.56 }, { transform: 'rotate(-8deg)', offset: 0.64 }, { transform: 'rotate(0.5deg)', offset: 0.9 }, {}],
  ear: [{}, { transform: 'none', offset: 0.3 }, { transform: 'rotate(-14deg)', offset: 0.42 }, { transform: 'rotate(2deg)', offset: 0.54 }, { transform: 'none', offset: 0.64 }, {}],
};

const NIBBLE: Moves = {
  bust: [{}, { transform: 'rotate(5deg)', offset: 0.3 }, { transform: 'rotate(-3deg)', offset: 0.65 }, {}],
  smile: [{ opacity: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.95 }, { opacity: 0 }],
};

/** The one in the menu: the big stallion on a laptop, the one in the header on a phone. */
const seen = () => [...document.querySelectorAll('header [data-stallion]')].filter((e) => e.getClientRects().length).at(-1);

function play(moves: Moves, duration: number, stallion = seen()) {
  if (!stallion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  for (const a of stallion.getAnimations({ subtree: true })) a.cancel();
  for (const [part, frames] of Object.entries(moves)) stallion.querySelector(`[data-${part}]`)?.animate(frames.map((f) => ({ easing: 'ease-in-out', ...f })), duration);
}

/** Something is done or signed: it tosses its head twice and smiles. */
export const happy = () => play(HAPPY, 1900);

/** It gets an apple (apples.tsx). */
export const nibble = (stallion: Element) => play(NIBBLE, 600, stallion);

/** Every 40 seconds it neighs, without sound. Not in a hidden tab, and never in the middle of being happy. */
export function neighNowAndThen() {
  const timer = setInterval(() => {
    if (!document.hidden && !seen()?.getAnimations({ subtree: true }).length) play(NEIGH, 1900);
  }, 40_000);
  return () => clearInterval(timer);
}
