/**
 * Рекламные материалы IRON.SPORT.
 * Ссылка, рекламодатель и токен erid должны совпадать с креативом и маркировкой.
 */

export interface AdCreative {
  src: string;
  width: number;
  height: number;
  media?: string;
}

export const YANDEX_PLUS_AD = {
  href: 'https://plus.yandex.ru/action/gift/45_perf?utm_source=DI&utm_medium=paid_performance&utm_content=goal-PL&utm_campaign=MSCAMP-1259&promocode=2X4XU9BAB6&erid=MvGzQC9JbZnS6fV7GWo5L1oL&clid=15706083',
  title: 'Яндекс Плюс — 45 дней бесплатно',
  advertiser: 'ООО «Яндекс»',
  inn: '7736207543',
  erid: 'MvGzQC9JbZnS6fV7GWo5L1oL',
} as const;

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
  cta600: {
    src: '/ads/yandex-plus-600x90-cta.png',
    width: 600,
    height: 90,
  },
} as const satisfies Record<string, AdCreative>;
