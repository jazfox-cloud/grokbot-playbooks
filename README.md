# AI Slang Playbooks

Bilingual (EN / 简体中文) static playbook library of concrete Grok Bot use cases. Built with Astro (`output: 'static'`). This site is the Playbooks section of [AI Slang](https://ai-slang.com/).

**Tagline (ZH):** 可抄作业的 Grok Bot 实战案例库 / Playbook

## Local development

```bash
npm install
npm run dev
```

Other scripts:

- `npm run build` — production build to `dist/`
- `npm run preview` — preview the production build
- `npm run check` — `astro check` (TypeScript + Astro)

Site URL (canonical / sitemap) resolves as:

`process.env.SITE_URL || process.env.PUBLIC_SITE_URL || 'https://playbooks.ai-slang.com'`

## Add a case

A text-only case is still a one-file PR. A case with images must also include `public/cases/<slug>/` and a `figures` field.

1. Create `src/content/cases/<slug>.json`.
2. Match the Zod schema in `src/content.config.ts`.
3. Required fields:
   - `slug`, `publishedAt` (ISO date), `order`, `tags[]`, `connectors[]`
   - `en` / `zh`: `title`, `category`, `summary`, `whyItWorks`, `workflowSteps` (3–5), `promptTemplate`, `connectorsAndRoutines`
   - `source`: `authorHandle`, `authorName`, `postUrl`, `postedAt`, `excerpt` (faithful to the source post)
4. Keep `category` in the small fixed set (EN: Operations, Productivity, Education, Health, Finance, Development, Personal — with matching ZH names).
5. Do not invent URLs, metrics, or claims not grounded in the source post.
6. Run `npm run check` and `npm run build`.

No other files need to change for a text-only case. Leave `figures` unset. The case page and the homepage cards stay text-only: no gray placeholder, logo, or decorative illustration.

To publish author-published evidence photos with a case:

1. Add the image files under `public/cases/<slug>/`. Each `figures[].src` is an on-site path such as `/cases/<slug>/source-plan-first-chat.jpg`. Do not hotlink.
2. Set the optional top-level `figures` array. Each item has `src`, bilingual `alt` (`en` / `zh`), bilingual `caption`, and optional `card`. `card: true` chooses the homepage and Start here thumbnail. If none is marked, the first figure is used.
3. Use a figure only for the author's published evidence (a chat screenshot, an output screen, a photo of the work). Do not use logos, mascots, brand art, decorative covers, or generated illustrations. Alt text stays a short description of the image. Captions must say the image is author-published, not independently verified, not a site test, and not a product guarantee.

## Cloudflare Pages (GitHub org: jazfox-cloud)

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Framework preset | Astro (or None) |
| Env var | `SITE_URL` = `https://playbooks.ai-slang.com` (or a preview host) |

`public/_headers` ships basic security and cache headers for Pages.

`robots.txt` allows every crawler and points at `/sitemap-index.xml`. `/sitemap.xml` redirects to that index.

## Analytics

Production pages on `playbooks.ai-slang.com` use the same consent-gated GA4 measurement ID as `ai-slang.com` (`G-HPH0NTQVX8`). The tag loads only after the visitor accepts analytics. Preview hosts do not load GA4. Ad storage stays denied.

Ads stay off by default (`src/config/site.ts` → `ads.enabled: false`). When enabled, only labeled placeholder boxes render—never third-party ad scripts.
