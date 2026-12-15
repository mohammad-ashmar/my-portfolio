import { Flip } from 'gsap/Flip';
import { gsap, reduced } from './gsap.js';

gsap.registerPlugin(Flip);

/** Every axis is two buttons plus a line that can be clicked to switch ends. */
function bindAxis(axis, onChange) {
  const buttons = [...axis.querySelectorAll('button')];
  const set = (lang) => {
    if (lang === (axis.dataset.at || 'en')) return;
    axis.dataset.at = lang;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    onChange(lang);
  };
  for (const b of buttons) b.addEventListener('click', () => set(b.dataset.lang));
  axis
    .querySelector('.axis__line')
    .addEventListener('click', () => set(axis.dataset.at === 'ar' ? 'en' : 'ar'));
}

/* Hero: the whole composition turns around. */

function initHero(hero) {
  const lines = [...hero.querySelectorAll('.ln__in')];
  const copy = [...hero.querySelectorAll('[data-swap]')];
  const portrait = hero.querySelector('[data-portrait]');
  const texts = [...lines, ...copy];
  for (const el of texts) el.dataset.en = el.textContent;

  const apply = (lang) => {
    hero.lang = lang;
    hero.dir = lang === 'ar' ? 'rtl' : 'ltr';
    for (const el of texts) el.textContent = el.dataset[lang];
  };

  let turn;
  bindAxis(hero.querySelector('[data-axis]'), (lang) => {
    turn?.progress(1);
    if (reduced.matches) return apply(lang);

    const side = lang === 'ar' ? 1 : -1; // Arabic arrives from the right.
    const width = hero.offsetWidth;
    turn = gsap
      .timeline()
      .to(lines, { x: -side * width, duration: 0.45, ease: 'power3.in', stagger: 0.04 })
      .to(copy, { autoAlpha: 0, duration: 0.25 }, 0)
      .add(() => {
        const state = Flip.getState(portrait);
        apply(lang);
        Flip.from(state, { duration: 1, ease: 'turn' });
        gsap.set(lines, { x: side * width });
      })
      .to(lines, { x: 0, duration: 1, stagger: 0.08 }, '+=0.05')
      .to(copy, { autoAlpha: 1, duration: 0.4, ease: 'none' }, '<0.35');
  });
}

/* Project previews: the other language wipes in from its own side. */

function materialize(shot) {
  const template = shot.querySelector('template');
  if (!template) return;
  const view = template.content.firstElementChild.cloneNode(true);
  view.hidden = true;
  view.querySelector('img').loading = 'eager';
  template.replaceWith(view);
}

async function show(shot, lang) {
  materialize(shot);
  shot.dataset.want = lang;
  const next = shot.querySelector(`[data-view="${lang}"]`);
  await next.querySelector('img').decode().catch(() => {});
  if (shot.dataset.want !== lang) return; // Switched again while loading.

  const prev = shot.querySelector(`[data-view]:not([data-view="${lang}"])`);
  gsap.killTweensOf([next, prev]);
  next.hidden = false;
  const done = () => {
    prev.hidden = true;
    gsap.set([next, prev], { clearProps: 'all' });
  };
  if (reduced.matches) return done();

  const fromRight = lang === 'ar';
  gsap.set(next, { zIndex: 1, position: 'relative' });
  if (next.previousElementSibling) gsap.set(next, { position: 'absolute' });
  gsap.set(prev, { zIndex: 0, clipPath: 'none' });
  gsap.to(prev, { xPercent: fromRight ? -12 : 12, duration: 0.9, ease: 'turn' });
  gsap.fromTo(
    next,
    { clipPath: fromRight ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)', xPercent: 0 },
    { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'turn', onComplete: done },
  );
}

function initPreview(axis) {
  const shots = [...axis.closest('article').querySelectorAll('[data-shot]')];
  // Fetch the second language only when someone reaches for the switch.
  const prepare = () => shots.forEach(materialize);
  axis.addEventListener('pointerenter', prepare, { once: true });
  axis.addEventListener('focusin', prepare, { once: true });
  bindAxis(axis, (lang) => shots.forEach((shot) => show(shot, lang)));
}

export function initLanguage() {
  initHero(document.querySelector('[data-hero]'));
  document.querySelectorAll('.work [data-axis]').forEach(initPreview);
}
