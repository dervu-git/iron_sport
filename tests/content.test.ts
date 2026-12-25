import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { AD_CREATIVES, AD_MUSIC_CREATIVES, AD_NEW_PAGE_SHARE, YANDEX_MUSIC_AD, YANDEX_PLUS_AD, shouldShowNewAd } from '../src/data/ads';
import { ANIMATIONS } from '../src/data/animations';
import { MEDIA } from '../src/data/media-map';
import { VIDEOS } from '../src/data/videos';
import { TEMPLATES } from '../src/lib/templates';

const ROOT = join(__dirname, '..');
const CONTENT = join(ROOT, 'src', 'content');

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const ARTICLE_DIR = join(CONTENT, 'articles');
const EXERCISE_DIR = join(CONTENT, 'exercises');
const RECIPE_DIR = join(CONTENT, 'recipes');

const articleFiles = walk(ARTICLE_DIR).filter((file) => file.endsWith('.md'));
const exerciseFiles = readdirSync(EXERCISE_DIR).filter((file) => file.endsWith('.json'));
const recipeFiles = readdirSync(RECIPE_DIR).filter((file) => file.endsWith('.json'));

interface ArticleDoc {
  file: string;
  category: string;
  slug: string;
  body: string;
  data: {
    title: string;
    description: string;
    category: string;
    publishedAt: string;
    updatedAt?: string;
    tags?: string[];
    keyPoints?: string[];
    relatedExercises?: string[];
    sources?: { title: string; url: string }[];
  };
}

function parseArticle(file: string): ArticleDoc {
  const raw = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(raw);
  if (!match) throw new Error(`Нет frontmatter: ${relative(ROOT, file)}`);
  const data = parseYaml(match[1]) as ArticleDoc['data'];
  const rel = relative(ARTICLE_DIR, file).replace(/\\/g, '/');
  const [category, slug] = rel.replace(/\.md$/, '').split('/');
  return { file, category, slug, body: match[2], data };
}

const articles = articleFiles.map(parseArticle);
const exercises = exerciseFiles.map((name) => ({
  name,
  slug: name.replace(/\.json$/, ''),
  data: JSON.parse(readFileSync(join(EXERCISE_DIR, name), 'utf8')) as Record<string, unknown>,
}));
const recipes = recipeFiles.map((name) => ({
  name,
  slug: name.replace(/\.json$/, ''),
  data: JSON.parse(readFileSync(join(RECIPE_DIR, name), 'utf8')) as Record<string, unknown>,
}));

const exerciseSlugs = new Set(exercises.map((ex) => ex.slug));
const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

