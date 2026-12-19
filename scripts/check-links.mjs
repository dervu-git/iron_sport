/**
 * Проверка внешних ссылок из контента (источники статей и упражнений).
 * Запуск: node scripts/check-links.mjs [--write]
 * Некоторые издатели блокируют автоматические запросы (403/429) — такие ссылки
 * помечаются как «проверить вручную», а не как битые.
 */
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const content = join(root, 'src', 'content');

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const urls = new Map();
function add(url, source) {
  if (!urls.has(url)) urls.set(url, []);
  urls.get(url).push(source);
}

for (const file of walk(join(content, 'articles')).filter((f) => f.endsWith('.md'))) {
  const text = readFileSync(file, 'utf8');
  for (const match of text.matchAll(/^\s+-?\s*url:\s*["']?(https?:\/\/[^\s"']+)["']?/gm)) {
    add(match[1], file.slice(content.length + 1).replace(/\\/g, '/'));
  }
}
for (const file of walk(join(content, 'exercises')).filter((f) => f.endsWith('.json'))) {
  const data = JSON.parse(readFileSync(file, 'utf8'));
  for (const source of data.sources ?? []) add(source.url, `exercises/${file.split(/[\\/]/).pop()}`);
}

const list = [...urls.keys()];
console.log(`Уникальных ссылок: ${list.length}`);

const results = new Map();
let cursor = 0;
const CONCURRENCY = 6;

async function check(url) {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    const response = await fetch(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; IRON.SPORT link checker; +https://sport.h1n.ru)',
        Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
      },
    });
    clearTimeout(timer);
    results.set(url, { status: response.status, final: response.url });
  } catch (error) {
    results.set(url, { status: 0, error: String(error?.message ?? error) });
  }
}

async function worker() {
  while (cursor < list.length) {
    const index = cursor++;
    await check(list[index]);
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const groups = { ok: [], blocked: [], broken: [] };
for (const url of list) {
  const result = results.get(url) ?? { status: 0 };
  if (result.status >= 200 && result.status < 400) groups.ok.push({ url, ...result });
  else if ([401, 403, 429, 503].includes(result.status)) groups.blocked.push({ url, ...result });
  else groups.broken.push({ url, ...result, usedIn: urls.get(url) });
}

console.log(`OK: ${groups.ok.length}, заблокировано издателем (проверить вручную): ${groups.blocked.length}, требуют внимания: ${groups.broken.length}`);
if (groups.blocked.length) {
  console.log('\nЗаблокированные автоматические запросы:');
  for (const item of groups.blocked) console.log(`  ${item.status} ${item.url}`);
}
if (groups.broken.length) {
  console.log('\nПроблемные ссылки:');
  for (const item of groups.broken) console.log(`  ${item.status} ${item.url} (${item.error ?? ''})\n    → ${item.usedIn.join(', ')}`);
}
if (process.argv.includes('--write')) {
  writeFileSync(join(root, 'link-check-report.json'), JSON.stringify({ checkedAt: new Date().toISOString(), ...groups }, null, 2));
}
process.exitCode = groups.broken.length ? 1 : 0;
