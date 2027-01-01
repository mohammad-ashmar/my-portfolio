import { gsap } from './gsap.js';
import { initMenu } from './menu.js';

initMenu();

/** Screens below the first one wipe in from the side they stand on. */
function shots() {
  for (const shot of document.querySelectorAll('[data-wipe-shot]')) {
    const fromLeft = shot.closest('.side--staff');
    gsap.fromTo(
      shot,
      { clipPath: fromLeft ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 1.3,
        ease: 'turn',
        clearProps: 'clipPath',
        scrollTrigger: { trigger: shot, start: 'top 78%', once: true },
      },
    );
  }
}

// Everything that depends on scrolling arrives after the first screen.
Promise.all([import('./motion.js'), import('./navigation.js')]).then(
  ([{ MOVES, headings, depth, signature }, { initHeader }]) => {
    const mm = gsap.matchMedia();
    mm.add(MOVES, headings);
    mm.add(MOVES, shots);
    mm.add(MOVES, signature);
    mm.add(`${MOVES} and (min-width: 60rem)`, depth);
    initHeader();
  },
);
