import { gsap, reduced } from './gsap.js';

export function initMenu() {
  // <dialog> brings the focus trap, Escape and focus return with it.
  const menu = document.querySelector('[data-menu]');
  document.querySelector('[data-menu-open]').addEventListener('click', () => {
    menu.showModal();
    document.documentElement.style.overflow = 'hidden';
    if (reduced.matches) return;
    gsap.fromTo(
      '.menu__nav span',
      { xPercent: (i) => (i % 2 ? 105 : -105) },
      { xPercent: 0, stagger: 0.06, delay: 0.12, overwrite: true },
    );
  });
  menu.addEventListener('close', () => {
    document.documentElement.style.overflow = '';
  });
  menu.addEventListener('click', ({ target }) => {
    if (!target.closest('a, [data-menu-close]')) return;
    document.documentElement.style.overflow = '';
    menu.close();
  });
  matchMedia('(min-width: 48rem)').addEventListener('change', () => menu.open && menu.close());
}
