import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public');
await mkdir(out, { recursive: true });

/** Геометрический фон: сетка, диагональная красная полоса, «блин» штанги. */
function ogSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M48 0H0V48" fill="none" stroke="#ffffff" stroke-opacity="0.035" stroke-width="1"/>
    </pattern>
    <linearGradient id="glow" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#e11d2e" stop-opacity="0.28"/>
      <stop offset="0.6" stop-color="#e11d2e" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#070708"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <g transform="translate(935 315)" fill="none">
    <circle r="235" stroke="#26282e" stroke-width="2"/>
    <circle r="186" stroke="#3c3f48" stroke-width="2"/>
    <circle r="140" stroke="#26282e" stroke-width="2"/>
    <path d="M 0 -186 A 186 186 0 0 1 160 -95 L 0 0 Z" fill="#e11d2e"/>
    <circle r="82" fill="#070708" stroke="#3c3f48" stroke-width="2"/>
    <text x="0" y="-6" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="30" fill="#f2f2ef" letter-spacing="1">IRON</text>
    <text x="0" y="24" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="30" fill="#e11d2e" letter-spacing="1">SPORT</text>
  </g>
  <rect x="0" y="0" width="1200" height="14" fill="#e11d2e"/>
  <g transform="translate(72 86)">
    <rect width="56" height="6" fill="#e11d2e"/>
    <text x="72" y="8" font-family="Consolas, 'Courier New', monospace" font-size="20" fill="#a0a3a8" letter-spacing="4">BODYBUILDING / SCIENCE / PROGRESS</text>
  </g>
  <text x="68" y="290" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="138" fill="#f2f2ef" letter-spacing="-3">IRON<tspan fill="#e11d2e">/</tspan>SPORT</text>
  <text x="72" y="372" font-family="Arial, sans-serif" font-weight="700" font-size="36" fill="#f2f2ef">Бодибилдинг без мифов</text>
  <text x="72" y="420" font-family="Arial, sans-serif" font-size="25" fill="#a0a3a8">Гормоны · биомеханика · МФР · упражнения · конструктор · дневник</text>
  <g font-family="Consolas, 'Courier New', monospace" font-size="19" letter-spacing="3">
    <rect x="72" y="486" width="236" height="46" fill="#17181c" stroke="#3c3f48" stroke-width="1.5"/>
    <text x="92" y="516" fill="#ffc400">РЕКОРДЫ И ВАЖНОЕ</text>
    <rect x="326" y="486" width="236" height="46" fill="#17181c" stroke="#3c3f48" stroke-width="1.5"/>
    <text x="346" y="516" fill="#4c9aff">НАУКА И ИСТОЧНИКИ</text>
  </g>
  <g transform="translate(0 566)">
    <rect width="1200" height="64" fill="#0b0b0d"/>
    <path d="M0 0h1200" stroke="#26282e" stroke-width="2"/>
    <g fill="#e11d2e">
      ${Array.from({ length: 40 }, (_, i) => `<polygon points="${i * 44 - 12},64 ${i * 44 + 12},0 ${i * 44 + 34},0 ${i * 44 + 10},64" opacity="0.92"/>`).join('')}
    </g>
  </g>
</svg>`;
}

function iconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#070708"/>
  <path d="M0 0h64v6H0z" fill="#e11d2e"/>
  <rect x="11" y="17" width="9" height="30" fill="#f2f2ef"/>
  <polygon points="27,47 39,47 53,17 41,17" fill="#e11d2e"/>
  <path d="M0 64l8-8h8l-8 8zM16 64l8-8h8l-8 8zM32 64l8-8h8l-8 8zM48 64l8-8h8l-8 8z" fill="#ffc400"/>
</svg>`;
}

const svg = ogSvg();
await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(join(out, 'og-default.png'));
await sharp(Buffer.from(iconSvg())).resize(180, 180).png().toFile(join(out, 'apple-touch-icon.png'));
await sharp(Buffer.from(iconSvg())).resize(512, 512).png().toFile(join(out, 'icon-512.png'));
console.log('Generated public/og-default.png, public/apple-touch-icon.png, public/icon-512.png');
