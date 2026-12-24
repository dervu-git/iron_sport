# SEO и индексация IRON.SPORT

Сайт статический, все страницы собираются в `dist/` заранее — это идеальная база для поисковиков. Ниже — что уже сделано в коде и что нужно сделать один раз вручную в панелях поисковиков.

## Что уже реализовано

### Мета-теги и индексация

- У каждой страницы есть уникальные `<title>` и `<meta name="description">`.
- `canonical` строится от `https://sport.h1n.ru` с учётом `trailingSlash: 'always'`.
- Для индексируемых страниц: `robots: index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1`.
- `/diary/`, `/progress/` и `/404.html` закрыты `noindex, nofollow` и исключены из sitemap.
- Open Graph и Twitter Card: `og:title`, `og:description`, `og:url`, `og:image` (1200×630), `og:image:alt`, `og:locale=ru_RU`; у статей — `article:published_time`, `article:modified_time`, `article:section`, `article:tag`.
- `lang="ru"`, RSS-лента `/rss.xml`, `robots.txt` со ссылкой на sitemap.

### Структурированные данные (Schema.org, JSON-LD)

- Главная: `WebSite` + `Organization` + `WebPage`.
- Статьи: `Article` (заголовок, описание, даты, раздел, ключевые слова, автор-организация, ссылки на источники через `citation`) + `WebPage` + `BreadcrumbList`.
- Хабы и каталоги: `CollectionPage` + `ItemList` (список материалов/упражнений/рецептов со ссылками) + `BreadcrumbList`.
- Упражнения: `HowTo` (шаги выполнения, инвентарь, группа мышц) + `WebPage` + `BreadcrumbList`.
- Рецепты: `Recipe` (ингредиенты, шаги, КБЖУ на порцию, время) + `WebPage` + `BreadcrumbList`.
- Калькуляторы и конструктор программ: `WebApplication` + `WebPage` + `BreadcrumbList`.
- «О проекте»: `AboutPage`.

Код разметки — `src/lib/seo.ts`, подключение — в `src/layouts/BaseLayout.astro`.

### Sitemap и RSS

- `@astrojs/sitemap` собирает `sitemap-index.xml` и `sitemap-0.xml`.
- В sitemap попадают только индексируемые страницы; у статей есть `lastmod` из `updatedAt`/`publishedAt`.
- Приоритеты: главная — 1.0, хабы и каталоги — 0.9, статьи и карточки — 0.7, юридические страницы — 0.3.
- RSS отдаёт до 50 последних статей с `lastBuildDate`.

### Скорость и стабильность

- CSS встраивается прямо в HTML (`build.inlineStylesheets: 'always'`): страница не может остаться без стилей из-за недогруженного или устаревшего внешнего CSS-файла, и нет блокирующего рендер запроса стилей.
- В `public/.htaccess` хэшированные файлы `/_astro/` кэшируются на год (`immutable`), HTML — с `must-revalidate`; включены `nosniff`, `Referrer-Policy` и сжатие `mod_deflate` (если модули доступны на хостинге).
- Нет внешних шрифтов, скриптов и трекеров; видео YouTube грузится только по клику.

### Автоматические проверки

`npm run qa:seo` (выполняется в GitHub Actions перед деплоем) проверяет:

- наличие и уникальность `title`/`description`, один `<h1>`, `canonical`, Open Graph;
- корректность JSON-LD (`WebPage`, `Article`, `HowTo`, `Recipe`, `WebSite`, `Organization`, `BreadcrumbList`);
- что все индексируемые страницы есть в sitemap, а noindex-страницы — нет;
- что у статей в sitemap есть `lastmod`, а `robots.txt` ссылается на sitemap.

## Что сделать вручную после деплоя

### 1. Яндекс Вебмастер — https://webmaster.yandex.ru

1. Добавьте сайт `https://sport.h1n.ru`.
2. Подтвердите права. Проще всего — DNS-записью `TXT` у регистратора/хостинга или загрузите предложенный HTML-файл в `public/` и пересоберите сайт.
3. В разделе «Индексирование → Файлы Sitemap» добавьте `https://sport.h1n.ru/sitemap-index.xml`.
4. В «Индексирование → Переобход страниц» отправьте главную, `/hormones/`, `/biomechanics/`, `/mfr/`, `/articles/`, `/exercises/`, `/recipes/` и новые статьи.
5. Включите «Индексирование → Мониторинг поисковых запросов» и проверьте «Проверка роботом» (Яндекс-робот должен получать HTML сайта, а не страницу анти-DDoS).
6. При желании добавьте региональность (если сайт ориентирован на Россию) в «Региональность».

### 2. Google Search Console — https://search.google.com/search-console

1. Добавьте ресурс с префиксом `https://sport.h1n.ru/`.
2. Подтвердите права DNS-записью или HTML-файлом в `public/`.
3. В «Файлы Sitemap» добавьте `sitemap-index.xml`.
4. В «Проверка URL» проверьте главную и одну статью: статус индексации, доступность, «Просмотр проиндексированной страницы».
5. Проверьте отчёты «Индексирование страниц», «Основные интернет-источники» и «Удобство для мобильных».

### 3. Важно: анти-DDoS HostiMan

На HostiMan включена проверка браузера. По сообщению самой защиты, боты Яндекса и Google не блокируются, но с зарубежных IP-адресов (в том числе из дата-центров) возможна страница «Checking your browser» или `bad_remote`. Если в Вебмастере или Search Console робот получает не HTML сайта:

- напишите в поддержку HostiMan и попросите исключить поисковых ботов (Googlebot, YandexBot) из проверки;
- проверьте доступность через «Проверка URL» в Search Console и «Проверка роботом» в Яндекс Вебмастере;
- для Яндекса сайт на российском хостинге (HostiMan) — плюс; для Google критично, чтобы Googlebot не упирался в анти-DDoS.

### 4. Что делать при добавлении новых материалов

- Статьи кладите в `src/content/articles/<категория>/<слаг>.md` по `docs/content-spec.md`; `updatedAt` меняйте при правках — дата автоматически попадёт в sitemap.
- Новые упражнения и рецепты — JSON в `src/content/`; они автоматически попадут в каталоги, ItemList и sitemap.
- После деплоя отправить новые URL на переобход в Яндекс Вебмастер и Google Search Console (или просто дождаться обхода по sitemap).
- Запустите `npm run qa:seo` локально после сборки — он покажет ошибки мета-тегов и разметки.

### 5. Необязательно: IndexNow

Яндекс и Bing поддерживают IndexNow — мгновенное уведомление об изменениях. Для этого нужен ключ и отправка POST-запросов на `https://api.indexnow.org/indexnow` после деплоя. Сейчас не подключено, чтобы не усложнять статический деплой; при желании можно добавить шаг после выкладки.

## Полезные ссылки

- Sitemap: `https://sport.h1n.ru/sitemap-index.xml`
- RSS: `https://sport.h1n.ru/rss.xml`
- Robots: `https://sport.h1n.ru/robots.txt`
- Проверка структурированных данных: https://validator.schema.org/ и https://search.google.com/test/rich-results
