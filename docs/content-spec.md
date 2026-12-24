# IRON.SPORT — контент-спецификация

Этот документ — контракт для авторов контента. Соблюдай структуру файлов и полей: сайт собирает страницы из этих данных автоматически.

## Общие правила

- Язык — русский, обращение к читателю на «вы». Тон строгий, спокойный, без пафоса, обещаний и наукообразных мифов.
- Только проверяемые утверждения. Если данные ограничены или противоречивы — скажи это прямо.
- **Никаких дозировок, схем и протоколов применения анаболических стероидов, SARMs, гормональной терапии и «бустеров тестостерона».** В статье про AAS/SARMs допустимы только механизмы, риски, признаки проблем и рекомендация обратиться к врачу.
- Не выдумывай источники, PMID, DOI и цифры. Каждый URL в `sources` должен открываться. Предпочтительны обзоры, метаанализы, позиции ISSN/ACSM, материалы PubMed/DOI. Википедия, блоги и магазины добавок — не источники.
- Не ставь диагнозы и не назначай обследования. Для медицинских тем используй формулировки «обсудите с врачом», «может быть поводом для консультации».
- Не упоминай, что текст написан ИИ. Не добавляй пометку о врачебной проверке.
- Не используй H1 в теле статьи: заголовок берётся из `title`.
- Не добавляй раздел «Источники» в тело статьи: список источников выводится автоматически из frontmatter.
- Даты (`publishedAt` и `updatedAt`) назначаются по редакционному календарю: материалы распределены со 2 по 18 декабря 2026 года, новые статьи и обновления датируются днём публикации (например, `2026-12-24`). В примере ниже — `2026-12-18`.
- Объём статьи: 800–1300 слов. Структура: вводные 2–3 абзаца → 4–7 разделов `##` (можно `###`) → раздел `## Что это значит на практике` с маркированным списком. Без воды и повторов.
- `description`: 120–220 символов, по делу, без кликбейта.
- `keyPoints`: 3–5 тезисов длиной 40–140 символов.
- `tags`: 3–6 тегов.
- `relatedExercises`: 2–5 слагов из списка ниже (только существующие!).
- `sources`: 4–8 источников.

## Frontmatter статьи

```yaml
---
title: "Точный заголовок статьи"
description: "Краткое описание статьи для карточки и поиска."
category: hormones
publishedAt: 2026-12-18
updatedAt: 2026-12-18
tags:
  - тестостерон
  - сон
keyPoints:
  - "Первый практический тезис."
  - "Второй практический тезис."
  - "Третий практический тезис."
relatedExercises:
  - barbell-squat
  - romanian-deadlift
sources:
  - title: "Авторы. Название обзора. Журнал, год."
    url: "https://pubmed.ncbi.nlm.nih.gov/..."
---
```

Допустимые `category`: `hormones`, `biomechanics`, `mfr`, `training`, `nutrition`, `recovery`.

## Слаги упражнений (для `relatedExercises` и `alternatives`)

Ноги: `barbell-squat`, `goblet-squat`, `leg-press`, `bulgarian-split-squat`, `lunges`, `romanian-deadlift`, `dumbbell-rdl`, `conventional-deadlift`, `lying-leg-curl`, `leg-extension`, `standing-calf-raise`, `glute-bridge`.

Грудь: `bench-press`, `incline-dumbbell-press`, `push-ups`, `dumbbell-fly`, `cable-crossover`, `dips`.

Спина: `bent-over-row`, `one-arm-dumbbell-row`, `pull-ups`, `lat-pulldown`, `seated-cable-row`, `face-pull`, `shrugs`.

Плечи: `overhead-press`, `seated-dumbbell-press`, `lateral-raise`, `rear-delt-fly`, `pike-push-up`.

Руки: `barbell-curl`, `hammer-curl`, `french-press`, `cable-triceps-pushdown`, `overhead-dumbbell-triceps-extension`.

Пресс: `plank`, `crunch`, `hanging-leg-raise`, `russian-twist`, `side-plank`.

## Карточка упражнения — JSON

Файл: `src/content/exercises/<slug>.json`. Поле `slug` совпадает с именем файла.

```json
{
  "slug": "barbell-squat",
  "name": "Присед со штангой",
  "aliases": ["бэк-присед", "back squat"],
  "muscleGroup": "legs",
  "secondaryMuscles": ["ягодичные", "разгибатели спины", "кор"],
  "equipment": "barbell",
  "level": 2,
  "places": ["gym"],
  "pattern": "squat",
  "summary": "Базовое многосуставное упражнение для ног и кора: штанга на верхней части спины, таз уходит вниз и назад.",
  "steps": [
    "Поставьте штангу на стойки...",
    "Сделайте вдох, напрягите кор...",
    "Опуститесь до комфортной глубины...",
    "Мощно выдохните и поднимитесь..."
  ],
  "cues": ["Колени движутся по направлению носков", "Стопы прижаты к полу всей плоскостью"],
  "mistakes": ["Заваливание коленей внутрь", "Округление поясницы в нижней точке"],
  "safety": "При боли в коленях или пояснице...",
  "alternatives": ["goblet-squat", "leg-press"],
  "programming": "3–4 подхода по 5–8 повторений, RIR 1–3, отдых 2–3 минуты.",
  "sources": [
    { "title": "Название источника", "url": "https://..." }
  ]
}
```

Допустимые значения:
- `muscleGroup`: `legs`, `chest`, `back`, `shoulders`, `arms`, `core`.
- `equipment`: `barbell`, `dumbbells`, `bodyweight`, `machine`, `cables`, `kettlebell`, `bands`.
- `level`: `1` (новичок), `2` (средний), `3` (продвинутый).
- `places`: массив из `gym` и/или `home`.
- `pattern`: `squat`, `hinge`, `lunge`, `legs_accessory`, `horizontal_push`, `vertical_push`, `horizontal_pull`, `vertical_pull`, `arms`, `core`, `calves`.

Требования: `summary` — 1–2 предложения; `steps` — 4–6 шагов; `cues` — 3–5; `mistakes` — 3–5; `alternatives` — 2–4 существующих слага; `safety` — 1–2 предложения; `programming` — 1–2 предложения; `sources` — 1–3 реальных источника (можно обзор или учебник).

## Карточка рецепта — JSON

Файл: `src/content/recipes/<slug>.json`.

```json
{
  "slug": "oatmeal-peanut-butter",
  "title": "Овсянка с арахисовой пастой",
  "summary": "Быстрый завтрак для набора массы: сложные углеводы, белок и немного жиров.",
  "goal": "mass",
  "meal": "breakfast",
  "servings": 1,
  "timeMinutes": 10,
  "kcal": 560,
  "protein": 28,
  "fat": 20,
  "carbs": 65,
  "ingredients": [
    { "name": "Овсяные хлопья", "amount": "80 г" },
    { "name": "Молоко 2,5%", "amount": "250 мл" }
  ],
  "steps": ["Вскипятите молоко...", "..."],
  "tags": ["быстро", "завтрак", "набор массы"]
}
```

Допустимые `goal`: `mass`, `cut`, `keep`. Допустимые `meal`: `breakfast`, `lunch`, `dinner`, `snack`.
КБЖУ указывается **на одну порцию**. Проверь согласованность: `kcal ≈ protein*4 + carbs*4 + fat*9` (допуск ±5%). Ингредиенты — на всё блюдо с указанием количества; в шагах — как разделить на порции.
