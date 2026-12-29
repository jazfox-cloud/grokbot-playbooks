import type { Locale } from '../config/site';
import { siteConfig } from '../config/site';

export const TITLE_MAX = 70;
export const TITLE_STEM_MAX = TITLE_MAX;
export const DESCRIPTION_MAX = 160;
export const TITLE_SHORT_BRAND = 'Playbooks';

const BREAK = /[\s,.;:!?，。；：、…—–\-/|]/;
const STRONG_BREAK = /[,.;:!?，。；：、…—–]/;
const SENTENCE_END = /[.!?。！？]/;
const TITLE_CLAUSE_MIN = 45;
const TITLE_STOPWORDS = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'of',
  'to',
  'for',
  'with',
  'in',
  'on',
  'at',
  'by',
  'from',
  'as',
  'but',
  'into',
  'than',
  'that',
]);

export function absoluteUrl(path: string, site: string): string {
  const base = site.replace(/\/+$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${base}${p}`;
}

function collapse(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function trimTrailingBreaks(text: string): string {
  return text.replace(/[\s,.;:!?，。；：、…—–\-/|]+$/g, '').trim();
}

function isDigit(char: string): boolean {
  return char >= '0' && char <= '9';
}

/** True when `index` is a safe title break, ignoring decimals, times, and hyphenated words. */
function isTitleBreakAt(text: string, index: number, strongOnly = false): boolean {
  const char = text[index] ?? '';
  if (!char) return false;
  const prev = text[index - 1] ?? '';
  const next = text[index + 1] ?? '';
  if (char === '.' && isDigit(prev) && isDigit(next)) return false;
  if (char === ':' && isDigit(prev) && isDigit(next)) return false;
  if ((char === '-' || char === '–') && /[0-9A-Za-z]/.test(prev) && /[0-9A-Za-z]/.test(next)) {
    return false;
  }
  return (strongOnly ? STRONG_BREAK : BREAK).test(char);
}

function findTitleCut(text: string, max: number, strongOnly: boolean): number | undefined {
  for (let i = max; i >= Math.floor(max * 0.55); i -= 1) {
    if (isTitleBreakAt(text, i - 1, strongOnly)) return i - 1;
  }
  return undefined;
}

function trimUnclosedGroup(text: string): string {
  const pairs: Array<[string, string]> = [
    ['(', ')'],
    ['（', '）'],
    ['[', ']'],
    ['「', '」'],
  ];
  let stem = text;
  for (const [open, close] of pairs) {
    const opened = stem.split(open).length - 1;
    const closed = stem.split(close).length - 1;
    if (opened <= closed) continue;
    const cut = stem.lastIndexOf(open);
    if (cut > 0) stem = trimTrailingBreaks(stem.slice(0, cut));
  }
  return stem;
}

function trimTrailingStopwords(text: string): string {
  let stem = trimTrailingBreaks(text);
  while (true) {
    const parts = stem.split(' ');
    if (parts.length < 4) break;
    const last = parts[parts.length - 1]?.replace(/^["“]|["”]$/g, '').toLowerCase() ?? '';
    if (!TITLE_STOPWORDS.has(last)) break;
    parts.pop();
    stem = trimTrailingBreaks(parts.join(' '));
  }
  return stem;
}

function polishTitleStem(stem: string, original: string): string {
  let next = trimUnclosedGroup(stem);
  next = trimTrailingStopwords(next);
  if (next.endsWith(' Grok') && original.startsWith(`${next} Bot`)) {
    next = trimTrailingStopwords(next.slice(0, -' Grok'.length));
  }
  return next;
}

/** Shorten text to `max` characters without cutting a Latin word in half. */
export function conciseStem(text: string, max = TITLE_STEM_MAX): string {
  const clean = collapse(text);
  if (clean.length <= max) return clean;

  let cut = findTitleCut(clean, max, true);
  if (cut !== undefined) {
    const clause = polishTitleStem(trimTrailingBreaks(clean.slice(0, cut)), clean);
    if (clause.length < TITLE_CLAUSE_MIN) cut = undefined;
  }
  if (cut === undefined) cut = findTitleCut(clean, max, false) ?? max;

  if (cut === max) {
    const slice = clean.slice(0, max);
    const space = slice.lastIndexOf(' ');
    const next = clean[max] ?? '';
    const last = slice[slice.length - 1] ?? '';
    if (space >= Math.floor(max * 0.45)) {
      cut = space;
    } else if (/[0-9A-Za-z]/.test(last) && /[\u3400-\u9fff]/.test(next) && space >= 0) {
      cut = space;
    }
  }

  const stem = polishTitleStem(trimTrailingBreaks(clean.slice(0, cut)), clean);
  return stem.length > 0 ? stem : clean.slice(0, max).trim();
}

export function conciseDescription(text: string, max = DESCRIPTION_MAX): string {
  const clean = collapse(text);
  if (clean.length <= max) return clean;

  let cut = max;
  for (let i = max; i >= 120; i -= 1) {
    if (SENTENCE_END.test(clean[i - 1] ?? '')) {
      cut = i;
      break;
    }
  }

  if (cut === max) {
    for (let i = max; i >= 120; i -= 1) {
      if (BREAK.test(clean[i - 1] ?? '')) {
        cut = i - 1;
        break;
      }
    }
  }

  if (cut === max) {
    const slice = clean.slice(0, max);
    const space = slice.lastIndexOf(' ');
    if (space >= 100) cut = space;
  }

  const stem = trimTrailingBreaks(clean.slice(0, cut));
  return stem.length > 0 ? stem : clean.slice(0, max).trim();
}

function withBrand(stem: string, brand: string): string {
  return `${stem} | ${brand}`;
}

export function homeTitle(locale: Locale): string {
  return locale === 'zh' ? `${siteConfig.name} 中文` : siteConfig.name;
}

/**
 * Build a document title that stays within TITLE_MAX.
 * Keep the full brand when it fits, otherwise a short brand, otherwise the page stem alone.
 */
export function pageTitle(page: string | undefined, locale: Locale): string {
  if (!page) return homeTitle(locale);

  const clean = collapse(page);
  const fullBrand = withBrand(clean, siteConfig.name);
  if (fullBrand.length <= TITLE_MAX) return fullBrand;

  const shortBrand = withBrand(clean, TITLE_SHORT_BRAND);
  if (shortBrand.length <= TITLE_MAX) return shortBrand;

  if (clean.length <= TITLE_MAX) return clean;

  return conciseStem(clean, TITLE_MAX);
}

export function htmlLang(locale: Locale): string {
  return locale === 'zh' ? 'zh-Hans' : 'en';
}

export function ogImagePath(locale: Locale): string {
  return locale === 'zh' ? '/og-zh.png' : '/og-en.png';
}

export function ogImageAlt(locale: Locale): string {
  return locale === 'zh'
    ? `${siteConfig.name}，AI Slang 的 Grok Bot 实战案例库`
    : `${siteConfig.name}, copy-ready Grok Bot playbooks from AI Slang`;
}

export function hreflangLinks(
  site: string,
  enPath: string,
  zhPath: string
): { hreflang: string; href: string }[] {
  return [
    { hreflang: 'en', href: absoluteUrl(enPath, site) },
    { hreflang: 'zh', href: absoluteUrl(zhPath, site) },
    { hreflang: 'x-default', href: absoluteUrl(enPath, site) },
  ];
}

export function websiteJsonLd(site: string, locale: Locale, description: string) {
  const url = absoluteUrl(locale === 'zh' ? '/zh/' : '/', site);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        name: siteConfig.name,
        url: absoluteUrl('/', site),
        inLanguage: htmlLang(locale),
        publisher: {
          '@type': 'Organization',
          name: siteConfig.parentName,
          url: siteConfig.parentUrl,
        },
      },
      {
        '@type': 'CollectionPage',
        name: siteConfig.name,
        description,
        url,
        inLanguage: htmlLang(locale),
        isPartOf: {
          '@type': 'WebSite',
          name: siteConfig.name,
          url: absoluteUrl('/', site),
        },
      },
    ],
  };
}

export function caseJsonLd(options: {
  site: string;
  locale: Locale;
  title: string;
  description: string;
  canonical: string;
  image: string;
  datePublished: string;
  authorName: string;
  homeUrl: string;
}) {
  const { site, locale, title, description, canonical, image, datePublished, authorName, homeUrl } =
    options;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: title,
        description,
        datePublished,
        inLanguage: htmlLang(locale),
        image,
        mainEntityOfPage: canonical,
        author: {
          '@type': 'Person',
          name: authorName,
        },
        publisher: {
          '@type': 'Organization',
          name: siteConfig.parentName,
          url: siteConfig.parentUrl,
        },
        isPartOf: {
          '@type': 'WebSite',
          name: siteConfig.name,
          url: absoluteUrl('/', site),
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: siteConfig.parentName,
            item: siteConfig.parentUrl,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: siteConfig.name,
            item: homeUrl,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: title,
            item: canonical,
          },
        ],
      },
    ],
  };
}
