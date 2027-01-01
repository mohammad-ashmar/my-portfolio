import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { gsap } from './gsap.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

/*
 * One rule for the whole page: things move along the reading axis.
 * Left-to-right content arrives from the left, right-to-left from the right.
 */

function heroExit() {
  const scrollTrigger = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap
    .timeline({ scrollTrigger, defaults: { ease: 'none' } })
    .to('.hero .ln', { x: (i) => (i % 2 ? 1 : -1) * innerWidth * 0.14 }, 0);
}

/** Two-line titles close in from both sides. */
function drift() {
  for (const line of document.querySelectorAll('[data-drift]')) {
    gsap.from(line, {
      x: () => {
        const side = line.closest('[dir]').dir === 'rtl' ? 1 : -1;
        return side * Number(line.dataset.drift) * innerWidth * 0.12;
      },
      ease: 'none',
      scrollTrigger: {
        trigger: line.parentElement,
        start: 'top bottom',
        end: 'top 30%',
        scrub: 0.4,
        invalidateOnRefresh: true,
      },
    });
  }
}

/** Headings: each line slides out from behind its own edge, alternating sides. */
export function headings() {
  for (const heading of document.querySelectorAll('[data-lines]')) {
    SplitText.create(heading, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'sl',
      autoSplit: true,
      onSplit: ({ lines }) =>
        gsap.from(lines, {
          xPercent: (i) => (i % 2 ? 101 : -101),
          duration: 1.1,
          stagger: 0.08,
          scrollTrigger: { trigger: heading, start: 'top 82%', once: true },
        }),
    });
  }
}

/** The leading card enters tilted toward the reading direction and levels out. */
function tilt(card) {
  const edge = (px) => `polygon(0px ${px}px, 100% 0px, 100% 100%, 0px 100%)`;
  gsap.fromTo(
    card,
    { clipPath: () => edge(gsap.utils.clamp(28, 88, innerWidth * 0.05)) },
    {
      clipPath: edge(0),
      ease: 'none',
      scrollTrigger: {
        trigger: card,
        start: 'top bottom',
        end: 'top 15%',
        scrub: true,
        invalidateOnRefresh: true,
      },
    },
  );
}

/** Name, then screens: both wipe in from the side the project is read from. */
function reveal(article) {
  const rtl = article.dataset.from === 'rtl';
  const closed = rtl ? 'inset(-10% -5% -20% 105%)' : 'inset(-10% 105% -20% -5%)';
  const open = 'inset(-10% -5% -20% -5%)';

  gsap.fromTo(
    article.querySelectorAll('.card__name span'),
    { clipPath: closed, x: rtl ? 120 : -120 },
    {
      clipPath: open,
      x: 0,
      duration: 1.2,
      stagger: 0.1,
      clearProps: 'all',
      scrollTrigger: { trigger: article, start: 'top 70%', once: true },
    },
  );
  gsap.fromTo(
    article.querySelectorAll('[data-media] .shot'),
    { clipPath: closed },
    {
      clipPath: open,
      duration: 1.3,
      ease: 'turn',
      stagger: 0.12,
      clearProps: 'clipPath',
      scrollTrigger: { trigger: article.querySelector('[data-media]'), start: 'top 78%', once: true },
    },
  );
}

/** Phones stand closer to the viewer than the page behind them. */
export function depth() {
  for (const el of document.querySelectorAll('[data-depth]')) {
    const y = Number(el.dataset.depth);
    gsap.fromTo(
      el,
      { y: -y * 0.6 },
      {
        y: y * 0.6,
        ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.5 },
      },
    );
  }
}

