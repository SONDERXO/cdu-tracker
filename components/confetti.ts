const COLORS = ['--blue', '--navy', '--select', '--field'];
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Paper falls over the whole screen, then cleans up after itself, and the stallion flicks its ear. Nothing moves when the visitor's device asks for less motion. */
export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // On a laptop that is the big stallion, on a phone the one in the header.
  const ear = [...document.querySelectorAll('[data-ear]')].filter((e) => e.getClientRects().length).at(-1);
  ear?.animate([{}, { transform: 'rotate(-17deg)', offset: 0.2 }, { transform: 'rotate(3deg)', offset: 0.42 }, { transform: 'rotate(-13deg)', offset: 0.62 }, {}], { duration: 620, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
  const layer = document.createElement('div');
  layer.dataset.confetti = '';
  layer.ariaHidden = 'true';
  layer.style.cssText = 'position: fixed; inset: 0; z-index: 2; overflow: hidden; pointer-events: none';
  document.documentElement.append(layer); // outside the body, so --zoom does not shrink the fall
  const falls = Array.from({ length: 120 }, (_, i) => {
    const paper = document.createElement('span'), width = between(7, 12);
    paper.style.cssText = `position: absolute; top: -24px; left: ${between(0, 100)}%; width: ${width}px; height: ${width * between(1, 1.8)}px; border-radius: 2px; background: var(${COLORS[i % COLORS.length]})`;
    layer.append(paper);
    const drift = between(-90, 90), turn = between(-3, 3);
    return paper.animate([
      { transform: 'none' },
      { transform: `translate(${drift}px, ${innerHeight + 48}px) rotate(${turn}turn) rotateX(${turn * 2}turn)` },
    ], { duration: between(1800, 3200), delay: between(0, 600), easing: 'cubic-bezier(0.3, 0.2, 0.7, 0.9)', fill: 'both' }).finished;
  });
  Promise.allSettled(falls).then(() => layer.remove());
}
