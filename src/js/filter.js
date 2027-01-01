import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { gsap, reduced } from './gsap.js';

gsap.registerPlugin(ScrollTrigger);

/** Runs a layout change, then lets every card slide from where it was to where it now stands. */
export function rearrange(grid, change) {
  const cards = [...grid.children];
  gsap.killTweensOf(cards, 'x,y,opacity');
  gsap.set(cards, { clearProps: 'transform,opacity' });
  const spot = (card) => (card.hidden ? null : card.getBoundingClientRect());
  const before = cards.map(spot);
  change();
  if (reduced.matches) return ScrollTrigger.refresh();

  const now = cards.map(spot);
  cards.forEach((card, i) => {
    const [a, b] = [before[i], now[i]];
    if (!b) return;
    gsap.from(card, {
      ...(a ? { x: a.right < b.right ? a.left - b.left : a.right - b.right, y: a.top - b.top } : { opacity: 0 }),
      duration: 0.8,
      ease: 'turn',
      clearProps: 'transform,opacity',
    });
  });
  gsap.delayedCall(0.85, () => ScrollTrigger.refresh());
}

/** One category at a time. Counts live in the HTML, next to the names. */
export function initFilter() {
  const work = document.querySelector('[data-work]');
  const grid = work.querySelector('[data-grid]');
  const status = work.querySelector('[data-filter-status]');
  const buttons = [...work.querySelectorAll('[data-filter]')];

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const show = button.dataset.filter;
      if (show === grid.dataset.show) return;
      for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
      rearrange(grid, () => {
        grid.dataset.show = show;
        for (const card of grid.children) {
          card.hidden = show !== 'all' && card.dataset.kind !== show;
        }
      });
      const [name, count] = [...button.children].map((el) => el.textContent);
      status.textContent = `${work.lang === 'ar' ? 'المعروض الآن' : 'Showing'}: ${name} (${count})`;
    });
  }
}
