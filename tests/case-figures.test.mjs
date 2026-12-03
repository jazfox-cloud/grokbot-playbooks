import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = path.resolve(import.meta.dirname, '..');

const TEXT_ONLY_REQUIRED = ['report-writing-rules', 'snail-mail-club'];
const FIGURED = 'x-bookmarks-folders';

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
    .replace(/&amp;/g, '&');
}

function mainHtml(html, label) {
  const start = html.indexOf('<main');
  const end = html.lastIndexOf('</main>');
  assert.ok(start !== -1 && end > start, `${label} is missing <main>`);
  return html.slice(start, end);
}

function imgSrcs(html) {
  return [...html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map((match) => match[1]);
}

function metaContent(html, key) {
  const tags = [...html.matchAll(/<meta\b[^>]*>/g)].map((match) => match[0]);
  const tag = tags.find((item) => item.includes(`property="${key}"`) || item.includes(`name="${key}"`));
  return tag?.match(/\bcontent="([^"]*)"/)?.[1] ?? '';
}

function cardHtml(html, href) {
  const needle = `href="${href}"`;
  const at = html.indexOf(needle);
  assert.ok(at !== -1, `missing card ${href}`);
  const start = html.lastIndexOf('<a', at);
  const end = html.indexOf('</a>', at);
  assert.ok(start !== -1 && end > start, `unclosed card ${href}`);
  return html.slice(start, end);
}

const caseFiles = readdirSync(path.join(root, 'src/content/cases'))
  .filter((name) => name.endsWith('.json'))
  .sort();

const cases = caseFiles.map((name) => {
  const data = JSON.parse(read(path.join('src/content/cases', name)));
  return { slug: data.slug, data };
});

function builtCase(slug, locale) {
  const rel =
    locale === 'zh' ? `dist/zh/cases/${slug}/index.html` : `dist/cases/${slug}/index.html`;
  return { rel, html: read(rel) };
}

test('omitting figures still builds, and only x-bookmarks-folders is backfilled', () => {
  assert.ok(cases.length >= 21, `expected the published library, found ${cases.length} cases`);
  const slugs = new Set(cases.map((entry) => entry.slug));
  for (const slug of [FIGURED, ...TEXT_ONLY_REQUIRED]) {
    assert.ok(slugs.has(slug), `${slug} is missing from src/content/cases`);
  }

  for (const entry of cases) {
    const rel =
      entry.slug === FIGURED ? `dist/cases/${entry.slug}/index.html` : `dist/zh/cases/${entry.slug}/index.html`;
    assert.ok(read(rel).includes('<html'), `${rel} did not build. Omitting figures must not fail the build.`);
    if (entry.slug === FIGURED) {
      assert.equal(entry.data.figures.length, 2);
      assert.equal(entry.data.figures.some((figure) => 'role' in figure), false);
    } else {
      assert.equal(
        Object.hasOwn(entry.data, 'figures'),
        false,
        `${entry.slug} must stay text-only in this slice`
      );
    }
  }
});

test('case pages render figures in both locales and leave text-only cases without content images', () => {
  for (const entry of cases) {
    const figures = entry.data.figures ?? [];
    for (const locale of ['en', 'zh']) {
      const { rel, html } = builtCase(entry.slug, locale);
      const main = mainHtml(html, rel);
      const srcs = imgSrcs(main);
      const text = decode(main);
      const og = metaContent(html, 'og:image');

      assert.match(og, locale === 'zh' ? /\/og-zh\.png$/ : /\/og-en\.png$/);
      for (const figure of figures) {
        assert.equal(og.includes(figure.src), false, `${rel} must keep the site-wide brand og:image`);
      }

      if (figures.length === 0) {
        assert.equal(srcs.length, 0, `${rel} content area should have 0 <img> tags, found ${srcs.join(', ')}`);
        assert.equal(main.includes('<figure'), false, `${rel} should not render a figure`);
        continue;
      }

      assert.equal(srcs.length, figures.length, `${rel} image count`);
      figures.forEach((figure, index) => {
        assert.equal(srcs[index], figure.src, `${rel} figure order`);
        assert.ok(text.includes(figure.alt[locale]), `${rel} missing alt for ${figure.src}`);
        assert.ok(text.includes(figure.caption[locale]), `${rel} missing caption for ${figure.src}`);
      });

      const summaryAt = main.indexOf('detail-hero__summary');
      const figuresAt = main.indexOf('class="case-figures"');
      const whyAt = main.indexOf(locale === 'zh' ? '>为什么有效<' : '>Why it works<');
      assert.ok(summaryAt !== -1 && figuresAt > summaryAt && whyAt > figuresAt, `${rel} figure placement`);
      assert.equal(main.slice(figuresAt, whyAt).includes('aspect-ratio'), false, `${rel} must not crop body figures`);
    }
  }

  for (const slug of TEXT_ONLY_REQUIRED) {
    for (const locale of ['en', 'zh']) {
      const { rel, html } = builtCase(slug, locale);
      assert.equal(imgSrcs(mainHtml(html, rel)).length, 0, rel);
    }
  }
});

test('homepage and Start here cards show a thumbnail only for a case with figures', () => {
  const figured = cases.find((entry) => entry.slug === FIGURED);
  const cardSrc = (figured.data.figures.find((figure) => figure.card === true) ?? figured.data.figures[0]).src;
  assert.equal(cardSrc, '/cases/x-bookmarks-folders/source-plan-first-chat.jpg');

  for (const locale of ['en', 'zh']) {
    const rel = locale === 'zh' ? 'dist/zh/index.html' : 'dist/index.html';
    const html = read(rel);
    const main = mainHtml(html, rel);
    const prefix = locale === 'zh' ? '/zh/cases' : '/cases';

    assert.deepEqual(imgSrcs(main), [cardSrc], `${rel} should show only the evidence thumbnail`);

    const homeStart = main.slice(main.indexOf('data-home-start'), main.indexOf('</section>', main.indexOf('data-home-start')));
    assert.ok(homeStart.includes('data-home-start'), `${rel} is missing Start here`);
    assert.equal(imgSrcs(homeStart).length, 0, `${rel} Start here cases have no figures, so those cards stay text-only`);

    for (const entry of cases) {
      const block = cardHtml(main, `${prefix}/${entry.slug}/`);
      if (entry.slug === FIGURED) {
        assert.deepEqual(imgSrcs(block), [cardSrc]);
        assert.ok(decode(block).includes(entry.data.figures[0].alt[locale]));
      } else {
        assert.equal(imgSrcs(block).length, 0, `${rel} ${entry.slug} must stay a text-only card`);
      }
    }
  }
});

test('case-figure CSS crops cards at 16:9 and leaves body images at their own ratio', () => {
  const css = read('src/styles/global.css');
  assert.match(css, /\.card-img\s*\{[^}]*aspect-ratio:\s*16\s*\/\s*9/s);
  assert.match(css, /\.card-img img\s*\{[^}]*object-fit:\s*cover/s);
  assert.match(css, /\.case-figures img\s*\{[^}]*width:\s*100%[^}]*height:\s*auto/s);
  assert.match(css, /\.case-figures figcaption\s*\{/);
});
