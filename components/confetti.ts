const COLORS = ['--blue', '--navy', '--select', '--field'];
let falling: HTMLElement | null = null;
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Paper falls over the whole screen, then cleans up after itself. Nothing moves when the visitor's device asks for less motion. */
export function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (falling) { falling.hidePopover(); falling.showPopover(); return; } // back on top, over a dialog that just opened
  const layer = falling = document.createElement('div');
  layer.popover = 'manual';
  layer.dataset.confetti = '';
  layer.ariaHidden = 'true';
  layer.style.cssText = 'position: fixed; inset: 0; width: 100%; height: 100%; margin: 0; padding: 0; border: 0; background: none; overflow: hidden; pointer-events: none';
  document.documentElement.append(layer);
  layer.showPopover(); // in the top layer, over any dialog, and outside the body, so --zoom does not shrink the fall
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
  Promise.allSettled(falls).then(() => { layer.remove(); falling = null; });
}
