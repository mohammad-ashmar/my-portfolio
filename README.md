# Mohammad Mahdi Ashmar: portfolio

A static portfolio: one main page and a case study for Hotel Ease. HTML, CSS and JavaScript, animated with GSAP and built with Vite.

## Run it

```bash
npm install
npm run dev      # local development
npm run build    # production build in dist/
npm run preview  # serve the production build
npm run check    # lint, build and validate the HTML
```

Node 20.19 or newer (`.node-version` pins 22).

## Environment variables

All are read at build time. Copy `.env.example` to `.env` for local use.

| Name | Required | What it does |
| --- | --- | --- |
| `CONTACT_EMAIL` | For the email links | Address offered beside the inquiry form and behind the email links. Without it they are left out. |
| `WEB3FORMS_ACCESS_KEY` | For the inquiry form | Connects the form to [Web3Forms](https://web3forms.com), which emails each inquiry to the address the key was created with. Without it the form says that it is not connected and sends nothing. The key ends up in the public page, which Web3Forms expects. |
| `SITE_URL` | No | Final public address, such as `https://example.com`. Adds the canonical URL and `sitemap.xml`. |

## Cloudflare Pages

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |

`public/_headers` sets caching and security headers. No functions or server code are needed.

## Where things are

- `index.html`: all the content. `<pic name="…">` expands to a responsive `<picture>` at build time.
- `hotel-ease/index.html`: the Hotel Ease case study. Its styles are in `src/css/case.css` and its script in `src/js/case.js`. A new page also goes into `PAGES` and `input` in `vite.config.js`.
- `src/css/`: `base` (tokens, buttons, the language switch), `hero`, `work`, `sections`.
- The Work section in `index.html`: each card has `data-kind` (`websites`, `fullstack` or `ecommerce`), which `src/js/filter.js` filters by. After adding a project, update the counts on the filter buttons.
- Arabic in the Hero, About, Work and Contact sections is beside the English: `data-ar` for text (on elements with `data-swap`), `alt-ar` on `<pic>`, `data-ar-label` for labels, `data-ar-href` for links.
- `src/js/intro.js`, `menu.js`: needed on the first screen.
- `src/js/inquiry.js`: the project inquiry form (checks, hCaptcha, sending, one-minute cooldown). It reports success only when Web3Forms confirms it. hCaptcha refuses `localhost`, so to send a real test locally, open the site as `http://portfolio.localhost:5173/`. Turn on hCaptcha for the form in the Web3Forms dashboard, otherwise the check is not enforced.
- `src/js/scroll.js`: loaded right after, with the scroll motion and language switching.
- `src/images.json`: sizes of the files in `public/img/`.
- `public/icons/`: technology logos in their brand colors, from Devicon (MIT), SVGL, Simple Icons (CC0) and motion.dev.

To add a project image, save it as `public/img/<name>-<width>.avif` and `.webp`, then list it in `src/images.json`.

Fonts: Kufam and Hanken Grotesk, both under the SIL Open Font License (texts in `src/fonts/`).
