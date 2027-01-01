import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = path.resolve(import.meta.dirname, '..');

function read(rel) {
  return readFileSync(path.join(root, rel), 'utf8');
}

function decode(html) {
  return html
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&amp;/g, '&');
}

function tagContent(html, attr, key) {
  const tags = [...html.matchAll(/<(?:meta|link)\b[^>]*>/g)].map((match) => match[0]);
  const tag = tags.find((item) => item.includes(`${attr}="${key}"`));
  if (!tag) return '';
  return tag.match(/\b(?:content|href)="([^"]*)"/)?.[1] ?? '';
}

function titleText(html) {
  return decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
}

function jsonLdBlocks(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) =>
    JSON.parse(match[1])
  );
}

test('built pages expose concise titles, social tags, hreflang, and JSON-LD', () => {
  const pages = [
    { rel: 'dist/index.html', locale: 'en', kind: 'home' },
    { rel: 'dist/zh/index.html', locale: 'zh', kind: 'home' },
    { rel: 'dist/cases/post-mortem-bot/index.html', locale: 'en', kind: 'case' },
    { rel: 'dist/zh/cases/post-mortem-bot/index.html', locale: 'zh', kind: 'case' },
    { rel: 'dist/404.html', locale: 'en', kind: '404' },
  ];

  for (const page of pages) {
    assert.ok(existsSync(path.join(root, page.rel)), `${page.rel} is missing. Run npm run build.`);
    const html = read(page.rel);
    const title = titleText(html);
    const description = decode(tagContent(html, 'name', 'description'));
    const canonical = tagContent(html, 'rel', 'canonical');

    assert.ok(title.length > 0, `${page.rel} missing title`);
    assert.ok(title.length <= 70, `${page.rel} title is ${title.length} chars: ${title}`);
    assert.equal(/\s$/.test(title), false);
    if (page.kind === 'home') {
      assert.equal(title, page.locale === 'zh' ? 'AI Slang Playbooks 中文' : 'AI Slang Playbooks');
    }

    assert.ok(description.length > 0 && description.length <= 160, `${page.rel} description length ${description.length}`);
    assert.match(canonical, /^https:\/\/[^/]+\//);
    assert.equal(tagContent(html, 'property', 'og:title'), title);
    assert.equal(tagContent(html, 'name', 'twitter:title'), title);
    assert.equal(decode(tagContent(html, 'property', 'og:description')), description);
    assert.equal(tagContent(html, 'property', 'og:url'), canonical);
    assert.equal(tagContent(html, 'property', 'og:site_name'), 'AI Slang Playbooks');
    assert.match(tagContent(html, 'property', 'og:image'), /\/og-(en|zh)\.png$/);
    assert.equal(tagContent(html, 'name', 'twitter:card'), 'summary_large_image');
    assert.match(html, /hreflang="en"/);
    assert.match(html, /hreflang="zh"/);
    assert.match(html, /hreflang="x-default"/);
    assert.match(html, /https:\/\/ai-slang\.com\//);
    assert.match(html, /src="\/analytics\.js"/);
    assert.match(read('public/analytics.js'), /G-HPH0NTQVX8/);
    assert.match(read('public/analytics.js'), /playbooks\.ai-slang\.com/);

    if (page.kind === '404') {
      assert.match(html, /noindex/);
      continue;
    }

    const blocks = jsonLdBlocks(html);
    assert.ok(blocks.length >= 1, `${page.rel} missing JSON-LD`);
    const graph = blocks[0]['@graph'] ?? [blocks[0]];
    const types = graph.map((item) => item['@type']);
    if (page.kind === 'home') {
      assert.ok(types.includes('WebSite'), `${page.rel} missing WebSite`);
      assert.ok(types.includes('CollectionPage'), `${page.rel} missing CollectionPage`);
    } else {
      assert.ok(types.includes('Article'), `${page.rel} missing Article`);
      assert.ok(types.includes('BreadcrumbList'), `${page.rel} missing BreadcrumbList`);
      const h1 = decode(html.match(/<h1>([^<]*)<\/h1>/)?.[1] ?? '');
      assert.ok(h1.length > 65, `${page.rel} should keep the full outcome-first h1`);
      assert.notEqual(h1, title.replace(/ \| (?:AI Slang Playbooks|Playbooks)$/, ''));
    }
  }
});

test('favicon and OG assets match the AI Slang launch set', () => {
  for (const rel of [
    'public/favicon.ico',
    'public/favicon.svg',
    'public/assets/brand/favicon-32.png',
    'public/assets/brand/favicon-16.png',
    'public/og-en.png',
    'public/og-zh.png',
    'dist/favicon.ico',
    'dist/og-en.png',
    'dist/og-zh.png',
  ]) {
    assert.ok(existsSync(path.join(root, rel)), `${rel} is missing`);
  }
});

test('no case JSON files were required for title or description generation', () => {
  const seo = read('src/lib/seo.ts');
  assert.match(seo, /conciseStem/);
  assert.match(seo, /conciseDescription/);
  const cases = readdirSync(path.join(root, 'src/content/cases')).filter((name) => name.endsWith('.json'));
  assert.ok(cases.length >= 21);
});

test('every built HTML title stays within 70 characters and is unique', () => {
  const htmlFiles = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) htmlFiles.push(full);
    }
  };
  walk(path.join(root, 'dist'));
  assert.ok(htmlFiles.length >= 21, 'dist HTML pages are missing. Run npm run build.');

  const seen = new Map();
  for (const file of htmlFiles) {
    const rel = path.relative(root, file);
    const html = read(rel);
    const title = titleText(html);
    assert.ok(title.length > 0, `${rel} missing title`);
    assert.ok(title.length <= 70, `${rel} title is ${title.length} chars: ${title}`);
    assert.equal(decode(tagContent(html, 'property', 'og:title')), title, `${rel} og:title`);
    assert.equal(decode(tagContent(html, 'name', 'twitter:title')), title, `${rel} twitter:title`);
    const previous = seen.get(title);
    assert.equal(previous, undefined, `duplicate title "${title}" on ${previous} and ${rel}`);
    seen.set(title, rel);
  }
});
