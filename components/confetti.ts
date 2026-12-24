import { happy } from './stallion';

const COLORS = ['--blue', '--navy', '--select', '--field'];
const HEART = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 21.5C5 16 1.5 12 1.5 7.8A5.6 5.6 0 0 1 12 5a5.6 5.6 0 0 1 10.5 2.8C22.5 12 19 16 12 21.5z'/%3E%3C/svg%3E") center / contain no-repeat`;
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Paper falls over the whole screen, then cleans up after itself, and the stallion is happy. Nothing moves when the visitor's device asks for less motion. */
export function confetti(text = '') {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  happy();
  const hearts = text.toLowerCase().split(/\W+/).some((word) => atob('ZW1tYW4gZW1tYW51ZWwgYXJhbmFz').split(' ').includes(word)); // a small secret, not spelled out because this code is public
  const layer = document.createElement('div');
  layer.dataset.confetti = '';
  layer.ariaHidden = 'true';
  layer.style.cssText = 'position: fixed; inset: 0; z-index: 2; overflow: hidden; pointer-events: none';
  document.documentElement.append(layer); // outside the body, so --zoom does not shrink the fall
  const falls = Array.from({ length: hearts ? 60 : 120 }, (_, i) => {
    const paper = document.createElement('span'), width = hearts ? between(18, 32) : between(7, 12);
    paper.style.cssText = `position: absolute; top: -32px; left: ${between(0, 100)}%; width: ${width}px; height: ${hearts ? width : width * between(1, 1.8)}px; border-radius: 2px; background: var(${COLORS[i % COLORS.length]})`;
    if (hearts) paper.style.mask = HEART;
    layer.append(paper);
    const drift = between(-90, 90), turn = hearts ? between(-0.1, 0.1) : between(-3, 3);
    return paper.animate([
      { transform: 'none' },
      { transform: `translate(${drift}px, ${innerHeight + 48}px) rotate(${turn}turn) rotateX(${turn * 2}turn)` },
    ], { duration: between(1800, 3200), delay: between(0, 600), easing: 'cubic-bezier(0.3, 0.2, 0.7, 0.9)', fill: 'both' }).finished;
  });
  Promise.allSettled(falls).then(() => layer.remove());
}
