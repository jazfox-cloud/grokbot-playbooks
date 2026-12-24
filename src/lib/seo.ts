import type { Locale } from '../config/site';
import { siteConfig } from '../config/site';

export const TITLE_STEM_MAX = 65;
export const DESCRIPTION_MAX = 160;

const BREAK = /[\s,.;:!?，。；：、…—–\-/|]/;
const SENTENCE_END = /[.!?。！？]/;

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

/** Shorten text to `max` characters without cutting a Latin word in half. */
export function conciseStem(text: string, max = TITLE_STEM_MAX): string {
  const clean = collapse(text);
  if (clean.length <= max) return clean;

  let cut = max;
  for (let i = max; i >= Math.floor(max * 0.55); i -= 1) {
    if (BREAK.test(clean[i - 1] ?? '')) {
      cut = i - 1;
      break;
    }
  }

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

  const stem = trimTrailingBreaks(clean.slice(0, cut));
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

export function pageTitle(page: string | undefined, _locale: Locale): string {
  if (!page) return siteConfig.name;
  return `${conciseStem(page)} | ${siteConfig.name}`;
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
