import { Flip } from 'gsap/Flip';
import { gsap, reduced } from './gsap.js';

gsap.registerPlugin(Flip);

/** Every axis is two buttons plus a line: tap it to switch ends, or drag toward one. */
function bindAxis(axis, onChange) {
  const buttons = [...axis.querySelectorAll('button')];
  const set = (lang) => {
    if (lang === (axis.dataset.at || 'en')) return;
    axis.dataset.at = lang;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    onChange(lang);
  };
  for (const b of buttons) b.addEventListener('click', () => set(b.dataset.lang));

  const line = axis.querySelector('.axis__line');
  let from = 0;
  let dragged = false;
  line.addEventListener('pointerdown', (e) => {
    from = e.clientX;
    dragged = false;
    line.setPointerCapture(e.pointerId);
  });
  line.addEventListener('pointerup', (e) => {
    const travel = e.clientX - from;
    dragged = Math.abs(travel) > 10;
    if (dragged) set(travel > 0 ? 'ar' : 'en');
  });
  line.addEventListener('click', () => {
    if (!dragged) set(axis.dataset.at === 'ar' ? 'en' : 'ar');
    dragged = false;
  });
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

/*
 * Project previews. Arabic lies over English and one number says how far it is
 * drawn: 0 is English, 1 is Arabic. Both directions move that same number, so a
 * switch can be reversed at any moment and always lands on the chosen language.
 */

function initShot(shot, home) {
  const state = { at: home === 'ar' ? 1 : 0 };
  let views;
  let want = home;

  const prepare = () => {
    if (views) return;
    const template = shot.querySelector('template');
    template.replaceWith(template.content.cloneNode(true));
    views = Object.fromEntries(
      [...shot.querySelectorAll('[data-view]')].map((view) => [view.dataset.view, view]),
    );
    // A lazy image that is out of view may never load, and the switch would wait for it forever.
    for (const img of shot.querySelectorAll('img')) img.loading = 'eager';
    render();
  };

  const render = () => {
    const { at } = state;
    gsap.set(views.ar, {
      clipPath: at === 1 ? 'none' : `inset(0% 0% 0% ${(1 - at) * 100}%)`,
      visibility: at === 0 ? 'hidden' : 'visible',
    });
    gsap.set(views.en, { xPercent: at * -12, visibility: at === 1 ? 'hidden' : 'visible' });
  };

  const show = async (lang) => {
    prepare();
    want = lang;
    // A broken image still switches, to its description.
    await views[lang].querySelector('img').decode().catch(() => {});
    if (want !== lang) return; // Switched again while loading.
    gsap.to(state, {
      at: lang === 'ar' ? 1 : 0,
      duration: reduced.matches ? 0 : 0.9,
      ease: 'turn',
      overwrite: true,
      onUpdate: render,
    });
  };

  return { prepare, show };
}

function initPreview(axis) {
  const home = axis.dataset.at || 'en';
  const shots = [...axis.closest('article').querySelectorAll('[data-shot]')].map((shot) =>
    initShot(shot, home),
  );
  // Fetch the second language only when someone reaches for the switch.
  const prepare = () => shots.forEach((shot) => shot.prepare());
  axis.addEventListener('pointerenter', prepare, { once: true });
  axis.addEventListener('focusin', prepare, { once: true });
  bindAxis(axis, (lang) => shots.forEach((shot) => shot.show(lang)));
}

export function initLanguage() {
  initHero(document.querySelector('[data-hero]'));
  document.querySelectorAll('.work [data-axis]').forEach(initPreview);
}
