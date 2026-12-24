import { SITE } from '../data/taxonomy';

export type JsonLd = Record<string, unknown>;

export interface Crumb {
  label: string;
  href?: string;
}

export interface ArticleSeoInput {
  path: string;
  title: string;
  description: string;
  image: string;
  publishedAt: Date;
  updatedAt?: Date;
  section?: string;
  tags?: string[];
  citations?: { title: string; url: string }[];
}

export interface CollectionItem {
  name: string;
  url: string;
}

export interface RecipeSeoInput {
  path: string;
  title: string;
  summary: string;
  image?: string;
  mealLabel: string;
  goalLabel: string;
  servings: number;
  timeMinutes: number;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  ingredients: { name: string; amount: string }[];
  steps: string[];
  tags: string[];
}

export interface ExerciseSeoInput {
  path: string;
  name: string;
  summary: string;
  steps: string[];
  equipmentLabel: string;
  muscleGroupLabel: string;
  image?: string;
}

export interface WebAppSeoInput {
  path: string;
  name: string;
  description: string;
}

export const DEFAULT_OG_IMAGE = '/og-default.png';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const TELEGRAM_URL = 'https://t.me/ironsport_help';
export const DEFAULT_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

const BASE_URL = SITE.url.replace(/\/$/, '');

export function absoluteUrl(path: string): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

export function siteId(path: string, hash: string): string {
  return `${absoluteUrl(path)}#${hash}`;
}

export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function organizationJsonLd(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': siteId('/', 'organization'),
    name: SITE.name,
    url: absoluteUrl('/'),
    logo: {
      '@type': 'ImageObject',
      url: absoluteUrl('/icon-512.png'),
      width: 512,
      height: 512,
    },
    sameAs: [TELEGRAM_URL],
  };
}

export function websiteJsonLd(): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': siteId('/', 'website'),
    name: SITE.name,
    alternateName: 'IRON.SPORT — бодибилдинг без мифов',
    url: absoluteUrl('/'),
    description: SITE.description,
    inLanguage: 'ru-RU',
    publisher: { '@id': siteId('/', 'organization') },
  };
}

export function webPageJsonLd(input: {
  path: string;
  title: string;
  description: string;
  type?: 'WebPage' | 'CollectionPage' | 'AboutPage';
}): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': input.type ?? 'WebPage',
    '@id': siteId(input.path, 'webpage'),
    url: absoluteUrl(input.path),
    name: input.title,
    description: input.description,
    inLanguage: 'ru-RU',
    isPartOf: { '@id': siteId('/', 'website') },
    publisher: { '@id': siteId('/', 'organization') },
  };
}

export function breadcrumbJsonLd(items: Crumb[], currentPath: string): JsonLd {
  const all = [{ label: 'Главная', href: '/' }, ...items];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': siteId(currentPath, 'breadcrumb'),
    itemListElement: all.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.label,
      item: absoluteUrl(item.href ?? currentPath),
    })),
  };
}

export function articleJsonLd(input: ArticleSeoInput): JsonLd {
  const url = absoluteUrl(input.path);
  const result: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: input.title,
    description: input.description,
    image: [absoluteUrl(input.image)],
    datePublished: input.publishedAt.toISOString(),
    dateModified: (input.updatedAt ?? input.publishedAt).toISOString(),
    inLanguage: 'ru-RU',
    author: { '@type': 'Organization', name: SITE.name, url: absoluteUrl('/') },
    publisher: { '@id': siteId('/', 'organization') },
    mainEntityOfPage: { '@id': siteId(input.path, 'webpage') },
    isPartOf: { '@id': siteId('/', 'website') },
  };
  if (input.section) result.articleSection = input.section;
  if (input.tags?.length) result.keywords = input.tags.join(', ');
  if (input.citations?.length) {
    result.citation = input.citations.map((source) => ({
      '@type': 'CreativeWork',
      name: source.title,
      url: source.url,
    }));
  }
  return result;
}

export function itemListJsonLd(items: CollectionItem[], path: string): JsonLd {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': siteId(path, 'itemlist'),
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.url),
    })),
  };
}

function portions(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  const word =
    mod10 === 1 && mod100 !== 11
      ? 'порция'
      : mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)
        ? 'порции'
        : 'порций';
  return `${count} ${word}`;
}

export function recipeJsonLd(input: RecipeSeoInput): JsonLd {
  const url = absoluteUrl(input.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    '@id': `${url}#recipe`,
    name: input.title,
    description: input.summary,
    image: [absoluteUrl(input.image ?? DEFAULT_OG_IMAGE)],
    url,
    inLanguage: 'ru-RU',
    recipeCategory: `${input.goalLabel} · ${input.mealLabel}`,
    keywords: input.tags.join(', '),
    recipeYield: portions(input.servings),
    prepTime: `PT${input.timeMinutes}M`,
    totalTime: `PT${input.timeMinutes}M`,
    recipeIngredient: input.ingredients.map((ingredient) => `${ingredient.name} — ${ingredient.amount}`),
    recipeInstructions: input.steps.map((text) => ({ '@type': 'HowToStep', text })),
    nutrition: {
      '@type': 'NutritionInformation',
      servingSize: '1 порция',
      calories: `${input.kcal} kcal`,
      proteinContent: `${input.protein} g`,
      fatContent: `${input.fat} g`,
      carbohydrateContent: `${input.carbs} g`,
    },
    author: { '@type': 'Organization', name: SITE.name, url: absoluteUrl('/') },
    publisher: { '@id': siteId('/', 'organization') },
    mainEntityOfPage: { '@id': siteId(input.path, 'webpage') },
  };
}

export function exerciseHowToJsonLd(input: ExerciseSeoInput): JsonLd {
  const url = absoluteUrl(input.path);
  const result: JsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    '@id': `${url}#howto`,
    name: input.name,
    description: input.summary,
    image: absoluteUrl(input.image ?? DEFAULT_OG_IMAGE),
    url,
    inLanguage: 'ru-RU',
    category: `Упражнение · ${input.muscleGroupLabel}`,
    step: input.steps.map((text, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: `Шаг ${index + 1}`,
      text,
    })),
    mainEntityOfPage: { '@id': siteId(input.path, 'webpage') },
    isPartOf: { '@id': siteId('/', 'website') },
  };
  if (input.equipmentLabel !== 'Своё тело') {
    result.tool = [{ '@type': 'HowToTool', name: input.equipmentLabel }];
  }
  return result;
}

export function webApplicationJsonLd(input: WebAppSeoInput): JsonLd {
  const url = absoluteUrl(input.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${url}#app`,
    name: input.name,
    description: input.description,
    url,
    applicationCategory: 'HealthApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'RUB' },
    inLanguage: 'ru-RU',
    isPartOf: { '@id': siteId('/', 'website') },
    publisher: { '@id': siteId('/', 'organization') },
  };
}
