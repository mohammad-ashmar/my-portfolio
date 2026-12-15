import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';

gsap.registerPlugin(CustomEase);

/** The site's two curves: a slide that settles, and a turn that changes direction. */
CustomEase.create('settle', '0.16, 1, 0.3, 1');
CustomEase.create('turn', '0.7, 0, 0.15, 1');
gsap.defaults({ ease: 'settle', duration: 0.9 });

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export { gsap };
