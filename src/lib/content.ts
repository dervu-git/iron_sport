import type { CollectionEntry } from 'astro:content';
import { articleUrl } from '../data/taxonomy';

export function articleSlug(id: string): string {
  return id.split('/').pop() ?? id;
}

export function articlePath(entry: CollectionEntry<'articles'>): string {
  return articleUrl(entry.data.category, articleSlug(entry.id));
}

export function sortByDate<T extends { data: { publishedAt: Date; updatedAt?: Date } }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => {
    const aDate = a.data.updatedAt ?? a.data.publishedAt;
    const bDate = b.data.updatedAt ?? b.data.publishedAt;
    return bDate.getTime() - aDate.getTime();
  });
}

export interface TocItem {
  level: 2 | 3;
  text: string;
  id: string;
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 80);
}

export function extractToc(body: string): TocItem[] {
  const items: TocItem[] = [];
  const seen = new Map<string, number>();
  const lines = body.split('\n');
  let inFence = false;
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const match = /^(##|###)\s+(.+?)\s*$/.exec(line);
    if (!match) continue;
    const text = match[2].replace(/[*_`]/g, '').trim();
    const level = match[1] === '##' ? 2 : 3;
    let id = slugifyHeading(text);
    const count = seen.get(id) ?? 0;
    seen.set(id, count + 1);
    if (count > 0) id = `${id}-${count + 1}`;
    items.push({ level, text, id });
  }
  return items;
}
