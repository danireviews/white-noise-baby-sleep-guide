import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAmazonUrl, getDefaultState, rankProducts, sanitizeTag } from '../src/assets/matcher-core.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataPath = path.join(rootDir, 'data', 'site.json');
const srcAssetsDir = path.join(rootDir, 'src', 'assets');
const distDir = path.join(rootDir, 'dist');

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function svgIcon(name, size = 16, cls = '') {
  const c = cls ? ` class="${cls}"` : '';
  const map = {
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    arrowUpRight: '<path d="M7 17 17 7"/><path d="M7 7h10v10"/>',
    sliders: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M2 14h4"/><path d="M10 8h4"/><path d="M18 16h4"/>',
    award: '<circle cx="12" cy="8" r="6"/><path d="M8.21 13.89 7 23l5-3 5 3-1.21-9.12"/>',
    scale: '<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    shieldCheck: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    package: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>'
  };
  return `<svg${c} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${map[name] || map.check}</svg>`;
}

function amazonLinkHtml(query, tag, label, className = 'cta-btn') {
  const url = buildAmazonUrl(query, tag);
  return `<a class="${className}" data-amazon-q="${esc(query)}" href="${esc(url)}" target="_blank" rel="nofollow sponsored noopener">${esc(label)} ${svgIcon('arrowUpRight', 15)}</a>`;
}

function themeCssVars(theme) {
  return `:root{--accent:${theme.accent};--accent-hover:${theme.accentHover};--bg:${theme.bg};--accent-soft:${theme.accentSoft};--surface-tint:${theme.surfaceTint || '#F1EFEA'};--footer-bg:${theme.footerBg || '#14171A'};--font-display:${theme.displayFont};}`;
}

