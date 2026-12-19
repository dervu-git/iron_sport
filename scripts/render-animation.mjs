/**
 * Офлайн-превью анимаций для визуальной приёмки (не входит в сборку сайта).
 * Запуск:
 *   node scripts/render-animation.mjs <slug> [--mid] [--frame 0|1] [--width 960]
 *   node scripts/render-animation.mjs --all
 * Результаты складываются в .preview/ (папка в .gitignore).
 */
import { createServer } from 'vite';
import sharp from 'sharp';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, '.preview');
await mkdir(outDir, { recursive: true });

const args = process.argv.slice(2);
const all = args.includes('--all');
const mid = args.includes('--mid');
let width = 960;
const wi = args.indexOf('--width');
if (wi >= 0) width = Number(args[wi + 1]) || 960;
let onlyFrame = null;
const fi = args.indexOf('--frame');
if (fi >= 0) onlyFrame = Number(args[fi + 1]);

const server = await createServer({
  root,
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: 'custom',
});

try {
  const sceneMod = await server.ssrLoadModule('/src/components/AnimationScene.tsx');
  const dataMod = await server.ssrLoadModule('/src/data/animations.ts');
  const libMod = await server.ssrLoadModule('/src/lib/animation.ts');
  const framingMod = await server.ssrLoadModule('/src/lib/framing.ts');
  const Scene = sceneMod.default;
  const { ANIMATIONS } = dataMod;
  const { solveSide, solveFront, interpolateSide, blendSide, blendFront } = libMod;
  const { suggestViewBox, contentBox } = framingMod;

  const queue = all ? Object.keys(ANIMATIONS) : [args.find((a) => !a.startsWith('--') && !/^\d/.test(a))].filter(Boolean);
  if (queue.length === 0) {
    console.error('Укажите слаг анимации или --all');
    process.exitCode = 1;
  } else if (all) {
    for (const f of await readdir(outDir)) if (f.endsWith('.png')) await rm(join(outDir, f));
  }

  for (const slug of queue) {
    const config = ANIMATIONS[slug];
    if (!config) {
      console.error(`Нет анимации для «${slug}»`);
      process.exitCode = 1;
      continue;
    }
    const [f0, f1] = config.frames;
    const solve = (pose) => (config.view === 'side' ? solveSide(pose) : solveFront(pose, config.stance ?? 'stand'));
    const variants = [];
    if (onlyFrame === 0 || onlyFrame === 1) {
      variants.push({ name: `f${onlyFrame}`, pose: onlyFrame === 0 ? f0 : f1 });
    } else {
      variants.push({ name: 'f0', pose: f0 }, { name: 'f1', pose: f1 });
      if (mid) {
        variants.push({
          name: 'mid',
          pose: config.view === 'side' ? (config.pinFeet === false ? blendSide(f0, f1, 0.5) : interpolateSide(f0, f1, 0.5)) : blendFront(f0, f1, 0.5),
        });
      }
    }
    for (const variant of variants) {
      const solved = solve(variant.pose);
      const svg = renderToStaticMarkup(React.createElement(Scene, { config, pose: variant.pose, idPrefix: `p-${slug}-${variant.name}` }));
      if (!svg.startsWith('<svg')) throw new Error(`Неожиданный вывод для ${slug}: ${svg.slice(0, 80)}`);
      const file = join(outDir, `${slug}-${variant.name}.png`);
      await sharp(Buffer.from(svg)).resize({ width }).png().toFile(file);
      const vb = suggestViewBox(config);
      const box = contentBox(config);
      const fits = box.minX >= vb.x - 1 && box.maxX <= vb.x + vb.w + 1 && box.minY >= vb.y - 1 && box.maxY <= vb.y + vb.h + 1;
      const aspect = (vb.w / vb.h).toFixed(2);
      console.log(`${file.split(/[\\/]/).pop()}  viewBox=[${vb.x},${vb.y},${vb.w},${vb.h}] aspect=${aspect} zoom=${(480 / vb.w).toFixed(2)} fits=${fits}`);
    }
  }
} finally {
  await server.close();
}
