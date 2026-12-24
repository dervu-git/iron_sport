/** Проверки SEO собранной статики: мета-теги, canonical, разметка Schema.org, sitemap и robots.txt. */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
const SITE = 'https://sport.h1n.ru';
const errors = [];

function fail(message) {
  errors.push(message);
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function decode(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

function parseMeta(html) {
  const map = new Map();
  for (const match of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = match[0];
    const key = /(?:name|property)="([^"]+)"/i.exec(tag)?.[1];
    const content = /content="([^"]*)"/i.exec(tag)?.[1];
    if (key && content !== undefined) map.set(key.toLowerCase(), decode(content));
  }
  return map;
}

function pathFromFile(rel) {
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

const EXPECTED_NOINDEX = new Set(['/diary/', '/progress/', '/404.html']);
const VERIFICATION_FILE = /^(?:google[0-9a-f]+|yandex_[0-9a-f]+)\.html$/i;
// Файлы подтверждения прав поисковиков (Google/Yandex) — служебные, не страницы сайта.
const htmlFiles = walk(dist).filter(
  (file) => file.endsWith('.html') && !VERIFICATION_FILE.test(file.split(/[\\/]/).pop() ?? ''),
);
const titles = new Map();
const descriptions = new Map();
const indexablePaths = new Set();
const articlePaths = new Set();

for (const file of htmlFiles) {
  const rel = relative(dist, file).replace(/\\/g, '/');
  const path = pathFromFile(rel);
  const html = readFileSync(file, 'utf8');
  const meta = parseMeta(html);

  const robots = meta.get('robots') ?? '';
  const isNoindex = /noindex/i.test(robots);
  if (EXPECTED_NOINDEX.has(path)) {
    if (!isNoindex) fail(`${path}: должен быть noindex`);
  } else if (isNoindex) {
    fail(`${path}: неожиданный noindex`);
  }
  if (isNoindex) continue;

  indexablePaths.add(path);

  const title = decode(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? '').trim();
  const description = meta.get('description') ?? '';
  const canonical = /<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/i.exec(html)?.[1] ?? '';
  const expectedCanonical = `${SITE}${path}`;

  if (!robots.includes('index') || !robots.includes('follow')) fail(`${path}: robots должен разрешать индексацию`);
  if (title.length < 10 || title.length > 140) fail(`${path}: длина title ${title.length}`);
  if (description.length < 50 || description.length > 320) fail(`${path}: длина description ${description.length}`);
  if (canonical !== expectedCanonical) fail(`${path}: canonical ${canonical || 'нет'} (ожидался ${expectedCanonical})`);
  if (meta.get('og:url') !== expectedCanonical) fail(`${path}: og:url не совпадает с canonical`);
  if (!meta.get('og:title') || !meta.get('og:description')) fail(`${path}: нет og:title/og:description`);
  if (!/^https:\/\/sport\.h1n\.ru\//.test(meta.get('og:image') ?? '')) fail(`${path}: нет абсолютного og:image`);
  if (meta.get('og:image:width') !== '1200' || meta.get('og:image:height') !== '630') {
    fail(`${path}: не указаны размеры og:image 1200×630`);
  }
  if (!meta.get('og:type')) fail(`${path}: нет og:type`);

  if (titles.has(title)) fail(`${path}: title совпадает с ${titles.get(title)}`);
  else titles.set(title, path);
  if (descriptions.has(description)) fail(`${path}: description совпадает с ${descriptions.get(description)}`);
  else descriptions.set(description, path);

  const withoutAssets = html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
  const h1Count = (withoutAssets.match(/<h1\b/gi) ?? []).length;
  if (h1Count !== 1) fail(`${path}: H1 на странице ${h1Count}`);

  const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (ldBlocks.length === 0) fail(`${path}: нет JSON-LD`);
  const types = new Set();
  for (const block of ldBlocks) {
    let parsed;
    try {
      parsed = JSON.parse(block);
    } catch {
      fail(`${path}: некорректный JSON-LD`);
      continue;
    }
    if (parsed['@context'] !== 'https://schema.org') fail(`${path}: JSON-LD без @context schema.org`);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    for (const item of list) {
      if (typeof item['@type'] === 'string') types.add(item['@type']);
      if (!item['@type']) fail(`${path}: элемент JSON-LD без @type`);
    }
  }
  const pageTypes = ['WebPage', 'CollectionPage', 'AboutPage'];
  if (![...types].some((type) => pageTypes.includes(type))) fail(`${path}: нет WebPage/CollectionPage/AboutPage в JSON-LD`);
  if (!types.has('BreadcrumbList') && path !== '/') fail(`${path}: нет BreadcrumbList в JSON-LD`);

  if (types.has('Article')) articlePaths.add(path);
}

// Главная: WebSite + Organization + WebPage.
const homeHtml = readFileSync(join(dist, 'index.html'), 'utf8');
for (const type of ['WebSite', 'Organization', 'WebPage']) {
  if (!homeHtml.includes(`"@type":"${type}"`)) fail(`/: нет JSON-LD ${type}`);
}

// Карточки упражнений и рецептов: HowTo / Recipe.
const exerciseHtml = readFileSync(join(dist, 'exercises', 'barbell-squat', 'index.html'), 'utf8');
if (!exerciseHtml.includes('"@type":"HowTo"')) fail('/exercises/barbell-squat/: нет JSON-LD HowTo');
const recipeHtml = readFileSync(join(dist, 'recipes', 'oatmeal-peanut-butter', 'index.html'), 'utf8');
if (!recipeHtml.includes('"@type":"Recipe"')) fail('/recipes/oatmeal-peanut-butter/: нет JSON-LD Recipe');

// Sitemap: все индексируемые страницы, без noindex, с lastmod у статей.
const sitemapFiles = readdirSync(dist).filter((name) => /^sitemap-\d+\.xml$/.test(name));
if (sitemapFiles.length === 0) fail('В dist нет sitemap-*.xml');
const sitemapEntries = new Map();
for (const file of sitemapFiles) {
  const xml = readFileSync(join(dist, file), 'utf8');
  for (const match of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const block = match[1];
    const loc = /<loc>([^<]+)<\/loc>/.exec(block)?.[1];
    if (!loc) continue;
    const lastmod = /<lastmod>([^<]+)<\/lastmod>/.exec(block)?.[1] ?? '';
    sitemapEntries.set(decodeURIComponent(new URL(loc).pathname), lastmod);
  }
}
for (const path of EXPECTED_NOINDEX) {
  if (sitemapEntries.has(path)) fail(`sitemap: noindex-страница ${path} не должна попадать в sitemap`);
}
for (const path of indexablePaths) {
  if (!sitemapEntries.has(path)) fail(`sitemap: нет страницы ${path}`);
}
for (const path of sitemapEntries.keys()) {
  if (!indexablePaths.has(path)) fail(`sitemap: лишняя или noindex-страница ${path}`);
}
for (const path of articlePaths) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(sitemapEntries.get(path) ?? '')) fail(`sitemap: у статьи ${path} нет корректного lastmod`);
}

// robots.txt и RSS.
const robotsTxt = readFileSync(join(dist, 'robots.txt'), 'utf8');
if (!robotsTxt.includes(`Sitemap: ${SITE}/sitemap-index.xml`)) fail('robots.txt: нет ссылки на sitemap');
if (!/Allow:\s*\//.test(robotsTxt)) fail('robots.txt: нет Allow: /');
if (!existsSync(join(dist, 'rss.xml'))) fail('В dist нет rss.xml');

console.log(`SEO-проверка: HTML-страниц ${htmlFiles.length}, индексируемых ${indexablePaths.size}, статей ${articlePaths.size}, URL в sitemap ${sitemapEntries.size}`);
if (errors.length) {
  console.log(`Ошибок: ${errors.length}`);
  for (const error of errors.slice(0, 40)) console.log('  - ' + error);
  process.exitCode = 1;
} else {
  console.log('Ошибок нет: мета-теги, canonical, JSON-LD, sitemap и robots.txt в порядке.');
}
