# LullTone — Non-Looping White Noise Machine Guide (2027)

Static, zero-iframe 2027 hardware comparison and interactive nursery acoustic matcher built for GitHub Pages (`https://danireviews.github.io/white-noise-baby-sleep-guide/`).

## Verified 2027 Models Covered

- **SNOOZ Pro** — Brushless real physical fan, draft-free acoustic housing, up to 87 dB, Wi-Fi/Bluetooth app with built-in nursery decibel meter.
- **LectroFan EVO** — Solid-state non-repeating white/pink/brown, fan, and ocean sound engine, up to 87 dB, tactile buttons, AC or USB power.
- **Hatch Rest+ 2nd Gen** — Continuous non-looping digital nursery tracks, crib-safe output profile, 8–12 hr rechargeable backup battery, Wi-Fi nightlight and clock.
- **Yogasleep Dohm Classic** — Dual-speed mechanical fan with rotary tone collar, zero Wi-Fi or screens, 120V AC plug.

## Architecture

- Pure static HTML, CSS, and progressive-enhancement ES modules (`dist/` output with zero iframes).
- Four pre-rendered SEO pages: `index.html`, `compare.html`, `buying-guide.html`, and `disclosure.html`, plus `robots.txt` and `sitemap.xml`.
- Structured JSON-LD (`WebSite`, `Article`, `ItemList`, `FAQPage`, and `BreadcrumbList`).
- Amazon Associates tracking ID is injected exclusively at build time through the `AMAZON_AFFILIATE_TAG` environment variable and never hardcoded in repository source files.

## Local Verification & Build

```bash
npm test
npm run build
```

Set `AMAZON_AFFILIATE_TAG` and `SITE_URL` in GitHub Actions repository variables to deploy automatically via `.github/workflows/deploy.yml`.
