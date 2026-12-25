/**
 * Рекламные материалы IRON.SPORT.
 * Ссылка, рекламодатель и токен erid должны совпадать с креативом и маркировкой.
 * На большинстве контентных страниц показывается кампания «Яндекс Плюс»,
 * а примерно на 12–15% страниц — новая кампания «Яндекс Музыка».
 */

export interface AdCreative {
  src: string;
  width: number;
  height: number;
  media?: string;
}

const ADVERTISER = {
  advertiser: 'ООО «Яндекс»',
  inn: '7736207543',
  erid: 'MvGzQC9JbZnS6fV7GWo5L1oL',
} as const;

/** Основная кампания: Яндекс Плюс — 45 дней бесплатно (старые баннеры). */
export const YANDEX_PLUS_AD = {
  href: 'https://plus.yandex.ru/action/gift/45_perf?utm_source=DI&utm_medium=paid_performance&utm_content=goal-PL&utm_campaign=MSCAMP-1259&promocode=2X4XU9BAB6&erid=MvGzQC9JbZnS6fV7GWo5L1oL&clid=15706083',
  title: 'Яндекс Плюс — 45 дней бесплатно',
  ...ADVERTISER,
} as const;

/** Новая кампания: Яндекс Музыка — 45 дней бесплатно (на 12–15% страниц). */
export const YANDEX_MUSIC_AD = {
  href: 'https://music.yandex.ru/promo/lt-pay-promo/?promoName=cpa_mu_45_perf&utm_source=DI&utm_medium=paid_performance&utm_content=goal-MU&utm_campaign=MSCAMP-1258&promocode=PL465ZX8VR&erid=MvGzQC9JbZnS6fV7GWo5L1oL&clid=15706083',
  title: 'Яндекс Музыка — 45 дней бесплатно',
  ...ADVERTISER,
} as const;

/** Доля страниц с новой кампанией: 1/7 ≈ 14,3%; по факту 14 из 109 страниц ≈ 12,8%. */
export const AD_NEW_PAGE_SHARE = 1 / 7;

const AD_NEW_PAGE_MOD = Math.round(1 / AD_NEW_PAGE_SHARE);

/**
 * Детерминированный выбор страниц под новую кампанию: примерно 1/7 контентных
 * страниц (главная входит всегда). Остальные страницы показывают прежние баннеры.
 */
export function shouldShowNewAd(pathname: string): boolean {
  let path = pathname.split('?')[0].split('#')[0] || '/';
  if (!path.startsWith('/')) path = `/${path}`;
  if (!path.endsWith('/')) path = `${path}/`;
  if (path === '/') return true;

  let hash = 2166136261;
  for (let i = 0; i < path.length; i += 1) {
    hash ^= path.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % AD_NEW_PAGE_MOD === 0;
}

/** Креативы основной кампании «Яндекс Плюс» (новые имена файлов — для сброса кэша). */
export const AD_CREATIVES = {
  wide728: {
    src: '/ads/yandex-plus-v2-728x90.png',
    width: 728,
    height: 90,
    media: '(min-width: 1120px)',
  },
  wide600: {
    src: '/ads/yandex-plus-v2-600x90.png',
    width: 600,
    height: 90,
    media: '(min-width: 520px)',
  },
  compact468: {
    src: '/ads/yandex-plus-v2-468x60.png',
    width: 468,
    height: 60,
  },
} as const satisfies Record<string, AdCreative>;

/** Креативы новой кампании «Яндекс Музыка». */
export const AD_MUSIC_CREATIVES = {
  wide728: {
    src: '/ads/yandex-music-728x90.png',
    width: 728,
    height: 90,
    media: '(min-width: 1120px)',
  },
  wide600: {
    src: '/ads/yandex-music-600x90.png',
    width: 600,
    height: 90,
    media: '(min-width: 520px)',
  },
  compact468: {
    src: '/ads/yandex-music-468x60.png',
    width: 468,
    height: 60,
  },
} as const satisfies Record<string, AdCreative>;