function renderShell({ site, siteUrl, pageFile, title, description, jsonLd, activeNav, bodyHtml, includeMatcherJs = false }) {
  const canonical = pageFile === 'index.html' ? `${siteUrl}/` : `${siteUrl}/${pageFile}`;
  const ogImage = `${siteUrl}/assets/hero.jpg`;
  const fontUrl = site.theme.googleFontsUrl || 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@600;700&display=swap';

  const navItems = [
    { id: 'home', href: './', label: 'Top Picks' },
    { id: 'compare', href: './compare.html', label: site.navCompareLabel || 'Head-to-Head' },
    { id: 'guide', href: './buying-guide.html', label: 'Buying Guide' },
    { id: 'disclosure', href: './disclosure.html', label: 'Disclosure' }
  ];

  const siblingLinks = (site.siblingLinks || [])
    .map((s) => `<li><a href="${esc(s.url)}">${esc(s.label)}</a></li>`)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <link rel="canonical" href="${esc(canonical)}">
  <meta property="og:site_name" content="${esc(site.brand)}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${esc(canonical)}">
  <meta property="og:image" content="${esc(ogImage)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${esc(ogImage)}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${esc(fontUrl)}" rel="stylesheet">
  <link rel="stylesheet" href="./assets/styles.css">
  <style>${themeCssVars(site.theme)}</style>
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand-mark" href="./"><span class="brand-dot" aria-hidden="true"></span>${esc(site.brand)}</a>
      <nav class="site-nav" aria-label="Primary navigation">
        ${navItems
          .map((n) => `<a href="${n.href}"${n.id === activeNav ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`)
          .join('\n        ')}
      </nav>
    </div>
  </header>

  <main id="main-content" class="page-main">
    <div class="container">
      ${bodyHtml}
    </div>
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <p class="footer-brand">${esc(site.brand)}</p>
        <p class="footer-text">${esc(site.footerSummary)} As an Amazon Associate, ${esc(site.brand)} earns from qualifying purchases at no extra cost to you.</p>
      </div>
      <div class="footer-col">
        <h3>Guide Sections</h3>
        <ul class="footer-links">
          <li><a href="./">2027 Top Picks &amp; Spec Matrix</a></li>
          <li><a href="./compare.html">${esc(site.versus.aShort)} vs. ${esc(site.versus.bShort)}</a></li>
          <li><a href="./buying-guide.html">${esc(site.buyingGuide.shortTitle)}</a></li>
          <li><a href="./disclosure.html">Affiliate Disclosure &amp; Methodology</a></li>
        </ul>
      </div>
      <div class="footer-col">
        <h3>Related Hardware Guides</h3>
        <ul class="footer-links">
          ${siblingLinks}
        </ul>
      </div>
    </div>
  </footer>
  ${includeMatcherJs ? '<script type="module" src="./assets/site.js"></script>' : ''}
</body>
</html>`;
}

function renderControlsHtml(controls) {
  return controls
    .map((ctrl) => {
      if (ctrl.type === 'range') {
        const unit = ctrl.unit ? ` ${ctrl.unit}` : '';
        return `<div class="ctrl-box">
          <div class="ctrl-top">
            <label class="ctrl-label" for="ctrl-${esc(ctrl.id)}">${esc(ctrl.label)}</label>
            <span class="ctrl-val" data-ctrl-out="${esc(ctrl.id)}">${esc(ctrl.default)}${esc(unit)}</span>
          </div>
          ${ctrl.help ? `<p class="ctrl-help">${esc(ctrl.help)}</p>` : ''}
          <input id="ctrl-${esc(ctrl.id)}" class="ctrl-range" type="range" min="${ctrl.min}" max="${ctrl.max}" step="${ctrl.step ?? 1}" value="${ctrl.default}" data-ctrl-range="${esc(ctrl.id)}" data-unit="${esc(ctrl.unit || '')}">
          <div class="range-bounds"><span>${esc(ctrl.min)}${esc(unit)}</span><span>${esc(ctrl.max)}${esc(unit)}</span></div>
        </div>`;
      }
      if (ctrl.type === 'select') {
        return `<div class="ctrl-box">
          <div class="ctrl-top"><span class="ctrl-label">${esc(ctrl.label)}</span></div>
          ${ctrl.help ? `<p class="ctrl-help">${esc(ctrl.help)}</p>` : ''}
          <div class="seg-group" role="group" aria-label="${esc(ctrl.label)}" data-ctrl-select="${esc(ctrl.id)}">
            ${ctrl.options
              .map(
                (o) =>
                  `<button type="button" class="seg-btn" data-val="${esc(o.value)}" aria-pressed="${o.value === ctrl.default ? 'true' : 'false'}">${esc(o.label)}</button>`
              )
              .join('')}
          </div>
        </div>`;
      }
      return `<div class="ctrl-box">
        <label class="toggle-row">
          <div>
            <div class="ctrl-label">${esc(ctrl.label)}</div>
            ${ctrl.help ? `<p class="ctrl-help" style="margin-top:2px;">${esc(ctrl.help)}</p>` : ''}
          </div>
          <span class="switch">
            <input type="checkbox"${ctrl.default ? ' checked' : ''} data-ctrl-toggle="${esc(ctrl.id)}">
            <span class="switch-track"></span>
          </span>
        </label>
      </div>`;
    })
    .join('\n');
}

function renderHomePage(site, siteUrl, tag, lastmod) {
  const defaultState = getDefaultState(site.matcher);
  const ranked = rankProducts(site, defaultState);
  const best = ranked[0];
  const passingCount = ranked.filter((r) => !r.eval.disqualified).length;

  const cardsHtml = ranked
    .map((entry, idx) => {
      const { product: p, eval: ev } = entry;
      const isTop = idx === 0 && !ev.disqualified;
      const statusText = ev.disqualified
        ? 'Check constraint'
        : isTop
          ? `Top Match · ${ev.score}%`
          : `Fits Setup · ${ev.score}%`;
      const pillClass = ev.disqualified ? 'bad' : ev.status === 'warn' ? 'warn' : 'ok';

      return `<article class="product-card${isTop ? ' is-top' : ''}${ev.disqualified ? ' is-disqualified' : ''}">
        <div class="card-top">
          <span class="award-label">${svgIcon('award', 15)} ${esc(p.award)}</span>
          <span class="pill ${pillClass}">${esc(statusText)}</span>
        </div>
        <div>
          <h3 class="card-title">${esc(p.name)}</h3>
          <p class="card-summary">${esc(p.summary)}</p>
        </div>
        <div class="spec-grid">
          ${p.specs
            .slice(0, 4)
            .map(
              (s) =>
                `<div class="spec-cell"><span class="spec-label">${esc(s.label)}</span><span class="spec-val">${esc(s.value)}</span></div>`
            )
            .join('')}
        </div>
        <div class="rule-box">
          ${ev.checks
            .map(
              (c) =>
                `<div class="rule-line ${c.status}">${svgIcon(c.status === 'ok' ? 'check' : c.status === 'bad' ? 'x' : 'alert', 15)}<span>${esc(c.text)}</span></div>`
            )
            .join('')}
        </div>
        <ul class="notes-list">
          ${p.pros.slice(0, 2).map((pro) => `<li>${svgIcon('check', 16, 'icon-ok')}<span>${esc(pro)}</span></li>`).join('')}
          <li>${svgIcon('alert', 16, 'icon-warn')}<span>${esc(p.con)}</span></li>
        </ul>
        <div class="cta-wrap">
          ${amazonLinkHtml(p.amazonQuery, tag, `Check ${p.shortName || p.name} on Amazon`, isTop ? 'cta-btn' : 'cta-btn secondary')}
        </div>
      </article>`;
    })
    .join('\n');

  const tableRowsHtml = site.products
    .map(
      (p) => `<tr>
      <td class="model-col"><div>${esc(p.name)}</div><div class="model-sub">${esc(p.award)}</div></td>
      ${site.tableColumns.map((c) => `<td>${esc(p.table[c.key] ?? '—')}</td>`).join('')}
      <td>${amazonLinkHtml(p.amazonQuery, tag, 'Check price', 'table-link')}</td>
    </tr>`
    )
    .join('\n');

  const criteriaHtml = site.criteria
    .map(
      (c) => `<div class="prose-card"><h3>${esc(c.title)}</h3><p>${esc(c.body)}</p></div>`
    )
    .join('\n');

  const faqsHtml = site.faqs
    .map(
      (f, i) => `<details class="faq-item"${i === 0 ? ' open' : ''}>
      <summary>${esc(f.q)}</summary>
      <div class="faq-answer">${esc(f.a)}</div>
    </details>`
    )
    .join('\n');

  const matcherPayload = JSON.stringify({
    brand: site.brand,
    matcher: site.matcher,
    products: site.products
  }).replaceAll('<', '\\u003c');

  const bodyHtml = `
    <ol class="breadcrumb" aria-label="Breadcrumb">
      <li><a href="./">${esc(site.brand)}</a></li>
      <li aria-hidden="true">/</li>
      <li aria-current="page">2027 Review &amp; Spec Guide</li>
    </ol>

    <section class="hero-block">
      <div>
        <span class="hero-kicker">${svgIcon('shieldCheck', 14)} ${esc(site.verifiedBadge || '2027 Verified Hardware Specs')}</span>
        <h1 class="hero-title">${esc(site.h1)}</h1>
        <p class="hero-lead">${esc(site.lead)}</p>
        <div class="hero-meta">
          <span>2027 Edition</span>
          <span>4 Verified Models</span>
          <span>Pure HTML · Zero Iframes</span>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <a class="cta-btn" style="width:auto;" href="#matcher">Open Spec Matcher</a>
          <a class="cta-btn secondary" style="width:auto;" href="./compare.html">${esc(site.versus.aShort)} vs. ${esc(site.versus.bShort)}</a>
        </div>
      </div>
      <figure class="hero-figure">
        <img src="./assets/hero.jpg" alt="${esc(site.heroAlt)}" width="1280" height="720" fetchpriority="high" decoding="async">
        <figcaption class="hero-caption">${esc(site.heroCaption)}</figcaption>
      </figure>
    </section>

    <div class="disclosure-bar" role="note">
      <strong>Affiliate Disclosure:</strong> As an Amazon Associate, ${esc(site.brand)} earns from qualifying purchases at no extra cost to you. All dimensions, ratings, and constraints below are verified against 2027 manufacturer datasheets. <a href="./disclosure.html">Read our methodology</a>.
    </div>

    <nav class="jump-nav" aria-label="On-page sections">
      <span class="jump-label">Jump to:</span>
      <a href="#matcher">Interactive Matcher</a>
      <a href="#top-picks">Verified Top 4</a>
      <a href="#spec-matrix">Spec Matrix</a>
      <a href="#how-to-choose">Key Buying Specs</a>
      <a href="#faq">FAQ</a>
    </nav>

    <div class="stack">
      <section id="matcher" class="panel">
        <div class="section-head">
          <div>
            <div class="kicker">${svgIcon('sliders', 14)} ${esc(site.matcher.kicker || 'Interactive Fit & Spec Matcher')}</div>
            <h2 class="section-title">${esc(site.matcher.title)}</h2>
            <p class="section-sub">${esc(site.matcher.subtitle)}</p>
          </div>
          <span class="pill ok">${svgIcon('shieldCheck', 14)} 2027 Specs</span>
        </div>

        <div id="matcher-controls" class="controls-grid">
          ${renderControlsHtml(site.matcher.controls)}
        </div>

        <div id="matcher-banner" class="match-banner" aria-live="polite">
          <div>
            <h3>Top match for your setup: ${esc(best.product.name)} (${best.eval.score}/100 fit)</h3>
            <p>${passingCount} of ${ranked.length} verified 2027 models pass your active criteria. ${esc(best.product.award)}.</p>
          </div>
          ${amazonLinkHtml(best.product.amazonQuery, tag, `Check ${best.product.shortName || best.product.name} on Amazon`, 'table-link')}
        </div>

        <div id="top-picks">
          <div id="matcher-cards" class="cards-grid">
            ${cardsHtml}
          </div>
        </div>
        <script id="site-matcher-data" type="application/json">${matcherPayload}</script>
      </section>

      <section id="spec-matrix" class="panel">
        <div class="section-head">
          <div>
            <div class="kicker">${svgIcon('scale', 14)} Verified 2027 Spec Matrix</div>
            <h2 class="section-title">${esc(site.tableTitle)}</h2>
            <p class="section-sub">${esc(site.tableSubtitle)}</p>
          </div>
        </div>
        <div class="table-wrap">
          <table class="spec-table">
            <thead>
              <tr>
                <th>Model</th>
                ${site.tableColumns.map((c) => `<th>${esc(c.label)}</th>`).join('')}
                <th>Amazon</th>
              </tr>
            </thead>
            <tbody>
              ${tableRowsHtml}
            </tbody>
          </table>
        </div>
        <p class="footnote">Need a closer look at the top two contenders? Read our <a href="./compare.html">${esc(site.versus.aShort)} vs. ${esc(site.versus.bShort)} 6-point comparison</a> or <a href="./buying-guide.html">full 2027 buying guide</a>.</p>
      </section>

      <section id="how-to-choose" class="panel">
        <div class="section-head">
          <div>
            <div class="kicker">${svgIcon('book', 14)} Editorial Spec Breakdown</div>
            <h2 class="section-title">${esc(site.criteriaTitle)}</h2>
            <p class="section-sub">${esc(site.criteriaSubtitle)}</p>
          </div>
        </div>
        <div class="prose-grid">
          ${criteriaHtml}
        </div>
      </section>

      <section id="faq" class="panel">
        <div class="section-head">
          <div>
            <div class="kicker">${svgIcon('shieldCheck', 14)} Buyer Questions Answered</div>
            <h2 class="section-title">${esc(site.faqTitle)}</h2>
            <p class="section-sub">Straight answers grounded in 2027 manufacturer limits, fit tolerances, and common buyer pitfalls.</p>
          </div>
        </div>
        <div class="faq-list">
          ${faqsHtml}
        </div>
      </section>
    </div>
  `;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: site.brand,
        url: `${siteUrl}/`
      },
      {
        '@type': 'Article',
        headline: site.h1,
        description: site.metaDescription,
        image: `${siteUrl}/assets/hero.jpg`,
        datePublished: '2026-12-09',
        dateModified: lastmod,
        author: { '@type': 'Organization', name: site.brand },
        publisher: { '@type': 'Organization', name: site.brand },
        mainEntityOfPage: `${siteUrl}/`
      },
      {
        '@type': 'ItemList',
        name: site.h1,
        itemListOrder: 'https://schema.org/ItemListOrderDescending',
        numberOfItems: site.products.length,
        itemListElement: site.products.map((p, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: p.name,
          description: p.summary
        }))
      },
      {
        '@type': 'FAQPage',
        mainEntity: site.faqs.map((f) => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a }
        }))
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [{ '@type': 'ListItem', position: 1, name: site.brand, item: `${siteUrl}/` }]
      }
    ]
  };

  return renderShell({
    site,
    siteUrl,
    pageFile: 'index.html',
    title: site.metaTitle,
    description: site.metaDescription,
    jsonLd,
    activeNav: 'home',
    bodyHtml,
    includeMatcherJs: true
  });
}

function renderComparePage(site, siteUrl, tag, lastmod) {
  const vs = site.versus;
  const rowsHtml = vs.dimensions
    .map(
      (d) => `<div class="vs-row">
      <div class="vs-row-top">
        <span class="vs-dim">${esc(d.label)}</span>
        <span class="pill neutral">Edge: ${esc(d.edge)}</span>
      </div>
      <div class="vs-bars">
        <div>
          <div class="bar-meta"><span class="bar-label">${esc(vs.aShort)}</span><span class="bar-val">${esc(d.aValue)}</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${d.aScore}%;"></div></div>
        </div>
        <div>
          <div class="bar-meta"><span class="bar-label">${esc(vs.bShort)}</span><span class="bar-val">${esc(d.bValue)}</span></div>
          <div class="bar-track"><div class="bar-fill alt" style="width:${d.bScore}%;"></div></div>
        </div>
      </div>
    </div>`
    )
    .join('\n');

  const accHtml = site.accessories
    .map(
      (acc) => `<article class="acc-card">
      <span class="pill neutral" style="align-self:flex-start;">${esc(acc.role)}</span>
      <h3>${esc(acc.name)}</h3>
      <p>${esc(acc.reason)}</p>
      <div class="cta-wrap">${amazonLinkHtml(acc.amazonQuery, tag, acc.ctaLabel || `Check ${acc.name} on Amazon`, 'cta-btn secondary')}</div>
    </article>`
    )
    .join('\n');

  const bodyHtml = `
    <ol class="breadcrumb" aria-label="Breadcrumb">
      <li><a href="./">${esc(site.brand)}</a></li>
      <li aria-hidden="true">/</li>
      <li aria-current="page">${esc(vs.aShort)} vs. ${esc(vs.bShort)}</li>
    </ol>

    <div class="disclosure-bar" role="note">
      <strong>Affiliate Disclosure:</strong> As an Amazon Associate, ${esc(site.brand)} earns from qualifying purchases. Compare verified 2027 specs side by side below or return to our <a href="./">full 4-model matcher</a>.
    </div>

    <div class="stack">
      <section class="panel">
        <div class="section-head">
          <div>
            <div class="kicker">${svgIcon('scale', 14)} 2027 Head-to-Head Scorecard</div>
            <h1 class="section-title">${esc(vs.title)}</h1>
            <p class="section-sub">${esc(vs.subtitle)}</p>
          </div>
          <span class="pill accent">6-Point Spec Breakdown</span>
        </div>

        <div class="vs-header">
          <div class="vs-box a">
            <span class="vs-role">${esc(vs.aRole)}</span>
            <h2>${esc(vs.aName)}</h2>
            <p style="margin:0;font-size:14.5px;color:var(--ink-secondary);">${esc(vs.aBlurb)}</p>
            <div class="cta-wrap">${amazonLinkHtml(vs.aQuery, tag, `Check ${vs.aShort} on Amazon`, 'cta-btn')}</div>
          </div>
          <div class="vs-box b">
            <span class="vs-role">${esc(vs.bRole)}</span>
            <h2>${esc(vs.bName)}</h2>
            <p style="margin:0;font-size:14.5px;color:var(--ink-secondary);">${esc(vs.bBlurb)}</p>
            <div class="cta-wrap">${amazonLinkHtml(vs.bQuery, tag, `Check ${vs.bShort} on Amazon`, 'cta-btn secondary')}</div>
          </div>
        </div>

        <div class="vs-rows">${rowsHtml}</div>

        <div class="split-grid">
          <div class="split-card">
            <h3>Buy ${esc(vs.aShort)} if...</h3>
            <ul class="notes-list">
              ${vs.buyAIf.map((i) => `<li>${svgIcon('check', 16, 'icon-ok')}<span>${esc(i)}</span></li>`).join('')}
            </ul>
          </div>
          <div class="split-card">
            <h3>Buy ${esc(vs.bShort)} if...</h3>
            <ul class="notes-list">
              ${vs.buyBIf.map((i) => `<li>${svgIcon('check', 16, 'icon-ok')}<span>${esc(i)}</span></li>`).join('')}
            </ul>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <div class="kicker">${svgIcon('package', 14)} Verified Setup Essentials</div>
            <h2 class="section-title">${esc(site.accessoriesTitle || 'Recommended Pairings & Maintenance Parts')}</h2>
            <p class="section-sub">${esc(site.accessoriesSubtitle || 'Practical add-ons that solve the most common installation or upkeep friction points.')}</p>
          </div>
        </div>
        <div class="acc-grid">${accHtml}</div>
      </section>
    </div>
  `;

  const title = `${vs.title} | ${site.brand}`;
  const description = `${vs.subtitle} Side-by-side 2027 datasheet comparison and essential accessories from ${site.brand}.`.slice(0, 160);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: vs.title,
        description,
        image: `${siteUrl}/assets/hero.jpg`,
        datePublished: '2026-12-09',
        dateModified: lastmod,
        author: { '@type': 'Organization', name: site.brand },
        mainEntityOfPage: `${siteUrl}/compare.html`
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: site.brand, item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: `${vs.aShort} vs. ${vs.bShort}`, item: `${siteUrl}/compare.html` }
        ]
      }
    ]
  };

  return renderShell({
    site,
    siteUrl,
    pageFile: 'compare.html',
    title,
    description,
    jsonLd,
    activeNav: 'compare',
    bodyHtml
  });
}

function renderBuyingGuidePage(site, siteUrl, tag, lastmod) {
  const bg = site.buyingGuide;
  const chaptersHtml = bg.sections
    .map(
      (sec) => `<article class="prose-card" style="padding:22px;">
      <h2 style="margin:0 0 10px;font-family:var(--font-display);font-size:20px;font-weight:600;">${esc(sec.heading)}</h2>
      <p style="margin:0 0 12px;font-size:15px;color:var(--ink-secondary);">${esc(sec.body)}</p>
      ${sec.bullets?.length ? `<ul class="notes-list">${sec.bullets.map((b) => `<li>${svgIcon('check', 16, 'icon-ok')}<span>${esc(b)}</span></li>`).join('')}</ul>` : ''}
    </article>`
    )
    .join('\n');

  const bodyHtml = `
    <ol class="breadcrumb" aria-label="Breadcrumb">
      <li><a href="./">${esc(site.brand)}</a></li>
      <li aria-hidden="true">/</li>
      <li aria-current="page">2027 Buying Guide</li>
    </ol>

    <div class="stack">
      <section class="panel">
        <div class="section-head">
          <div>
            <div class="kicker">${svgIcon('book', 14)} Technical Buying Guide (2027)</div>
            <h1 class="section-title">${esc(bg.h1)}</h1>
            <p class="section-sub">${esc(bg.intro)}</p>
          </div>
        </div>
        <div class="stack" style="gap:18px;">
          ${chaptersHtml}
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <div class="kicker">${svgIcon('shieldCheck', 14)} Pre-Purchase Checklist</div>
            <h2 class="section-title">Five checks before clicking buy</h2>
          </div>
        </div>
        <div class="article-body">
          <ol>
            ${bg.checklist.map((item) => `<li>${esc(item)}</li>`).join('')}
          </ol>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;">
            <a class="cta-btn" style="width:auto;" href="./#matcher">Run the Interactive Matcher</a>
            ${amazonLinkHtml(site.products[0].amazonQuery, tag, `Check ${site.products[0].shortName || site.products[0].name} on Amazon`, 'cta-btn secondary')}
          </div>
        </div>
      </section>
    </div>
  `;

  const title = `${bg.h1} | ${site.brand}`;
  const description = bg.metaDescription;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: bg.h1,
        description,
        image: `${siteUrl}/assets/hero.jpg`,
        datePublished: '2026-12-09',
        dateModified: lastmod,
        author: { '@type': 'Organization', name: site.brand },
        mainEntityOfPage: `${siteUrl}/buying-guide.html`
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: site.brand, item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: bg.shortTitle, item: `${siteUrl}/buying-guide.html` }
        ]
      }
    ]
  };

  return renderShell({
    site,
    siteUrl,
    pageFile: 'buying-guide.html',
    title,
    description,
    jsonLd,
    activeNav: 'guide',
    bodyHtml
  });
}

function renderDisclosurePage(site, siteUrl, lastmod) {
  const bodyHtml = `
    <ol class="breadcrumb" aria-label="Breadcrumb">
      <li><a href="./">${esc(site.brand)}</a></li>
      <li aria-hidden="true">/</li>
      <li aria-current="page">Disclosure &amp; Methodology</li>
    </ol>

    <section class="panel">
      <div class="section-head">
        <div>
          <div class="kicker">${svgIcon('shieldCheck', 14)} Editorial Transparency</div>
          <h1 class="section-title">Affiliate Disclosure &amp; 2027 Spec Verification Methodology</h1>
          <p class="section-sub">How ${esc(site.brand)} audits manufacturer technical sheets and stays reader-supported.</p>
        </div>
      </div>

      <div class="article-body">
        <h2>Amazon Associates affiliate disclosure</h2>
        <p>${esc(site.brand)} participates in the Amazon Services LLC Associates Program, an affiliate advertising program designed to provide a means for sites to earn advertising fees by advertising and linking to Amazon.com. As an Amazon Associate, ${esc(site.brand)} earns from qualifying purchases. Clicking an Amazon link on this site never increases your price or alters manufacturer warranty terms.</p>

        <h2>How we verify 2027 product specifications</h2>
        <p>${esc(site.methodologyText)}</p>

        <h2>Deterministic matcher logic without sponsored rankings</h2>
        <p>Every slider, filter, and compatibility toggle on ${esc(site.brand)} runs directly against verified physical and performance numbers using transparent pass, caution, and disqualify rules. No manufacturer can pay to bypass a dimension, wattage, safety, or acoustic limit.</p>

        <h2>Pricing, bundles, and model revision checks</h2>
        <p>Retail pricing, bundle accessories, and hardware revisions change regularly on Amazon. Outbound links open live US Amazon search listings so you can confirm exact model codes, seller warranty terms, and current availability before ordering.</p>

        <p style="margin-top:8px;"><a class="table-link" href="./">Return to ${esc(site.brand)} 2027 Top Picks</a></p>
      </div>
    </section>
  `;

  const title = `Affiliate Disclosure & 2027 Methodology | ${site.brand}`;
  const description = `Amazon Associates affiliate disclosure and 2027 manufacturer datasheet verification standards for ${site.brand}.`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'AboutPage',
        name: title,
        description,
        url: `${siteUrl}/disclosure.html`,
        dateModified: lastmod
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: site.brand, item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Disclosure', item: `${siteUrl}/disclosure.html` }
        ]
      }
    ]
  };

  return renderShell({
    site,
    siteUrl,
    pageFile: 'disclosure.html',
    title,
    description,
    jsonLd,
    activeNav: 'disclosure',
    bodyHtml
  });
}

async function copyDir(from, to) {
  await fs.mkdir(to, { recursive: true });
  const entries = await fs.readdir(from, { withFileTypes: true });
  for (const entry of entries) {
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    if (entry.isDirectory()) await copyDir(s, d);
    else await fs.copyFile(s, d);
  }
}

export async function buildSite(options = {}) {
  const site = JSON.parse(await fs.readFile(dataPath, 'utf8'));
  const tag = sanitizeTag(options.tag ?? process.env.AMAZON_AFFILIATE_TAG ?? '');
  const siteUrl = (options.siteUrl || process.env.SITE_URL || `https://danireviews.github.io/${site.repoSlug}`).replace(/\/+$/, '');
  const outDir = options.outDir || distDir;
  const lastmod = '2026-12-09';

  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });
  await copyDir(srcAssetsDir, path.join(outDir, 'assets'));

  await Promise.all([
    fs.writeFile(path.join(outDir, 'index.html'), renderHomePage(site, siteUrl, tag, lastmod), 'utf8'),
    fs.writeFile(path.join(outDir, 'compare.html'), renderComparePage(site, siteUrl, tag, lastmod), 'utf8'),
    fs.writeFile(path.join(outDir, 'buying-guide.html'), renderBuyingGuidePage(site, siteUrl, tag, lastmod), 'utf8'),
    fs.writeFile(path.join(outDir, 'disclosure.html'), renderDisclosurePage(site, siteUrl, lastmod), 'utf8'),
    fs.writeFile(
      path.join(outDir, 'runtime-config.js'),
      `// Generated by scripts/build.mjs\nexport const AMAZON_AFFILIATE_TAG = ${JSON.stringify(tag)};\n`,
      'utf8'
    ),
    fs.writeFile(
      path.join(outDir, 'robots.txt'),
      `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
      'utf8'
    ),
    fs.writeFile(
      path.join(outDir, 'sitemap.xml'),
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
        ['', 'compare.html', 'buying-guide.html', 'disclosure.html']
          .map(
            (p, idx) =>
              `  <url>\n    <loc>${siteUrl}/${p}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>${idx === 0 ? '1.0' : idx < 3 ? '0.8' : '0.4'}</priority>\n  </url>`
          )
          .join('\n') +
        `\n</urlset>\n`,
      'utf8'
    )
  ]);

  console.log(`[${site.brand}] Built zero-iframe SEO dist/ (4 pages, AMAZON_AFFILIATE_TAG=${tag ? JSON.stringify(tag) : '""'})`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  buildSite().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
