# Silk Trails — multilingual Silk Road travel site

A complete, production-ready multilingual website for Silk Trails, a travel atelier
designing author-led journeys along the Silk Road (Uzbekistan and Central Asia).

**Eight pages. Four languages. Zero build step.**

---

## Stack

- Pure HTML + CSS + vanilla JavaScript (no framework, no bundler)
- [Tailwind CSS utilities](https://cdn.tailwindcss.com) loaded via CDN at runtime
- [Inter](https://fonts.google.com/specimen/Inter) + [Playfair Display](https://fonts.google.com/specimen/Playfair+Display) from Google Fonts
- SVG icons (inline, no icon font)
- JSON-based i18n loaded via `fetch()` — no auto-translation

## Pages

| Route | File |
| --- | --- |
| `/` | `index.html` |
| `/destinations` | `destinations.html` |
| `/tours` | `tours.html` |
| `/experiences` | `experiences.html` |
| `/about` | `about.html` |
| `/journal` | `journal.html` |
| `/contact` | `contact.html` |
| `/plan-journey` | `plan-journey.html` |

## Languages

- `locales/en.json` — English (default)
- `locales/ru.json` — Russian
- `locales/tj.json` — Tajik
- `locales/uz.json` — Uzbek

All four locales cover 426 translation keys with identical structure (100 % coverage).
The selected language is persisted in `localStorage["silktrails.lang"]` and applied
across pages without reloading.

## Project layout

```
.
├── index.html              # Home page (/)
├── destinations.html
├── tours.html
├── experiences.html
├── about.html
├── journal.html
├── contact.html
├── plan-journey.html
├── assets/
│   ├── site.css            # Design system (CSS variables, components)
│   └── site.js             # i18n + transitions + language switcher
├── locales/
│   ├── en.json
│   ├── ru.json
│   ├── tj.json
│   └── uz.json
├── partials/               # Source fragments (header, footer)
├── favicon.svg
├── robots.txt
├── sitemap.xml
├── vercel.json             # Vercel deployment config
├── .gitignore
└── README.md
```

## Local development

The site is static — no build step. Open `index.html` in any modern browser:

```bash
# Option A: open directly
open outputs/index.html        # macOS
start outputs/index.html       # Windows
xdg-open outputs/index.html    # Linux

# Option B: serve via a tiny local server (recommended for fetch() to work)
npx serve outputs
# or
python -m http.server --directory outputs 8000
# then visit http://localhost:8000
```

> **Note:** the language switcher uses `fetch()` to load JSON files.
> Browsers refuse `fetch()` over the `file://` protocol in some setups —
> use a local server (Option B) for the full experience.

## Deployment to Vercel

### Option 1: Git integration (recommended)

1. Push this repository to GitHub / GitLab / Bitbucket.
2. Import the project in the [Vercel dashboard](https://vercel.com/new).
3. Vercel auto-detects the static site — no build command required.
4. Set **Output Directory** to `outputs` (or move files to repo root).
5. Deploy. Each push to the main branch triggers a new production deploy.

### Option 2: Vercel CLI

```bash
npm i -g vercel
vercel link
vercel --prod
```

### Configuration

`vercel.json` at the repo root:

- `cleanUrls: true` — `/tours.html` becomes `/tours`, `/plan-journey.html` becomes `/plan-journey`
- `trailingSlash: false`
- Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`)
- Long-lived caching for `/assets/*` (1 year, immutable)
- Short caching for JSON locales (1 week)
- Redirects: `/home → /`, `/plan → /plan-journey`

## Custom domain

1. In Vercel project settings → **Domains**.
2. Add `silktrails.travel` (or your domain).
3. Update the canonical URLs in every HTML file (`silktrails.travel` → your domain).
4. Update `sitemap.xml` and `robots.txt`.

## Updating translations

1. Edit the relevant JSON file under `locales/`.
2. To add a new key, update all four locales to keep coverage at 100 %.
3. Reload any page in the browser — translations apply instantly.

## Forms

Forms on `/contact` and `/plan-journey` currently log lead data to the browser
console and display a success state. To wire them to a real backend, edit the
form `submit` handler in `assets/site.js`:

```javascript
form.addEventListener("submit", function (e) {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());

  fetch("/api/lead", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  })
  .then(r => r.ok && form.classList.add("hidden") && successEl.classList.remove("hidden"));
});
```

Common backend targets: Vercel Functions (`/api/lead.js`), Formspree, Basin, a
Telegram bot webhook, or Make / Zapier.

## Browser support

- Chrome / Edge 90+
- Safari 14+
- Firefox 88+

## License

© 2014–2026 Silk Trails. All rights reserved.
