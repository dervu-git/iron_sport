/**
 * Подбор кандидатов YouTube для карточек упражнений (служебный скрипт, не часть сайта).
 * Запуск: node scripts/research-videos.mjs [--only slug1,slug2]
 * Результат: .preview/yt-candidates.json + краткий список в консоль.
 */
import { writeFile, mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, '.preview');
await mkdir(outDir, { recursive: true });

export const QUERIES = {
  'barbell-squat': 'barbell back squat proper form technique',
  'goblet-squat': 'goblet squat proper form',
  'leg-press': 'leg press machine proper form',
  'bulgarian-split-squat': 'bulgarian split squat proper form',
  lunges: 'forward lunge dumbbell proper form',
  'romanian-deadlift': 'romanian deadlift barbell proper form',
  'dumbbell-rdl': 'dumbbell romanian deadlift proper form',
  'conventional-deadlift': 'conventional deadlift proper form technique',
  'lying-leg-curl': 'lying leg curl machine proper form',
  'leg-extension': 'leg extension machine proper form',
  'standing-calf-raise': 'standing calf raise proper form',
  'glute-bridge': 'glute bridge proper form',
  'bench-press': 'barbell bench press proper form',
  'incline-dumbbell-press': 'incline dumbbell press proper form',
  'push-ups': 'push up proper form',
  'dumbbell-fly': 'dumbbell chest fly proper form',
  'cable-crossover': 'cable crossover chest proper form',
  dips: 'parallel bar dips proper form',
  'bent-over-row': 'barbell bent over row proper form',
  'one-arm-dumbbell-row': 'one arm dumbbell row proper form',
  'pull-ups': 'pull up proper form',
  'lat-pulldown': 'lat pulldown proper form',
  'seated-cable-row': 'seated cable row proper form',
  'face-pull': 'face pull proper form',
  shrugs: 'dumbbell shrug proper form',
  'overhead-press': 'standing barbell overhead press proper form',
  'seated-dumbbell-press': 'seated dumbbell shoulder press proper form',
  'lateral-raise': 'dumbbell lateral raise proper form',
  'rear-delt-fly': 'dumbbell rear delt fly proper form',
  'pike-push-up': 'pike push up proper form',
  'barbell-curl': 'barbell biceps curl proper form',
  'hammer-curl': 'hammer curl proper form',
  'french-press': 'lying ez bar triceps extension skull crusher proper form',
  'cable-triceps-pushdown': 'cable triceps pushdown proper form',
  'overhead-dumbbell-triceps-extension': 'overhead dumbbell triceps extension proper form',
  plank: 'plank proper form',
  crunch: 'crunch exercise proper form abs',
  'hanging-leg-raise': 'hanging leg raise proper form',
  'russian-twist': 'russian twist proper form',
  'side-plank': 'side plank proper form',
};

const args = process.argv.slice(2);
const onlyIdx = args.indexOf('--only');
const only = onlyIdx >= 0 ? args[onlyIdx + 1].split(',') : null;

function extractInitialData(html) {
  const marker = 'ytInitialData = ';
  const start = html.indexOf(marker);
  if (start < 0) return null;
  let i = start + marker.length;
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (; i < html.length; i += 1) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        i += 1;
        break;
      }
    }
  }
  try {
    return JSON.parse(html.slice(start + marker.length, i));
  } catch {
    return null;
  }
}

function collectRenderers(node, out) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const item of node) collectRenderers(item, out);
    return;
  }
  if (node.videoRenderer) out.push({ kind: 'video', data: node.videoRenderer });
  if (node.reelItemRenderer) return; // Shorts пропускаем
  for (const key of Object.keys(node)) collectRenderers(node[key], out);
}

function textOf(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (value.simpleText) return value.simpleText;
  if (Array.isArray(value.runs)) return value.runs.map((r) => r.text).join('');
  return '';
}

async function search(query) {
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=en&gl=US`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      'Accept-Language': 'en-US,en;q=0.9',
      Cookie: 'CONSENT=YES+cb.20240101-00-p0.en+FX+000; SOCS=CAI',
    },
  });
  if (!res.ok) throw new Error(`YouTube search ${res.status}`);
  const html = await res.text();
  const data = extractInitialData(html);
  if (!data) throw new Error('Не удалось разобрать ytInitialData');
  const renderers = [];
  collectRenderers(data, renderers);
  const seen = new Set();
  const items = [];
  for (const { data: v } of renderers) {
    const id = v.videoId;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const title = textOf(v.title);
    const channel = textOf(v.ownerText) || textOf(v.longBylineText);
    const channelId = v.ownerText?.runs?.[0]?.navigationEndpoint?.browseId ?? '';
    const length = textOf(v.lengthText) || '';
    const views = textOf(v.viewCountText) || '';
    const published = textOf(v.publishedTimeText) || '';
    const description = textOf(v.detailedMetadataSnippets?.[0]?.snippetText) || '';
    if (!title) continue;
    items.push({ id, title, channel, channelId, length, views, published, description });
  }
  return items;
}

const entries = Object.entries(QUERIES).filter(([slug]) => !only || only.includes(slug));
const result = {};
for (const [slug, query] of entries) {
  try {
    const items = await search(query).catch(() => []);
    // Отсекаем короткие Shorts и ролики без длительности.
    const filtered = items.filter((it) => !/^#?shorts?$/i.test(it.title.trim()) && !/#shorts\b/i.test(it.title) && it.length && /\d+:\d+/.test(it.length));
    result[slug] = { query, items: filtered.slice(0, 14) };
    console.log(`\n=== ${slug} :: ${query}`);
    filtered.slice(0, 14).forEach((it, i) => {
      const secs = it.length.split(':').reduce((acc, p) => acc * 60 + Number(p), 0);
      const flag = secs < 70 ? ' [short]' : '';
      console.log(`${String(i + 1).padStart(2)}. ${it.id}${flag} | ${it.channel} | ${it.length} | ${it.views} | ${it.title}`);
    });
  } catch (error) {
    console.error(`\n=== ${slug} :: ошибка ${error.message}`);
    result[slug] = { query, error: error.message, items: [] };
  }
  await new Promise((r) => setTimeout(r, 2200));
}

await writeFile(join(outDir, 'yt-candidates.json'), JSON.stringify(result, null, 2), 'utf8');
console.log('\nСохранено в .preview/yt-candidates.json');
