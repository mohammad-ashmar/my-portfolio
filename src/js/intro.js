import { gsap, reduced } from './gsap.js';

/** The stylesheet sweeps the ink in; here the language line draws itself to match. */
export function intro() {
  if (reduced.matches || scrollY > innerHeight / 2) return;
  gsap
    .timeline()
    .from('.axis--hero .axis__line', { scaleX: 0, duration: 1.1, ease: 'turn' })
    .fromTo(
      '.axis--hero button',
      { x: (i) => (i ? 24 : -24) },
      { x: 0, duration: 0.7, stagger: 0.1, clearProps: 'all' },
      0,
    );
}
