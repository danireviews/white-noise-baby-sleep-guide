import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { buildAmazonUrl, getDefaultState, rankProducts } from '../src/assets/matcher-core.mjs';
import { buildSite } from '../scripts/build.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('data/site.json has valid 2027 schema and zero hardcoded affiliate tags', async () => {
  const raw = await fs.readFile(path.join(rootDir, 'data', 'site.json'), 'utf8');
  assert.ok(!raw.includes('retrobowlme-20'), 'Hardcoded affiliate tag found in site.json');
  assert.ok(!raw.includes('tag='), 'tag= found in site.json');
  assert.ok(!raw.includes('YOURTAG'), 'YOURTAG placeholder found in site.json');
  assert.ok(!raw.includes('2026'), 'Stale year 2026 found in site.json');

  const site = JSON.parse(raw);
  assert.ok(site.brand && site.repoSlug);
  assert.equal(site.products.length, 4);
  assert.ok(site.matcher.controls.length >= 3);
  assert.ok(site.matcher.rules.length >= 3);
  assert.ok(site.tableColumns.length >= 4);
  assert.equal(site.versus.dimensions.length, 6);
  assert.equal(site.accessories.length, 3);
  assert.ok(site.faqs.length >= 4);
  assert.ok(site.buyingGuide.sections.length >= 3);

  const ranked = rankProducts(site, getDefaultState(site.matcher));
  assert.equal(ranked.length, 4);
  for (const r of ranked) {
    assert.ok(r.eval.score >= 5 && r.eval.score <= 99);
  }
});

test('static SEO build produces 4 pure-HTML pages with ZERO iframes, valid JSON-LD, sitemap, and dynamic tag injection', async () => {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'seo-site-test-'));
  try {
    await buildSite({ outDir: tmpDir, tag: 'sample-20', siteUrl: 'https://example.github.io/test-site' });

    for (const page of ['index.html', 'compare.html', 'buying-guide.html', 'disclosure.html']) {
      const html = await fs.readFile(path.join(tmpDir, page), 'utf8');
      assert.ok(!/<iframe\b/i.test(html), `${page} must not contain any <iframe>`);
      assert.ok(!/<frame\b/i.test(html), `${page} must not contain any <frame>`);
      assert.ok(/<h1\b[^>]*>/.test(html), `${page} missing <h1>`);
      assert.ok(/<meta name="description" content="[^"]{40,}">/.test(html), `${page} missing meta description`);
      assert.ok(/<link rel="canonical" href="https:\/\/example\.github\.io\/test-site\//.test(html), `${page} missing canonical`);
      assert.ok(/<meta property="og:image" content="https:\/\/example\.github\.io\/test-site\/assets\/hero\.jpg">/.test(html), `${page} missing og:image`);

      const ldMatch = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
      assert.ok(ldMatch, `${page} missing JSON-LD`);
      const ld = JSON.parse(ldMatch[1]);
      assert.equal(ld['@context'], 'https://schema.org');
      assert.ok(Array.isArray(ld['@graph']) && ld['@graph'].length >= 2);
    }

    const indexHtml = await fs.readFile(path.join(tmpDir, 'index.html'), 'utf8');
    assert.ok(indexHtml.includes('"@type":"FAQPage"'), 'index.html missing FAQPage schema');
    assert.ok(indexHtml.includes('"@type":"ItemList"'), 'index.html missing ItemList schema');
    assert.ok(indexHtml.includes('tag=sample-20'), 'index.html missing injected affiliate tag');
    assert.ok(indexHtml.includes('rel="nofollow sponsored noopener"'), 'index.html missing sponsored rel');
    assert.ok(indexHtml.includes('fetchpriority="high"'), 'index.html hero img missing fetchpriority');

    const sitemap = await fs.readFile(path.join(tmpDir, 'sitemap.xml'), 'utf8');
    assert.ok(sitemap.includes('compare.html') && sitemap.includes('buying-guide.html') && sitemap.includes('disclosure.html'));

    const robots = await fs.readFile(path.join(tmpDir, 'robots.txt'), 'utf8');
    assert.ok(robots.includes('Sitemap: https://example.github.io/test-site/sitemap.xml'));

    const heroStat = await fs.stat(path.join(tmpDir, 'assets', 'hero.jpg'));
    assert.ok(heroStat.size > 20000, 'hero.jpg missing or too small');
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});

test('buildAmazonUrl appends tag only when valid', () => {
  assert.equal(buildAmazonUrl('Test Product', 'abc-20'), 'https://www.amazon.com/s?k=Test+Product&tag=abc-20');
  assert.equal(buildAmazonUrl('Test Product', ''), 'https://www.amazon.com/s?k=Test+Product');
});
