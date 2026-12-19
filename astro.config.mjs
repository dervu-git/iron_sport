// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

// Рабочий домен сайта. При смене адреса обновите также SITE.url в src/data/taxonomy.ts
// и Sitemap в public/robots.txt.
export default defineConfig({
  site: 'https://sport.h1n.ru',
  trailingSlash: 'always',
  integrations: [react(), sitemap({ filter: (page) => !page.includes('/verify/') })],
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
  markdown: {
    shikiConfig: {
      theme: 'github-dark',
      wrap: true,
    },
  },
});
