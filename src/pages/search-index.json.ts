import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { CATEGORY_META, EQUIPMENT_LABELS, MUSCLE_GROUPS } from '../data/taxonomy';
import { articlePath } from '../lib/content';

export const GET: APIRoute = async () => {
  const [articles, exercises, recipes] = await Promise.all([
    getCollection('articles'),
    getCollection('exercises'),
    getCollection('recipes'),
  ]);

  const staticPages = [
    { title: 'Главная', description: 'IRON.SPORT — бодибилдинг, биомеханика и тренировки без мифов.', url: '/', type: 'Страница' },
    { title: 'Гормоны', description: 'Эндокринология тренировок: тестостерон, кортизол, сон, стресс и энергодефицит.', url: '/hormones/', type: 'Раздел' },
    { title: 'Биомеханика', description: 'Рычаги, моменты сил, амплитуда и разбор техники упражнений.', url: '/biomechanics/', type: 'Раздел' },
    { title: 'Миофасциальный релиз', description: 'Валик, мяч и массажный пистолет: что работает, а что маркетинг.', url: '/mfr/', type: 'Раздел' },
    { title: 'Статьи', description: 'Тренировки, питание и восстановление без воды.', url: '/articles/', type: 'Раздел' },
    { title: 'Упражнения', description: 'Библиотека упражнений с техникой, анимациями и видео.', url: '/exercises/', type: 'Раздел' },
    { title: 'Конструктор программ', description: 'Соберите тренировочную программу и сохраните её локально.', url: '/program-builder/', type: 'Инструмент' },
    { title: 'Дневник тренировок', description: 'Записывайте подходы, вес и повторения, следите за прогрессом.', url: '/diary/', type: 'Инструмент' },
    { title: 'Инструменты', description: 'Калькулятор 1ПМ, блинов, КБЖУ и таймер отдыха.', url: '/tools/', type: 'Инструмент' },
    { title: 'Калькулятор КБЖУ', description: 'Расчёт калорий и БЖУ по формуле Миффлина — Сан Жеора.', url: '/tools/calorie-calculator/', type: 'Инструмент' },
    { title: 'Калькулятор 1ПМ', description: 'Оценка одноповторного максимума и таблица процентов.', url: '/tools/one-rep-max/', type: 'Инструмент' },
    { title: 'Калькулятор блинов', description: 'Соберите нужный вес на штанге из доступных блинов.', url: '/tools/plate-calculator/', type: 'Инструмент' },
    { title: 'Таймер отдыха', description: 'Таймер между подходами со звуком и вибрацией.', url: '/tools/rest-timer/', type: 'Инструмент' },
    { title: 'Рецепты', description: 'Блюда с рассчитанными КБЖУ для массы, сушки и поддержания.', url: '/recipes/', type: 'Раздел' },
    { title: 'Мой прогресс', description: 'Локальная статистика тренировок, рекорды и экспорт данных.', url: '/progress/', type: 'Инструмент' },
  ];

  const items = [
    ...staticPages,
    ...articles.map((entry) => ({
      title: entry.data.title,
      description: entry.data.description,
      url: articlePath(entry),
      type: CATEGORY_META[entry.data.category].label,
      extra: entry.data.tags.slice(0, 2).join(', '),
    })),
    ...exercises.map((entry) => ({
      title: entry.data.name,
      description: entry.data.summary,
      url: `/exercises/${entry.id}/`,
      type: 'Упражнение',
      extra: `${MUSCLE_GROUPS[entry.data.muscleGroup]} · ${EQUIPMENT_LABELS[entry.data.equipment]}`,
    })),
    ...recipes.map((entry) => ({
      title: entry.data.title,
      description: entry.data.summary,
      url: `/recipes/${entry.id}/`,
      type: 'Рецепт',
      extra: `${entry.data.kcal} ккал`,
    })),
  ];

  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
