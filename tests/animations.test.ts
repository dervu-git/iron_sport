import { describe, expect, it } from 'vitest';
import { ANIMATIONS } from '../src/data/animations';
import { STAGE, interpolateSide, solveSide } from '../src/lib/animation';
import { contentBox, suggestViewBox } from '../src/lib/framing';

const configs = Object.values(ANIMATIONS);

describe('Анимации упражнений', () => {
  it('в библиотеке 21 анимация, ключи совпадают со slug, поля заполнены', () => {
    expect(configs.length).toBe(21);
    for (const cfg of configs) {
      expect(cfg.slug).toBe(cfg.slug.toLowerCase());
      expect(ANIMATIONS[cfg.slug]).toBe(cfg);
      expect(cfg.title.length).toBeGreaterThan(4);
      expect(cfg.description.length).toBeGreaterThan(30);
      expect(cfg.muscles.length).toBeGreaterThan(0);
      expect(cfg.phases.length).toBe(2);
      for (const phase of cfg.phases) {
        expect(phase.title.length).toBeGreaterThan(2);
        expect(phase.cue.length).toBeGreaterThan(5);
      }
      expect(cfg.durations[0]).toBeGreaterThan(500);
      expect(cfg.durations[1]).toBeGreaterThan(500);
      expect(cfg.frames.length).toBe(2);
    }
  });

  it('автокадрирование: содержимое целиком внутри viewBox, кадр в пределах сцены', () => {
    for (const cfg of configs) {
      const box = contentBox(cfg);
      const vb = suggestViewBox(cfg);
      const info = `${cfg.slug}: box=[${box.minX.toFixed(0)},${box.minY.toFixed(0)}..${box.maxX.toFixed(0)},${box.maxY.toFixed(0)}] vb=[${vb.x},${vb.y},${vb.w},${vb.h}]`;
      expect(vb.x, info).toBeGreaterThanOrEqual(0);
      expect(vb.y, info).toBeGreaterThanOrEqual(0);
      expect(vb.x + vb.w, info).toBeLessThanOrEqual(STAGE.width);
      expect(vb.y + vb.h, info).toBeLessThanOrEqual(STAGE.height);
      expect(box.minX, info).toBeGreaterThanOrEqual(vb.x - 1);
      expect(box.maxX, info).toBeLessThanOrEqual(vb.x + vb.w + 1);
      expect(box.minY, info).toBeGreaterThanOrEqual(vb.y - 1);
      expect(box.maxY, info).toBeLessThanOrEqual(vb.y + vb.h + 1);
      // Кадр не вырождается в вертикальную полосу и не слишком узкий.
      expect(vb.w / vb.h, info).toBeGreaterThanOrEqual(1.2);
      expect(vb.w / vb.h, info).toBeLessThanOrEqual(3.2);
      // Нижняя часть кадра всегда включает пол и полосу разметки.
      expect(vb.y + vb.h, info).toBeGreaterThanOrEqual(STAGE.floorY + 8);
    }
  });

  it('вид сбоку: основная стопа стоит на полу (кроме виса и подъёма на носки)', () => {
    for (const cfg of configs) {
      if (cfg.view !== 'side') continue;
      if (cfg.frames[0].footMode === 'air') continue;
      const g0 = solveSide(cfg.frames[0]);
      expect(Math.abs(g0.ankle.y - (STAGE.floorY - 11)), `${cfg.slug}: f0 ankle.y=${g0.ankle.y.toFixed(1)}`).toBeLessThanOrEqual(1.5);
      if (cfg.slug !== 'standing-calf-raise') {
        const g1 = solveSide(cfg.frames[1]);
        expect(Math.abs(g1.ankle.y - (STAGE.floorY - 11)), `${cfg.slug}: f1 ankle.y=${g1.ankle.y.toFixed(1)}`).toBeLessThanOrEqual(1.5);
      }
    }
  });

  it('ИК-фиксация стоп: в середине движения стопа остаётся на полу, а не проваливается', () => {
    for (const cfg of configs) {
      if (cfg.view !== 'side' || cfg.pinFeet === false) continue;
      const ga = solveSide(cfg.frames[0]);
      const gb = solveSide(cfg.frames[1]);
      for (const t of [0.25, 0.5, 0.75]) {
        const pose = interpolateSide(cfg.frames[0], cfg.frames[1], t);
        const gm = solveSide(pose);
        const expectedY = ga.ankle.y + (gb.ankle.y - ga.ankle.y) * t;
        expect(Math.abs(gm.ankle.y - expectedY), `${cfg.slug} t=${t}`).toBeLessThanOrEqual(1);
      }
    }
  });

  it('штанга в приседе лежит на спине: блин не перекрывает голову', () => {
    const cfg = ANIMATIONS['barbell-squat'];
    if (cfg.view !== 'side') throw new Error('ожидался вид сбоку');
    for (const frame of cfg.frames) {
      const g = solveSide(frame);
      const dist = Math.hypot(g.barBack.x - g.head.x, g.barBack.y - g.head.y);
      expect(dist, `диск и голова пересекаются: ${dist.toFixed(1)}`).toBeGreaterThanOrEqual(23 + 15.5);
    }
  });
});
