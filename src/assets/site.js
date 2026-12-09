// Progressive enhancement for the native-DOM Fit & Spec Matcher (ZERO iframes).
// Initial HTML is 100% pre-rendered at build time for Googlebot and instant First Paint.

import { buildAmazonUrl, getDefaultState, rankProducts, sanitizeTag } from './matcher-core.mjs';

const SVG_NS = 'http://www.w3.org/2000/svg';

const ICON_PATHS = {
  check: ['M20 6 9 17l-5-5'],
  alert: ['M12 8v4', 'M12 16h.01'],
  x: ['M18 6 6 18', 'm6 6 12 12'],
  arrowUpRight: ['M7 17 17 7', 'M7 7h10v10'],
  award: ['M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z', 'M8.21 13.89 7 23l5-3 5 3-1.21-9.12']
};

function createSvg(iconName, size = 16, className = '') {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.5');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  if (className) svg.setAttribute('class', className);
  if (iconName === 'alert') {
    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', '12');
    circle.setAttribute('cy', '12');
    circle.setAttribute('r', '10');
    svg.appendChild(circle);
  }
  for (const d of ICON_PATHS[iconName] || ICON_PATHS.check) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, String(v));
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
  return node;
}

async function loadAffiliateTag() {
  try {
    const mod = await import('../runtime-config.js');
    return sanitizeTag(mod.AMAZON_AFFILIATE_TAG);
  } catch {
    return '';
  }
}

async function hydrateMatcher() {
  const dataEl = document.getElementById('site-matcher-data');
  const controlsWrap = document.getElementById('matcher-controls');
  const bannerWrap = document.getElementById('matcher-banner');
  const cardsWrap = document.getElementById('matcher-cards');
  if (!dataEl || !controlsWrap || !bannerWrap || !cardsWrap) return;

  const config = JSON.parse(dataEl.textContent || '{}');
  const affiliateTag = await loadAffiliateTag();
  const state = getDefaultState(config.matcher);

  function render() {
    const ranked = rankProducts(config, state);
    const best = ranked[0];
    const passingCount = ranked.filter((r) => !r.eval.disqualified).length;

    bannerWrap.innerHTML = '';
    const bannerTitle = best.eval.disqualified
      ? `No single unit clears every filter — closest option: ${best.product.name}`
      : `Top match for your setup: ${best.product.name} (${best.eval.score}/100 fit)`;
    const bannerDetail = best.eval.disqualified
      ? 'Relax one filter above to view full-pass units, or check the exact spec trade-offs below.'
      : `${passingCount} of ${ranked.length} verified 2027 models pass your active criteria. ${best.product.award}.`;

    bannerWrap.append(
      el('div', {}, [
        el('h3', { text: bannerTitle }),
        el('p', { text: bannerDetail })
      ]),
      el(
        'a',
        {
          className: 'table-link',
          href: buildAmazonUrl(best.product.amazonQuery, affiliateTag),
          target: '_blank',
          rel: 'nofollow sponsored noopener'
        },
        [`Check ${best.product.shortName || best.product.name} on Amazon`, createSvg('arrowUpRight', 15)]
      )
    );

    cardsWrap.innerHTML = '';
    ranked.forEach((entry, idx) => {
      const { product, eval: ev } = entry;
      const isTop = idx === 0 && !ev.disqualified;
      const statusText = ev.disqualified
        ? 'Check constraint'
        : isTop
          ? `Top Match · ${ev.score}%`
          : `Fits Setup · ${ev.score}%`;
      const pillClass = ev.disqualified ? 'bad' : ev.status === 'warn' ? 'warn' : 'ok';

      const card = el(
        'article',
        { className: `product-card${isTop ? ' is-top' : ''}${ev.disqualified ? ' is-disqualified' : ''}` },
        [
          el('div', { className: 'card-top' }, [
            el('span', { className: 'award-label' }, [createSvg('award', 15), product.award]),
            el('span', { className: `pill ${pillClass}`, text: statusText })
          ]),
          el('div', {}, [
            el('h3', { className: 'card-title', text: product.name }),
            el('p', { className: 'card-summary', text: product.summary })
          ]),
          el(
            'div',
            { className: 'spec-grid' },
            product.specs.slice(0, 4).map((s) =>
              el('div', { className: 'spec-cell' }, [
                el('span', { className: 'spec-label', text: s.label }),
                el('span', { className: 'spec-val', text: s.value })
              ])
            )
          ),
          el(
            'div',
            { className: 'rule-box' },
            ev.checks.map((c) =>
              el('div', { className: `rule-line ${c.status}` }, [
                createSvg(c.status === 'ok' ? 'check' : c.status === 'bad' ? 'x' : 'alert', 15),
                el('span', { text: c.text })
              ])
            )
          ),
          el('ul', { className: 'notes-list' }, [
            ...product.pros.slice(0, 2).map((p) =>
              el('li', {}, [createSvg('check', 16, 'icon-ok'), el('span', { text: p })])
            ),
            el('li', {}, [createSvg('alert', 16, 'icon-warn'), el('span', { text: product.con })])
          ]),
          el('div', { className: 'cta-wrap' }, [
            el(
              'a',
              {
                className: isTop ? 'cta-btn' : 'cta-btn secondary',
                href: buildAmazonUrl(product.amazonQuery, affiliateTag),
                target: '_blank',
                rel: 'nofollow sponsored noopener'
              },
              [`Check ${product.shortName || product.name} on Amazon`, createSvg('arrowUpRight', 15)]
            )
          ])
        ]
      );
      cardsWrap.appendChild(card);
    });
  }

  // Bind existing pre-rendered controls directly in the DOM
  controlsWrap.querySelectorAll('input[data-ctrl-range]').forEach((input) => {
    const id = input.dataset.ctrlRange;
    const unit = input.dataset.unit || '';
    const out = controlsWrap.querySelector(`[data-ctrl-out="${id}"]`);
    input.addEventListener('input', () => {
      state[id] = Number(input.value);
      if (out) out.textContent = `${state[id]}${unit ? ' ' + unit : ''}`;
      render();
    });
  });

  controlsWrap.querySelectorAll('[data-ctrl-select]').forEach((group) => {
    const id = group.dataset.ctrlSelect;
    const buttons = Array.from(group.querySelectorAll('button[data-val]'));
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        state[id] = btn.dataset.val;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        render();
      });
    });
  });

  controlsWrap.querySelectorAll('input[data-ctrl-toggle]').forEach((input) => {
    const id = input.dataset.ctrlToggle;
    input.addEventListener('change', () => {
      state[id] = input.checked;
      render();
    });
  });

  // Sync outbound tags if runtime-config has an active tag
  if (affiliateTag) {
    document.querySelectorAll('a[data-amazon-q]').forEach((a) => {
      a.href = buildAmazonUrl(a.dataset.amazonQ, affiliateTag);
    });
  }
}

hydrateMatcher();
