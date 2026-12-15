import { gsap, reduced } from './gsap.js';

/** The headline's lines arrive from alternating sides while the axis draws itself. */
export function intro() {
  if (reduced.matches) return;
  if (scrollY > innerHeight / 2) return document.documentElement.classList.remove('intro');

  const lines = gsap.utils.toArray('.hero .ln__in');
  const width = innerWidth;
  gsap
    .timeline({ defaults: { duration: 1.2 } })
    .set(lines, { x: (i) => (i % 2 ? width : -width) })
    .add(() => document.documentElement.classList.remove('intro'))
    .to(lines, { x: 0, stagger: 0.1 })
    .from('.axis--hero .axis__line', { scaleX: 0, duration: 1.1, ease: 'turn' }, 0)
    .fromTo(
      '.axis--hero button',
      { x: (i) => (i ? 24 : -24), visibility: 'hidden' },
      { x: 0, visibility: 'visible', duration: 0.7, stagger: 0.1, clearProps: 'all' },
      0.5,
    );
}
