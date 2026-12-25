/**
 * Рекламные материалы IRON.SPORT.
 * Ссылка, рекламодатель и токен erid должны совпадать с креативом и маркировкой.
 * Баннеры показываются примерно на 1/8 (10–15%) контентных страниц.
 */

export interface AdCreative {
  src: string;
  width: number;
  height: number;
  media?: string;
}

export const YANDEX_PLUS_AD = {
  href: 'https://music.yandex.ru/promo/lt-pay-promo/?promoName=cpa_mu_45_perf&utm_source=DI&utm_medium=paid_performance&utm_content=goal-MU&utm_campaign=MSCAMP-1258&promocode=PL465ZX8VR&erid=MvGzQC9JbZnS6fV7GWo5L1oL&clid=15706083',
  title: 'Яндекс Музыка — 45 дней бесплатно',
  advertiser: 'ООО «Яндекс»',
  inn: '7736207543',
  erid: 'MvGzQC9JbZnS6fV7GWo5L1oL',
} as const;

/** Доля контентных страниц с рекламным слотом: 1/8 ≈ 12,5% (в пределах 10–15%). */
export const AD_PAGE_SHARE = 1 / 8;

const AD_PAGE_MOD = Math.round(1 / AD_PAGE_SHARE);

/**
 * Детерминированный отбор страниц для показа баннера: примерно 12,5% контентных
 * страниц (плюс главная). Позволяет держать рекламу ненавязчивой и не зависеть
 * от порядка сборки/деплоя.
 */
export function shouldShowAd(pathname: string): boolean {
  let path = pathname.split('?')[0].split('#')[0] || '/';
  if (!path.startsWith('/')) path = `/${path}`;
  if (!path.endsWith('/')) path = `${path}/`;
  if (path === '/') return true;

  let hash = 2166136261;
  for (let i = 0; i < path.length; i += 1) {
    hash ^= path.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) % AD_PAGE_MOD === 0;
}

export const AD_CREATIVES = {
  wide728: {
    src: '/ads/yandex-plus-728x90.png',
    width: 728,
    height: 90,
    media: '(min-width: 1120px)',
  },
  wide600: {
    src: '/ads/yandex-plus-600x90.png',
    width: 600,
    height: 90,
    media: '(min-width: 520px)',
  },
  compact468: {
    src: '/ads/yandex-plus-468x60.png',
    width: 468,
    height: 60,
  },
} as const satisfies Record<string, AdCreative>;