describe('Контент: упражнения', () => {
  it('в каталоге 40 упражнений и слаги совпадают с именами файлов', () => {
    expect(exercises.length).toBe(40);
    for (const ex of exercises) {
      expect(ex.data.slug, ex.name).toBe(ex.slug);
    }
  });

  it('все поля заполнены и соответствуют допустимым значениям', () => {
    const groups = ['legs', 'chest', 'back', 'shoulders', 'arms', 'core'];
    const equipment = ['barbell', 'dumbbells', 'bodyweight', 'machine', 'cables', 'kettlebell', 'bands'];
    const patterns = ['squat', 'hinge', 'lunge', 'legs_accessory', 'horizontal_push', 'vertical_push', 'horizontal_pull', 'vertical_pull', 'arms', 'core', 'calves'];
    for (const ex of exercises) {
      const d = ex.data as Record<string, any>;
      expect(groups, ex.slug).toContain(d.muscleGroup);
      expect(equipment, ex.slug).toContain(d.equipment);
      expect(patterns, ex.slug).toContain(d.pattern);
      expect([1, 2, 3], ex.slug).toContain(d.level);
      expect(Array.isArray(d.places) && d.places.length > 0, ex.slug).toBe(true);
      expect(typeof d.name === 'string' && d.name.length > 2, ex.slug).toBe(true);
      expect(typeof d.summary === 'string' && d.summary.length > 20, ex.slug).toBe(true);
      expect(Array.isArray(d.steps) && d.steps.length >= 4 && d.steps.length <= 6, ex.slug).toBe(true);
      expect(Array.isArray(d.cues) && d.cues.length >= 3 && d.cues.length <= 5, ex.slug).toBe(true);
      expect(Array.isArray(d.mistakes) && d.mistakes.length >= 3 && d.mistakes.length <= 5, ex.slug).toBe(true);
      expect(typeof d.safety === 'string' && d.safety.length > 15, ex.slug).toBe(true);
      expect(typeof d.programming === 'string' && d.programming.length > 8, ex.slug).toBe(true);
      expect(Array.isArray(d.secondaryMuscles), ex.slug).toBe(true);
      expect(d.media, `${ex.slug}: media задаётся сайтом, а не контентом`).toBeUndefined();
    }
  });

  it('альтернативы существуют, не ссылаются на себя и их 2–4', () => {
    for (const ex of exercises) {
      const alternatives = (ex.data.alternatives ?? []) as string[];
      expect(alternatives.length, ex.slug).toBeGreaterThanOrEqual(2);
      expect(alternatives.length, ex.slug).toBeLessThanOrEqual(4);
      for (const alt of alternatives) {
        expect(exerciseSlugs.has(alt), `${ex.slug} → ${alt}`).toBe(true);
        expect(alt, ex.slug).not.toBe(ex.slug);
      }
    }
  });

  it('источники — валидные ссылки', () => {
    for (const ex of exercises) {
      const sources = (ex.data.sources ?? []) as { title: string; url: string }[];
      expect(sources.length, ex.slug).toBeGreaterThanOrEqual(1);
      expect(sources.length, ex.slug).toBeLessThanOrEqual(3);
      for (const source of sources) {
        expect(source.title.length, ex.slug).toBeGreaterThan(4);
        expect(() => new URL(source.url), `${ex.slug}: ${source.url}`).not.toThrow();
        expect(source.url.startsWith('https://'), `${ex.slug}: ${source.url}`).toBe(true);
      }
    }
  });

  it('медиа-карта: анимации и видео согласованы с каталогом', () => {
    for (const slug of Object.keys(ANIMATIONS)) {
      expect(exerciseSlugs.has(slug), `ANIMATIONS → ${slug}`).toBe(true);
      expect(ANIMATIONS[slug].slug, `ANIMATIONS[${slug}].slug`).toBe(slug);
      expect(MEDIA[slug]?.animation, `MEDIA[${slug}].animation`).toBe(ANIMATIONS[slug]);
    }
    for (const slug of Object.keys(VIDEOS)) {
      expect(exerciseSlugs.has(slug), `VIDEOS → ${slug}`).toBe(true);
      const v = VIDEOS[slug];
      expect(v.youtubeId, slug).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(v.url, slug).toBe(`https://www.youtube.com/watch?v=${v.youtubeId}`);
      expect(v.title.length, slug).toBeGreaterThan(4);
      expect(v.channel.length, slug).toBeGreaterThan(1);
      expect(v.verifiedAt, slug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
    for (const slug of Object.keys(MEDIA)) {
      expect(exerciseSlugs.has(slug), `MEDIA → ${slug}`).toBe(true);
    }
  });

  it('у каждого упражнения есть проверенное видео или анимация', () => {
    for (const ex of exercises) {
      const entry = MEDIA[ex.slug];
      expect(Boolean(entry?.video) || Boolean(entry?.animation), `Нет медиа для ${ex.slug}`).toBe(true);
    }
    const withAnim = exercises.filter((ex) => MEDIA[ex.slug]?.animation).length;
    expect(withAnim, 'анимаций слишком мало').toBeGreaterThanOrEqual(18);
  });

  it('все упражнения из шаблонов программ существуют', () => {
    for (const template of TEMPLATES) {
      for (const day of template.days) {
        for (const ex of day.exercises) {
          expect(exerciseSlugs.has(ex.slug), `${template.id}: ${ex.slug}`).toBe(true);
          if (ex.homeSlug) expect(exerciseSlugs.has(ex.homeSlug), `${template.id}: ${ex.homeSlug}`).toBe(true);
        }
      }
    }
  });
});

describe('Контент: статьи', () => {
  it('количество статей по разделам соответствует плану', () => {
    const byCategory = new Map<string, number>();
    for (const article of articles) {
      expect(article.data.category, article.slug).toBe(article.category);
      byCategory.set(article.category, (byCategory.get(article.category) ?? 0) + 1);
    }
    expect(byCategory.get('hormones')).toBe(9);
    expect(byCategory.get('biomechanics')).toBe(8);
    expect(byCategory.get('mfr')).toBe(6);
    expect(byCategory.get('training')).toBe(5);
    expect(byCategory.get('nutrition')).toBe(3);
    expect(byCategory.get('recovery')).toBe(1);
    expect(articles.length).toBe(32);
  });

  it('слаги статей уникальны и в нижнем регистре', () => {
    const seen = new Set<string>();
    for (const article of articles) {
      expect(article.slug, article.file).toMatch(/^[a-z0-9-]+$/);
      expect(seen.has(article.slug), article.slug).toBe(false);
      seen.add(article.slug);
    }
  });

  it('frontmatter заполнен по спецификации', () => {
    for (const article of articles) {
      const d = article.data;
      expect(typeof d.title === 'string' && d.title.length >= 8, article.slug).toBe(true);
      expect(typeof d.description === 'string' && d.description.length >= 100 && d.description.length <= 320, `${article.slug} (${d.description?.length})`).toBe(true);
      expect(typeof d.publishedAt === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d.publishedAt), article.slug).toBe(true);
      expect(Array.isArray(d.tags) && d.tags.length >= 3 && d.tags.length <= 7, article.slug).toBe(true);
      expect(Array.isArray(d.keyPoints) && d.keyPoints.length >= 3 && d.keyPoints.length <= 5, article.slug).toBe(true);
      expect(Array.isArray(d.sources) && d.sources.length >= 4 && d.sources.length <= 8, article.slug).toBe(true);
      for (const source of d.sources ?? []) {
        expect(source.title.length, article.slug).toBeGreaterThan(8);
        expect(() => new URL(source.url), `${article.slug}: ${source.url}`).not.toThrow();
        expect(source.url.startsWith('https://'), `${article.slug}: ${source.url}`).toBe(true);
      }
    }
  });

  it('связанные упражнения существуют', () => {
    for (const article of articles) {
      const related = (article.data.relatedExercises ?? []) as string[];
      expect(related.length, article.slug).toBeGreaterThanOrEqual(2);
      for (const slug of related) {
        expect(exerciseSlugs.has(slug), `${article.slug} → ${slug}`).toBe(true);
      }
    }
  });

  it('даты статей распределены по редакционному календарю: 2–24 декабря 2026, без «одного дня»', () => {
    const dates = articles.map((article) => {
      const match = /^(\d{4}-\d{2}-\d{2})/m.exec(String(article.data.publishedAt));
      return match ? match[1] : '';
    });
    for (const article of articles) {
      const published = String(article.data.publishedAt).match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? '';
      const updated = article.data.updatedAt ? String(article.data.updatedAt).match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? '' : '';
      expect(published >= '2026-12-02' && published <= '2026-12-24', `${article.slug}: publishedAt=${published}`).toBe(true);
      expect(updated, `${article.slug}: updatedAt`).toBe(published);
    }
    const unique = new Set(dates);
    expect(unique.size, 'слишком мало разных дат').toBe(18);
    expect(unique.has('2026-12-02'), 'нет статьи за 2 декабря').toBe(true);
    expect(unique.has('2026-12-18'), 'нет статьи за 18 декабря').toBe(true);
    expect(unique.has('2026-12-24'), 'нет статьи за 24 декабря').toBe(true);
    // На каждый день — одна или две статьи (32 статьи на 18 дней).
    const counts = new Map<string, number>();
    for (const date of dates) counts.set(date, (counts.get(date) ?? 0) + 1);
    for (const [date, count] of counts) expect(count, `${date}: статей ${count}`).toBeLessThanOrEqual(2);
    expect(dates.length).toBe(32);
  });

  it('структура тела: без H1, без раздела «Источники», есть практический раздел и объём', () => {
    for (const article of articles) {
      const info = `${article.category}/${article.slug}`;
      expect(/^#\s+/m.test(article.body), `${info}: H1 в теле`).toBe(false);
      expect(/^##\s+Источники\s*$/m.test(article.body), `${info}: раздел «Источники» в теле`).toBe(false);
      expect(/^##\s+Что это значит на практике\s*$/m.test(article.body), `${info}: нет практического раздела`).toBe(true);
      const headings = article.body.match(/^##\s+/gm) ?? [];
      expect(headings.length, `${info}: разделов ##`).toBeGreaterThanOrEqual(4);
      const count = words(article.body);
      expect(count, `${info}: слов`).toBeGreaterThanOrEqual(600);
      expect(count, `${info}: слов`).toBeLessThanOrEqual(1800);
      expect(/\p{Script=Cyrillic}/u.test(article.body), info).toBe(true);
    }
  });
});

describe('Контент: рецепты', () => {
  it('16 рецептов, слаги совпадают с именами файлов', () => {
    expect(recipes.length).toBe(16);
    for (const recipe of recipes) expect(recipe.data.slug).toBe(recipe.slug);
  });

  it('поля заполнены, КБЖУ согласовано с калорийностью', () => {
    for (const recipe of recipes) {
      const d = recipe.data as Record<string, any>;
      expect(['mass', 'cut', 'keep'], recipe.slug).toContain(d.goal);
      expect(['breakfast', 'lunch', 'dinner', 'snack'], recipe.slug).toContain(d.meal);
      expect(d.servings, recipe.slug).toBeGreaterThanOrEqual(1);
      expect(d.timeMinutes, recipe.slug).toBeGreaterThanOrEqual(5);
      expect(Array.isArray(d.ingredients) && d.ingredients.length >= 4, recipe.slug).toBe(true);
      expect(Array.isArray(d.steps) && d.steps.length >= 4, recipe.slug).toBe(true);
      expect(typeof d.summary === 'string' && d.summary.length > 25, recipe.slug).toBe(true);
      const kcal = d.protein * 4 + d.carbs * 4 + d.fat * 9;
      const diff = Math.abs(kcal - d.kcal) / d.kcal;
      expect(diff, `${recipe.slug}: ${d.kcal} против ${kcal}`).toBeLessThanOrEqual(0.05);
      for (const ingredient of d.ingredients) {
        expect(typeof ingredient.name, recipe.slug).toBe('string');
        expect(String(ingredient.amount).length, recipe.slug).toBeGreaterThan(0);
      }
    }
  });
});

describe('Запуск сайта: домен, документы и деплой', () => {
  it('рабочий домен sport.h1n.ru прописан в конфиге, taxonomy, robots.txt и чекере ссылок; заглушки не осталось', () => {
    const config = readFileSync(join(ROOT, 'astro.config.mjs'), 'utf8');
    expect(config).toContain("site: 'https://sport.h1n.ru'");
    const taxonomy = readFileSync(join(ROOT, 'src', 'data', 'taxonomy.ts'), 'utf8');
    expect(taxonomy).toContain("url: 'https://sport.h1n.ru'");
    const robots = readFileSync(join(ROOT, 'public', 'robots.txt'), 'utf8');
    expect(robots).toContain('Sitemap: https://sport.h1n.ru/sitemap-index.xml');
    const links = readFileSync(join(ROOT, 'scripts', 'check-links.mjs'), 'utf8');
    expect(links).toContain('https://sport.h1n.ru');
    const files = [
      ['astro.config.mjs', config],
      ['src/data/taxonomy.ts', taxonomy],
      ['public/robots.txt', robots],
      ['scripts/check-links.mjs', links],
    ] as const;
    for (const [name, text] of files) expect(text, name).not.toContain('ironsport.example');
  });

  it('страницы «О проекте», политики и условий существуют и содержат Telegram для связи', () => {
    for (const page of ['about', 'privacy', 'terms']) {
      const text = readFileSync(join(ROOT, 'src', 'pages', `${page}.astro`), 'utf8');
      expect(text, page).toContain('https://t.me/ironsport_help');
      expect(text, page).toContain("import BaseLayout from '../layouts/BaseLayout.astro'");
      expect(text, page).toContain('<h1>');
    }
  });

  it('workflow деплоя собирает сайт и загружает dist/ по FTP через lftp, пароль берётся только из секретов', () => {
    const workflow = readFileSync(join(ROOT, '.github', 'workflows', 'deploy.yml'), 'utf8');
    expect(workflow).toContain('npm ci');
    expect(workflow).toContain('npm run check');
    expect(workflow).toContain('npm test');
    expect(workflow).toContain('npm run build');
    expect(workflow).toContain('apt-get install -y -qq lftp');
    expect(workflow).toContain('mirror -R --delete');
    expect(workflow).toContain('--exclude-glob _astro/');
    expect(workflow).toContain('mkdir -p _astro');
    expect(workflow).toContain('./dist/_astro/ ./');
    expect(workflow).toContain('./dist/');
    expect(workflow).toContain('secrets.FTP_SERVER');
    expect(workflow).toContain('secrets.FTP_USERNAME');
    expect(workflow).toContain('secrets.FTP_PASSWORD');
    expect(workflow).toContain('secrets.FTP_SERVER_DIR');
    const passwordLine = workflow.split('\n').find((line) => line.trim().startsWith('FTP_PASSWORD:'));
    expect(passwordLine?.trim()).toBe('FTP_PASSWORD: ${{ secrets.FTP_PASSWORD }}');
  });

  it('служебная страница /verify/ удалена и не упоминается в конфиге sitemap', () => {
    expect(existsSync(join(ROOT, 'src', 'pages', 'verify.astro'))).toBe(false);
    const config = readFileSync(join(ROOT, 'astro.config.mjs'), 'utf8');
    expect(config).toContain('sitemap({');
    expect(config).not.toContain('/verify/');
  });

  it('реклама: обе кампании, ссылки, маркировка и erid согласованы, файлы креативов на месте', () => {
    for (const ad of [YANDEX_PLUS_AD, YANDEX_MUSIC_AD]) {
      expect(ad.erid).toBe('MvGzQC9JbZnS6fV7GWo5L1oL');
      expect(ad.advertiser).toBe('ООО «Яндекс»');
      expect(ad.inn).toBe('7736207543');
      expect(ad.href).toContain(`erid=${ad.erid}`);
      expect(ad.href).toContain('clid=15706083');
    }

    expect(YANDEX_PLUS_AD.href.startsWith('https://plus.yandex.ru/action/gift/45_perf?')).toBe(true);
    expect(YANDEX_PLUS_AD.href).toContain('utm_content=goal-PL');
    expect(YANDEX_PLUS_AD.href).toContain('utm_campaign=MSCAMP-1259');
    expect(YANDEX_PLUS_AD.href).toContain('promocode=2X4XU9BAB6');

    expect(YANDEX_MUSIC_AD.href.startsWith('https://music.yandex.ru/promo/lt-pay-promo/?')).toBe(true);
    expect(YANDEX_MUSIC_AD.href).toContain('promoName=cpa_mu_45_perf');
    expect(YANDEX_MUSIC_AD.href).toContain('utm_content=goal-MU');
    expect(YANDEX_MUSIC_AD.href).toContain('utm_campaign=MSCAMP-1258');
    expect(YANDEX_MUSIC_AD.href).toContain('promocode=PL465ZX8VR');

    for (const creative of [...Object.values(AD_CREATIVES), ...Object.values(AD_MUSIC_CREATIVES)]) {
      expect(existsSync(join(ROOT, 'public', creative.src)), creative.src).toBe(true);
    }
    // визуалы старой (Плюс) и новой (Музыка) кампаний не должны совпадать
    for (const key of ['wide728', 'wide600', 'compact468'] as const) {
      const plus = readFileSync(join(ROOT, 'public', AD_CREATIVES[key].src));
      const music = readFileSync(join(ROOT, 'public', AD_MUSIC_CREATIVES[key].src));
      expect(Buffer.compare(plus, music)).not.toBe(0);
    }

    const banner = readFileSync(join(ROOT, 'src', 'components', 'AdBanner.astro'), 'utf8');
    expect(banner).toContain('rel="sponsored noopener noreferrer"');
    expect(banner).toContain('target="_blank"');
    expect(banner).toContain('aria-label="Информация о рекламе"');
    expect(banner).toContain('aria-expanded="false"');
    expect(banner).toContain('data-ad-toggle');
    expect(banner).toContain('data-ad-info');
    expect(banner).toContain('data-ad-close');
    expect(banner).toContain('shouldShowNewAd(Astro.url.pathname)');
    expect(banner).toContain('YANDEX_MUSIC_AD');
    expect(banner).toContain('YANDEX_PLUS_AD');
    expect(banner).toContain('AD_MUSIC_CREATIVES');
    expect(banner).toContain('AD_CREATIVES');
    expect(banner).not.toContain('Оформить');
    expect(banner).not.toContain('ad-banner__cta');
    expect(existsSync(join(ROOT, 'public', 'ads', 'yandex-plus-600x90-cta.png'))).toBe(false);
  });

  it('новая кампания показывается на 12–15% страниц, остальные остаются на старой', () => {
    expect(AD_NEW_PAGE_SHARE).toBeGreaterThanOrEqual(0.12);
    expect(AD_NEW_PAGE_SHARE).toBeLessThanOrEqual(0.15);
    expect(shouldShowNewAd('/')).toBe(true);
    expect(shouldShowNewAd('/exercises/barbell-squat/')).toBe(true);
    expect(shouldShowNewAd('/recipes/omelet-vegetables-cottage-cheese/')).toBe(true);
    expect(shouldShowNewAd('/exercises/bench-press/')).toBe(false);
    expect(shouldShowNewAd('/articles/protein/')).toBe(false);
    expect(shouldShowNewAd('/diary/')).toBe(false);
  });

  it('баннеры подключены на контентных страницах и не подключены на служебных и рабочих', () => {
    const withAds = [
      'src/pages/index.astro',
      'src/pages/[hub]/index.astro',
      'src/pages/[hub]/[slug].astro',
      'src/pages/exercises/index.astro',
      'src/pages/exercises/[slug].astro',
      'src/pages/recipes/index.astro',
      'src/pages/recipes/[slug].astro',
    ];
    for (const file of withAds) {
      expect(readFileSync(join(ROOT, file), 'utf8'), file).toContain('AdBanner');
    }
    const withoutAds = [
      'src/pages/404.astro',
      'src/pages/about.astro',
      'src/pages/privacy.astro',
      'src/pages/terms.astro',
      'src/pages/diary.astro',
      'src/pages/program-builder.astro',
      'src/pages/progress.astro',
      'src/pages/tools/index.astro',
    ];
    for (const file of withoutAds) {
      expect(readFileSync(join(ROOT, file), 'utf8'), file).not.toContain('AdBanner');
    }
  });
});

describe('SEO и поисковая индексация', () => {
  it('в сборке встроены стили, а sitemap исключает noindex-страницы и ставит lastmod статьям', () => {
    const config = readFileSync(join(ROOT, 'astro.config.mjs'), 'utf8');
    expect(config).toContain("inlineStylesheets: 'always'");
    expect(config).toContain('sitemap({');
    expect(config).toContain('filter:');
    expect(config).toContain('serialize:');
    expect(config).toContain('lastmod');
    expect(config).toContain("'/diary/'");
    expect(config).toContain("'/progress/'");
  });

  it('базовый шаблон отдаёт robots, canonical, Open Graph, article-мета и JSON-LD', () => {
    const layout = readFileSync(join(ROOT, 'src', 'layouts', 'BaseLayout.astro'), 'utf8');
    expect(layout).toContain('DEFAULT_ROBOTS');
    expect(layout).toContain('og:image:width');
    expect(layout).toContain('og:image:height');
    expect(layout).toContain('article:published_time');
    expect(layout).toContain('article:modified_time');
    expect(layout).toContain('application/ld+json');
    expect(layout).toContain('serializeJsonLd');
    expect(layout).toContain('isHome');
    const seo = readFileSync(join(ROOT, 'src', 'lib', 'seo.ts'), 'utf8');
    expect(seo).toContain('max-image-preview:large');
    for (const fn of ['websiteJsonLd', 'organizationJsonLd', 'webPageJsonLd', 'breadcrumbJsonLd', 'articleJsonLd', 'itemListJsonLd', 'recipeJsonLd', 'exerciseHowToJsonLd', 'webApplicationJsonLd']) {
      expect(seo, fn).toContain(`export function ${fn}`);
    }
  });

  it('служебные страницы закрыты от индексации, контентные — открыты', () => {
    for (const page of ['diary', 'progress', '404']) {
      const text = readFileSync(join(ROOT, 'src', 'pages', `${page}.astro`), 'utf8');
      expect(text, page).toMatch(/<BaseLayout[^>]*\bnoindex\b/);
    }
    const index = readFileSync(join(ROOT, 'src', 'pages', 'index.astro'), 'utf8');
    expect(index).toContain('isHome');
    const exercises = readFileSync(join(ROOT, 'src', 'pages', 'exercises', '[slug].astro'), 'utf8');
    expect(exercises).toContain('exerciseHowToJsonLd');
    const recipes = readFileSync(join(ROOT, 'src', 'pages', 'recipes', '[slug].astro'), 'utf8');
    expect(recipes).toContain('recipeJsonLd');
  });

  it('SEO-проверка встроена в сборку и CI-деплой', () => {
    expect(existsSync(join(ROOT, 'scripts', 'qa-seo.mjs'))).toBe(true);
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.scripts['qa:seo']).toBe('node scripts/qa-seo.mjs');
    const workflow = readFileSync(join(ROOT, '.github', 'workflows', 'deploy.yml'), 'utf8');
    expect(workflow).toContain('npm run qa:seo');
    const robots = readFileSync(join(ROOT, 'public', 'robots.txt'), 'utf8');
    expect(robots).toContain('Sitemap: https://sport.h1n.ru/sitemap-index.xml');
  });

  it('новые статьи про пептиды и совмещение кардио с силовыми добавлены', () => {
    expect(existsSync(join(ROOT, 'src', 'content', 'articles', 'hormones', 'peptides.md'))).toBe(true);
    expect(existsSync(join(ROOT, 'src', 'content', 'articles', 'training', 'cardio-and-strength.md'))).toBe(true);
    const peptides = readFileSync(join(ROOT, 'src', 'content', 'articles', 'hormones', 'peptides.md'), 'utf8');
    expect(peptides).toContain('BPC-157');
    expect(peptides).toContain('WADA');
    const cardio = readFileSync(join(ROOT, 'src', 'content', 'articles', 'training', 'cardio-and-strength.md'), 'utf8');
    expect(cardio).toContain('Wilson');
    expect(cardio).toContain('Schumann');
  });
});
