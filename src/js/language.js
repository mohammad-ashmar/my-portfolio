import { Flip } from 'gsap/Flip';
import { rearrange } from './filter.js';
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
  return set;
}

/* Hero: the whole composition turns around. */

function initHero(hero, onTurn) {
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
    onTurn(lang);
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

function initShot(shot, home, work) {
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
    translate(shot, work.lang);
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
    const at = lang === 'ar' ? 1 : 0;
    // Not on this screen size: just note the side, without fetching anything.
    if (!shot.offsetParent) {
      gsap.killTweensOf(state);
      state.at = at;
      return render();
    }
    // A lazy image that is out of view may never load, and the switch would wait for it forever.
    for (const img of shot.querySelectorAll('img')) img.loading = 'eager';
    // A broken image still switches, to its description.
    await views[lang].querySelector('img').decode().catch(() => {});
    if (want !== lang) return; // Switched again while loading.
    gsap.to(state, {
      at,
      duration: reduced.matches ? 0 : 0.9,
      ease: 'turn',
      overwrite: true,
      onUpdate: render,
    });
  };

  return { prepare, show };
}

function initPreview(axis, work) {
  const home = axis.dataset.at || 'en';
  const shots = [...axis.closest('article').querySelectorAll('[data-shot]')].map((shot) =>
    initShot(shot, home, work),
  );
  // Fetch the second language only when someone reaches for the switch.
  const prepare = () => shots.forEach((shot) => shot.prepare());
  axis.addEventListener('pointerenter', prepare, { once: true });
  axis.addEventListener('focusin', prepare, { once: true });
  const set = bindAxis(axis, (lang) => shots.forEach((shot) => shot.show(lang)));
  return { card: axis.closest('article'), home, set };
}

/* Work: one switch turns the section's words, its layout and its previews. */

const LABELS = { arAlt: 'alt', arLabel: 'aria-label', arCover: 'data-cover' };

/** Arabic is written in the HTML beside the English, which is kept the first time it is replaced. */
function translate(root, lang) {
  for (const el of root.querySelectorAll('[data-swap]')) {
    el.dataset.en ??= el.innerHTML;
    el.innerHTML = el.dataset[lang];
  }
  for (const [key, name] of Object.entries(LABELS)) {
    const attr = key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
    for (const el of root.querySelectorAll(`[data-${attr}]`)) {
      const en = key.replace('ar', 'en');
      el.dataset[en] ??= el.getAttribute(name);
      el.setAttribute(name, el.dataset[lang === 'ar' ? key : en]);
    }
  }
}

function initWork(work) {
  const grid = work.querySelector('[data-grid]');
  const lines = [...work.querySelectorAll('.work__line')];
  const words = [...work.querySelectorAll('.work__lead, .filter, .card [data-swap]')];
  const previews = [...grid.querySelectorAll('[data-axis]')].map((axis) => initPreview(axis, work));

  // A preview turns when its card comes near the screen, so nothing is fetched for nothing.
  const near = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        near.unobserve(target);
        const { set, home } = previews.find(({ card }) => card === target);
        set(work.lang === 'ar' ? 'ar' : home);
      }
    },
    { rootMargin: '30% 0px' },
  );

  const apply = (lang) => {
    rearrange(grid, () => {
      work.lang = lang;
      work.dir = lang === 'ar' ? 'rtl' : 'ltr';
      translate(work, lang);
      work.querySelector('[data-filter-status]').textContent = '';
      for (const row of work.querySelectorAll('.trio')) row.scrollLeft = 0;
    });
    for (const { card } of previews) {
      near.unobserve(card);
      near.observe(card);
    }
  };

  let turn;
  return bindAxis(work.querySelector('[data-work-axis]'), (lang) => {
    turn?.progress(1);
    const { top, bottom } = work.getBoundingClientRect();
    if (reduced.matches || bottom < 0 || top > innerHeight) return apply(lang);

    const side = lang === 'ar' ? 1 : -1; // Arabic arrives from the right.
    const width = work.offsetWidth;
    turn = gsap
      .timeline()
      .to(lines, { x: -side * width, duration: 0.4, ease: 'power3.in', stagger: 0.04 })
      .to(words, { autoAlpha: 0, duration: 0.25 }, 0)
      .add(() => {
        apply(lang);
        gsap.set(lines, { x: side * width });
      })
      .to(lines, { x: 0, duration: 1, stagger: 0.08, clearProps: 'transform' }, '+=0.05')
      .to(words, { autoAlpha: 1, duration: 0.4, ease: 'none', clearProps: 'opacity,visibility' }, '<0.35');
  });
}

export function initLanguage() {
  const turnWork = initWork(document.querySelector('[data-work]'));
  initHero(document.querySelector('[data-hero]'), turnWork);
}