function photo() {
  const figure = document.querySelector('[data-wipe]');
  gsap
    .timeline({ scrollTrigger: { trigger: figure, start: 'top 78%', once: true } })
    .fromTo(
      figure,
      { clipPath: 'inset(0% 0% 0% 100%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'turn', clearProps: 'clipPath' },
    )
    .from(figure.querySelector('img'), { scale: 1.12, duration: 1.6 }, 0);
}

/** Three ways: each part slides out from behind the one before it, like a door. */
function ways() {
  const parts = [...document.querySelectorAll('[data-ways] > li')];
  const wide = matchMedia('(min-width: 60rem)').matches;
  parts.slice(1).forEach((part, i) => {
    gsap.from(part, {
      xPercent: () => (part.closest('[dir]').dir === 'rtl' ? -101 : 101),
      duration: 1.2,
      delay: wide ? i * 0.14 : 0,
      ease: 'turn',
      clearProps: 'transform',
      scrollTrigger: { trigger: wide ? part.parentElement : parts[i], start: wide ? 'top 70%' : 'bottom 85%', once: true },
    });
  });
}

/** Two sides: the knob travels to the middle, and the marks are drawn outward from it. */
function sides() {
  const root = document.querySelector('[data-sides]');
  const lists = root.querySelectorAll('ul');
  gsap.from(root.querySelector('.sides__knob'), {
    x: () => (root.closest('[dir]').dir === 'rtl' ? 0.5 : -0.5) * root.offsetWidth,
    duration: 1.1,
    ease: 'turn',
    scrollTrigger: { trigger: root, start: 'top 75%', once: true },
  });
  for (const list of lists) {
    gsap.fromTo(
      list.querySelectorAll('img'),
      { clipPath: 'inset(0% 100% 0% 0%)' },
      {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.7,
        ease: 'turn',
        stagger: 0.05,
        clearProps: 'clipPath',
        scrollTrigger: { trigger: list, start: 'top 85%', once: true },
      },
    );
  }
}

/** Education & Experience: each label wipes in along the axis, then its knobs travel to where they stand. */
function path() {
  for (const group of document.querySelectorAll('.path__group')) {
    gsap
      .timeline({ scrollTrigger: { trigger: group, start: 'top 80%', once: true } })
      .fromTo(
        group.querySelector('.path__label'),
        { clipPath: 'inset(-10% 105% -20% -5%)', x: -60 },
        { clipPath: 'inset(-10% -5% -20% -5%)', x: 0, duration: 1.1, clearProps: 'all' },
      )
      .from(
        group.querySelectorAll('.status__knob'),
        { x: (i, knob) => -knob.offsetLeft - parseFloat(getComputedStyle(knob).translate), duration: 1, ease: 'turn', stagger: 0.1 },
        0.25,
      );
  }
}

/** A label that trails the mouse across project previews. */
function pointer() {
  const label = document.querySelector('[data-pointer]');
  gsap.set(label, { xPercent: -50, yPercent: -50, scale: 0.6 });
  const x = gsap.quickTo(label, 'x', { duration: 0.35, ease: 'power3' });
  const y = gsap.quickTo(label, 'y', { duration: 0.35, ease: 'power3' });
  const toggle = (on) =>
    gsap.to(label, { autoAlpha: on ? 1 : 0, scale: on ? 1 : 0.6, duration: 0.25, overwrite: 'auto' });

  const stops = [...document.querySelectorAll('[data-cover]')].map((cover) => {
    const enter = (e) => {
      label.textContent = cover.dataset.cover;
      label.lang = cover.closest('[lang]').lang;
      x(e.clientX, e.clientX);
      y(e.clientY, e.clientY);
      toggle(true);
    };
    const move = (e) => {
      x(e.clientX);
      y(e.clientY);
    };
    const leave = () => toggle(false);
    cover.addEventListener('pointerenter', enter);
    cover.addEventListener('pointermove', move);
    cover.addEventListener('pointerleave', leave);
    return () => {
      cover.removeEventListener('pointerenter', enter);
      cover.removeEventListener('pointermove', move);
      cover.removeEventListener('pointerleave', leave);
    };
  });
  return () => stops.forEach((stop) => stop());
}

export const MOVES = '(prefers-reduced-motion: no-preference)';

export async function initMotion() {
  const mm = gsap.matchMedia();
  const parts = [
    [MOVES, heroExit],
    [MOVES, drift],
    ...[...document.querySelectorAll('[data-tilt]')].map((el) => [MOVES, () => tilt(el)]),
    ...[...document.querySelectorAll('.work article')].map((el) => [MOVES, () => reveal(el)]),
    [MOVES, headings],
    [MOVES, photo],
    [MOVES, ways],
    [MOVES, sides],
    [MOVES, path],
    [`${MOVES} and (min-width: 60rem)`, depth],
    [`${MOVES} and (hover: hover) and (pointer: fine)`, pointer],
  ];
  // One piece per task, so a slow phone can still answer a tap in between.
  for (const [query, part] of parts) {
    mm.add(query, part);
    await new Promise((next) => setTimeout(next));
  }
  await document.fonts.ready;
  ScrollTrigger.refresh();
}
