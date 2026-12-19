import { ANIMATIONS, type AnimationConfig } from './animations';
import { VIDEOS, type VideoConfig } from './videos';

/**
 * Единая медиа-карта упражнений.
 * Анимация — авторская SVG-схема из src/data/animations.ts (только для движений,
 * где она кинематографически честна). Видео — проверенный ролик YouTube,
 * который грузится только после клика (src/data/videos.ts).
 */
export interface MediaEntry {
  animation?: AnimationConfig;
  video?: VideoConfig;
}

export const MEDIA: Record<string, MediaEntry> = {};

for (const slug of new Set([...Object.keys(ANIMATIONS), ...Object.keys(VIDEOS)])) {
  MEDIA[slug] = { animation: ANIMATIONS[slug], video: VIDEOS[slug] };
}

export function mediaFor(slug: string): MediaEntry | undefined {
  return MEDIA[slug];
}
