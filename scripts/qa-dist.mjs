/** Быстрые проверки собранной статики: свежесть сборки, отсутствие внешних ресурсов, размеры. */
import { readdirSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const newestContent = Math.max(...walk(join(root, 'src', 'content')).map((f) => statSync(f).mtimeMs));
const newestSrc = Math.max(...walk(join(root, 'src')).map((f) => statSync(f).mtimeMs));
const distTime = statSync(join(root, 'dist', 'index.html')).mtimeMs;
console.log('Сборка свежее контента:', distTime >= newestContent);
console.log('Сборка свежее всех исходников:', distTime >= newestSrc, distTime >= newestSrc ? '' : `(самый свежий файл: ${new Date(newestSrc).toISOString()})`);

const htmlFiles = walk(join(root, 'dist')).filter((f) => f.endsWith('.html'));
const externalPatterns = [
  /fonts\.googleapis/i,
  /fonts\.gstatic/i,
  /googletagmanager/i,
  /google-analytics/i,
  /i\.ytimg\.com/i,
  /<script[^>]+src=["']https?:/i,
  /<link[^>]+rel=["'](?:stylesheet|preload|modulepreload|preconnect|dns-prefetch|icon|manifest|apple-touch-icon)["'][^>]*href=["']https?:/i,
  /<link[^>]+href=["']https?:[^>]*rel=["'](?:stylesheet|preload|modulepreload|preconnect|dns-prefetch|icon|manifest|apple-touch-icon)["']/i,
  /<img[^>]+src=["']https?:/i,
  /<iframe[^>]+src=["']https?:/i,
  /<source[^>]+src=["']https?:/i,
];
const offenders = [];
for (const file of htmlFiles) {
  const text = readFileSync(file, 'utf8');
  for (const pattern of externalPatterns) {
    if (pattern.test(text)) offenders.push(`${file.slice(root.length + 1)} → ${pattern}`);
  }
}
console.log(`HTML-страниц: ${htmlFiles.length}; внешних ресурсов в разметке: ${offenders.length}`);
for (const line of offenders.slice(0, 10)) console.log('  ' + line);

let iframes = 0;
for (const file of htmlFiles) iframes += (readFileSync(file, 'utf8').match(/<iframe/g) ?? []).length;
console.log(`Тегов <iframe> в статике (должно быть 0 — видео грузится по клику): ${iframes}`);

const jsFiles = walk(join(root, 'dist')).filter((f) => f.endsWith('.js'));
const withYoutube = jsFiles.filter((f) => /youtube/.test(readFileSync(f, 'utf8')));
console.log(`JS-файлов: ${jsFiles.length}; с youtube-nocookie.com (фасад видео): ${withYoutube.length}`);
process.exitCode = offenders.length || iframes > 0 || distTime < newestContent ? 1 : 0;
