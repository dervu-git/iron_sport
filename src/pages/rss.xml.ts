import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../data/taxonomy';
import { articlePath, sortByDate } from '../lib/content';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const base = (site ?? new URL(SITE.url)).href.replace(/\/$/, '');
  const all = sortByDate(await getCollection('articles'));
  const articles = all.slice(0, 50);
  const lastBuildDate = (all[0] ? (all[0].data.updatedAt ?? all[0].data.publishedAt) : new Date()).toUTCString();

  const items = articles
    .map((entry) => {
      const link = `${base}${articlePath(entry)}`;
      const pubDate = (entry.data.publishedAt ?? new Date()).toUTCString();
      return `    <item>
      <title>${escapeXml(entry.data.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(entry.data.description)}</description>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE.name)} — статьи</title>
    <link>${escapeXml(base)}/</link>
    <description>${escapeXml(SITE.description)}</description>
    <language>ru</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(base)}/rss.xml" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
