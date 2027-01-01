import { ScrollTrigger } from 'gsap/ScrollTrigger';

/** Gone while reading down, back on the first scroll up. */
export function initHeader() {
  const top = document.querySelector('[data-top]');
  const hero = document.querySelector('[data-hero]');

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate({ direction }) {
      const pastHero = scrollY > hero.offsetHeight - 80;
      top.classList.toggle('is-stuck', pastHero);
      top.classList.toggle('is-away', direction === 1 && scrollY > 120);
    },
  });
  top.addEventListener('focusin', () => top.classList.remove('is-away'));
  return top;
}

export function initNavigation() {
  const top = initHeader();

  for (const link of top.querySelectorAll('.top__nav a')) {
    ScrollTrigger.create({
      trigger: link.hash,
      start: 'top 45%',
      end: 'bottom 45%',
      onToggle({ isActive }) {
        if (isActive) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      },
    });
  }
}
