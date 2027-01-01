import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';

const images = JSON.parse(readFileSync('src/images.json', 'utf8'));
/** Public pages, for the sitemap. */
const PAGES = ['/', '/hotel-ease/'];
const pageUrl = (path) => path.replace(/index\.html$/, '');
const trim = (url = '') => url.trim().replace(/\/+$/, '');

/** Expands <pic name alt [alt-ar] sizes [eager]></pic> into a responsive <picture>. */
function pictures() {
  const attr = (s, n) => s.match(new RegExp(`(?:^|\\s)${n}="([^"]*)"`))?.[1];
  return {
    name: 'pictures',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html.replace(/<pic\s([^>]*)><\/pic>/g, (_, a) => {
          const name = attr(a, 'name');
          const img = images[name];
          if (!img) throw new Error(`Unknown image "${name}"`);
          const sizes = attr(a, 'sizes') || '100vw';
          const set = (ext) => img.widths.map((w) => `/img/${name}-${w}.${ext} ${w}w`).join(', ');
          const ar = attr(a, 'alt-ar');
          const load = /\beager\b/.test(a)
            ? 'fetchpriority="high"'
            : 'loading="lazy" decoding="async"';
          return (
            `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}">` +
            `<img src="/img/${name}-${img.widths.at(-1)}.webp" srcset="${set('webp')}" sizes="${sizes}" ` +
            `width="${img.w}" height="${img.h}" alt="${attr(a, 'alt') ?? ''}"${ar ? ` data-ar-alt="${ar}"` : ''} ${load}></picture>`
          );
        }),
    },
  };
}

/** Fills in the contact address, absolute head URLs, sitemap.xml and robots.txt. */
function siteData({ email, site, origin }) {
  return {
    name: 'site-data',
    configResolved(config) {
      if (!email) {
        config.logger.warn('CONTACT_EMAIL is not set: building without the contact form and email links.');
      }
    },
    transformIndexHtml: {
      order: 'pre',
      handler: (html, { path }) => {
        const url = site + pageUrl(path);
        const drop = email ? 'no-email' : 'email';
        const canonical = site
          ? `<link rel="canonical" href="${url}"><meta property="og:url" content="${url}">`
          : '';
        return html
          .replace(new RegExp(`<!--${drop}-->[\\s\\S]*?<!--/${drop}-->`, 'g'), '')
          .replace(/<!--\/?(no-)?email-->/g, '')
          .replaceAll('%EMAIL%', email)
          .replaceAll('%ORIGIN%', origin)
          .replace('<!--canonical-->', canonical);
      },
    },
    closeBundle() {
      const robots = ['User-agent: *', 'Allow: /'];
      if (site) {
        robots.push('', `Sitemap: ${site}/sitemap.xml`);
        writeFileSync(
          'dist/sitemap.xml',
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${PAGES.map((page) => `<url><loc>${site}${page}</loc></url>`).join('')}</urlset>\n`,
        );
      }
      writeFileSync('dist/robots.txt', robots.join('\n') + '\n');
    },
  };
}

/** The stylesheet is small, so it ships inside the HTML and saves a blocking request. */
function inlineCss() {
  return {
    name: 'inline-css',
    enforce: 'post',
    apply: 'build',
    generateBundle(_, bundle) {
      const used = new Set();
      for (const page of Object.values(bundle)) {
        if (!page.fileName.endsWith('.html')) continue;
        page.source = String(page.source).replace(
          /<link rel="stylesheet"[^>]*href="\/([^"]+\.css)"[^>]*>/g,
          (tag, file) => {
            const css = bundle[file];
            if (!css) return tag;
            used.add(file);
            return `<style>${css.source}</style>`;
          },
        );
      }
      for (const file of used) delete bundle[file];
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const site = trim(env.SITE_URL);
  const data = siteData({
    email: trim(env.CONTACT_EMAIL),
    site,
    // Social images need an absolute URL; Cloudflare exposes the deploy URL at build time.
    origin: site || trim(env.CF_PAGES_URL),
  });
  if (command !== 'build') delete data.closeBundle;

  return {
    appType: 'mpa',
    build: {
      target: 'es2022',
      assetsInlineLimit: 0,
      rolldownOptions: {
        input: {
          main: resolve('index.html'),
          hotelEase: resolve('hotel-ease/index.html'),
          notFound: resolve('404.html'),
        },
      },
    },
    plugins: [pictures(), data, inlineCss()],
  };
});
