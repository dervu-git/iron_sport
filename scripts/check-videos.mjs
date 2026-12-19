/**
 * Проверка роликов YouTube из src/data/videos.ts:
 *  - доступность и встраиваемость через oEmbed (200 + author_name/title);
 *  - embed-страница youtube-nocookie.com отвечает 200;
 *  - сверка названия и канала (предупреждение при расхождении).
 * Запуск: node scripts/check-videos.mjs   (или npm run check:videos)
 */
import { createServer } from 'vite';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const server = await createServer({ root, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });

function normalize(value) {
  return String(value)
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[^a-z0-9а-яё]+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

try {
  const { VIDEOS } = await server.ssrLoadModule('/src/data/videos.ts');
  const entries = Object.entries(VIDEOS);
  console.log(`Роликов в videos.ts: ${entries.length}`);
  let failed = 0;
  let warned = 0;
  for (const [slug, video] of entries) {
    const notes = [];
    let ok = true;
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(`https://www.youtube.com/oembed?url=${encodeURIComponent(video.url)}&format=json`, {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; IRON.SPORT video checker)' },
      });
      clearTimeout(timer);
      if (res.status !== 200) {
        ok = false;
        notes.push(`oEmbed ${res.status}`);
      } else {
        const data = await res.json();
        if (!data.title || !data.author_name) {
          ok = false;
          notes.push('oEmbed без title/author_name (встраивание, вероятно, отключено)');
        } else {
          const t1 = normalize(video.title);
          const t2 = normalize(data.title);
          if (!t1.includes(t2) && !t2.includes(t1) && t1.slice(0, 18) !== t2.slice(0, 18)) {
            notes.push(`название отличается: в базе «${video.title}», в YouTube «${data.title}»`);
            warned += 1;
          }
          const c1 = normalize(video.channel);
          const c2 = normalize(data.author_name);
          if (!c1.includes(c2) && !c2.includes(c1)) {
            notes.push(`канал отличается: в базе «${video.channel}», в YouTube «${data.author_name}»`);
            warned += 1;
          }
        }
      }
    } catch (error) {
      ok = false;
      notes.push(`ошибка запроса: ${error.message}`);
    }
    try {
      const r = await fetch(`https://www.youtube-nocookie.com/embed/${video.youtubeId}`, { headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (r.status !== 200) notes.push(`embed ${r.status}`);
    } catch (error) {
      notes.push(`embed ошибка: ${error.message}`);
    }
    if (!ok) failed += 1;
    console.log(`${ok ? 'OK ' : 'FAIL'} ${slug} (${video.youtubeId})${notes.length ? ' — ' + notes.join('; ') : ''}`);
    await new Promise((r) => setTimeout(r, 150));
  }
  console.log(`\nИтого: ${entries.length}, ошибок: ${failed}, предупреждений: ${warned}`);
  process.exitCode = failed > 0 ? 1 : 0;
} finally {
  await server.close();
}
