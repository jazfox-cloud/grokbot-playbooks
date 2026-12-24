export const siteConfig = {
  name: 'AI Slang Playbooks',
  parentName: 'AI Slang',
  parentUrl: 'https://ai-slang.com/',
  tagline: {
    en: 'Copy-ready Grok Bot playbooks from real X posts',
    zh: '可抄作业的 Grok Bot 实战案例库 / Playbook',
  },
  description: {
    en: 'Browse copy-ready Grok Bot playbooks from real community posts: workflows, prompt templates, and connector patterns you can reuse on AI Slang.',
    zh: 'AI Slang Playbooks 是 AI Slang 的 Grok Bot 实战案例库。这里根据真实社区帖子整理可直接抄用的工作流、提示词模板和连接器用法，方便你按自己的任务改写后复用，并保留原作者与来源帖文说明，适合先搜索再打开案例。',
  },
  defaultLocale: 'en' as const,
  locales: ['en', 'zh'] as const,
  ads: {
    enabled: false,
  },
  analytics: {
    measurementId: 'G-HPH0NTQVX8',
    productionHost: 'playbooks.ai-slang.com',
  },
};

export type Locale = (typeof siteConfig.locales)[number];

export function localePath(locale: Locale, path = ''): string {
  const clean = path.replace(/^\/+|\/+$/g, '');
  if (locale === 'en') {
    return clean ? `/${clean}/` : '/';
  }
  return clean ? `/zh/${clean}/` : '/zh/';
}

export function alternateLocale(locale: Locale): Locale {
  return locale === 'en' ? 'zh' : 'en';
}
