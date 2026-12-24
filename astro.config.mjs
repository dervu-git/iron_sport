// @ts-check
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

const ARTICLES_DIR = fileURLToPath(new URL('./src/content/articles', import.meta.url));
const HUB_BY_CATEGORY = {
  hormones: 'hormones',
  biomechanics: 'biomechanics',
  mfr: 'mfr',
  training: 'articles',
  nutrition: 'articles',
  recovery: 'articles',
};

/** Карта «путь статьи → дата обновления» для lastmod в sitemap. */
function collectArticleLastmod() {
  /** @type {Map<string, string>} */
  const map = new Map();
  for (const entry of readdirSync(ARTICLES_DIR, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const category = /** @type {keyof typeof HUB_BY_CATEGORY} */ (entry.name);
    const hub = HUB_BY_CATEGORY[category];
    if (!hub) continue;
    const dir = join(ARTICLES_DIR, entry.name);
    for (const file of readdirSync(dir)) {
      if (!file.endsWith('.md')) continue;
      const text = readFileSync(join(dir, file), 'utf8');
      const date =
        /^updatedAt:\s*(\d{4}-\d{2}-\d{2})/m.exec(text)?.[1] ??
        /^publishedAt:\s*(\d{4}-\d{2}-\d{2})/m.exec(text)?.[1];
      if (date) map.set(`/${hub}/${file.replace(/\.md$/, '')}/`, date);
    }
  }
  return map;
}

const articleLastmod = collectArticleLastmod();
// Страницы с noindex не попадают в sitemap.
const NOINDEX_PATHS = new Set(['/diary/', '/progress/', '/404/', '/404.html']);
const HIGH_PRIORITY = new Set(['/hormones/', '/biomechanics/', '/mfr/', '/articles/', '/exercises/', '/recipes/']);
const LOW_PRIORITY = new Set(['/about/', '/privacy/', '/terms/']);

// Рабочий домен сайта. При смене адреса обновите также SITE.url в src/data/taxonomy.ts
// и Sitemap в public/robots.txt.
export default defineConfig({
  site: 'https://sport.h1n.ru',
  trailingSlash: 'always',
  build: {
    // Стили встраиваются в HTML: страница не остаётся без оформления, даже если внешний CSS не загрузился.
    inlineStylesheets: 'always',
  },
  integrations: [
    react(),
    sitemap({
      filter: (page) => !NOINDEX_PATHS.has(new URL(page).pathname),
      serialize: (item) => {
        const pathname = new URL(item.url).pathname;
        const lastmod = articleLastmod.get(pathname);
        if (lastmod) item.lastmod = lastmod;
        if (pathname === '/') item.priority = 1.0;
        else if (HIGH_PRIORITY.has(pathname)) item.priority = 0.9;
        else if (LOW_PRIORITY.has(pathname)) item.priority = 0.3;
        else item.priority = 0.7;
        return item;
      },
    }),
  ],
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
      wrap: true,
    },
  },
});
