import type { ReactNode } from 'react';
import {
  FRONT,
  STAGE,
  alongNormal,
  solveFront,
  solveSide,
  type FrontGeometry,
  type FrontPose,
  type Pt,
  type SideGeometry,
  type SidePose,
} from '../lib/animation';
import type {
  AnimationConfig,
  FrontConfig,
  FrontEquipment,
  Guide,
  MuscleKey,
  SideConfig,
  SideEquipment,
  SideProp,
} from '../data/animations';
import { PLATE_RADIUS, suggestViewBox } from '../lib/framing';

/* ==========================================================================
   AnimationScene — презентационный рендер анимации (SVG), без хуков.
   Используется интерактивным ExerciseAnimation и статичными постерами.
   ========================================================================== */

const RAD = Math.PI / 180;

const COLORS = {
  bg: '#08080a',
  outline: '#07070a',
  body: '#dfe2e6',
  limb: '#e6e8eb',
  far: '#6c717b',
  suit: '#1a1d23',
  steel: '#cdd0d5',
  steelDark: '#8b9099',
  red: '#e11d2e',
  redBright: '#ff2a3c',
  yellow: '#ffc400',
};

interface Highlight {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
}

/* ---------- Вспомогательные примитивы ---------- */

function smoothClosed(points: Pt[]): string {
  const n = points.length;
  const f = (v: number) => v.toFixed(1);
  let d = `M ${f(points[0].x)} ${f(points[0].y)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C ${f(c1.x)} ${f(c1.y)}, ${f(c2.x)} ${f(c2.y)}, ${f(p2.x)} ${f(p2.y)}`;
  }
  return `${d} Z`;
}

function Cap({
  a,
  b,
  w,
  color,
  outline = 3.2,
}: {
  a: Pt;
  b: Pt;
  w: number;
  color: string;
  outline?: number;
}) {
  return (
    <g>
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={COLORS.outline} strokeWidth={w + outline * 2} strokeLinecap="round" />
      <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={w} strokeLinecap="round" />
    </g>
  );
}

/** Цепочка сегментов конечности: сначала общий контур, потом заливка — без швов на суставах. */
function Chain({
  segs,
  color,
  outline = 3.2,
}: {
  segs: { a: Pt; b: Pt; w: number }[];
  color: string;
  outline?: number;
}) {
  return (
    <g>
      {segs.map((s, i) => (
        <line key={`o${i}`} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} stroke={COLORS.outline} strokeWidth={s.w + outline * 2} strokeLinecap="round" />
      ))}
      {segs.map((s, i) => (
        <line key={`f${i}`} x1={s.a.x} y1={s.a.y} x2={s.b.x} y2={s.b.y} stroke={color} strokeWidth={s.w} strokeLinecap="round" />
      ))}
    </g>
  );
}

function Foot({ foot, color }: { foot: { heel: Pt; ball: Pt; toe: Pt }; color: string }) {
  const d = `M ${foot.heel.x.toFixed(1)} ${foot.heel.y.toFixed(1)} L ${foot.ball.x.toFixed(1)} ${foot.ball.y.toFixed(1)} L ${foot.toe.x.toFixed(1)} ${foot.toe.y.toFixed(1)}`;
  return (
    <g>
      <path d={d} fill="none" stroke={COLORS.outline} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={color} strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/* ---------- Инвентарь ---------- */

/**
 * Блин (торец ближнего блина) — единственный видимый вес штанги на виде сбоку.
 * Рисуется поверх кисти в точке хвата.
 */
function Plate({ x, y, uid }: { x: number; y: number; uid: string }) {
  const r = 26;
  const k = PLATE_RADIUS / r;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})`}>
      <circle r={r} fill={`url(#${uid}-plate)`} stroke={COLORS.outline} strokeWidth="3.6" />
      <circle r={r - 2.6} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1.4" />
      <circle r="18.2" fill="none" stroke={COLORS.red} strokeWidth="5.8" />
      <circle r="21.2" fill="none" stroke="rgba(0,0,0,0.4)" strokeWidth="1.2" />
      <circle r="9.4" fill={`url(#${uid}-steel)`} stroke={COLORS.outline} strokeWidth="2.4" />
      <circle r="3.4" fill="#0a0b0d" stroke="#4b505a" strokeWidth="1.2" />
      <path d="M -18.6 -12.8 A 22.6 22.6 0 0 1 -7.6 -21.3" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}

/** Голова гантели торцом (гранёный шестигранник) — одна видимая голова в кисти. */
function DumbbellHead({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  const hex = (radius: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      return `${(Math.cos(a) * radius).toFixed(1)},${(Math.sin(a) * radius).toFixed(1)}`;
    }).join(' ');
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale})`}>
      <polygon points={hex(18)} fill="#22262d" stroke={COLORS.outline} strokeWidth="6.5" strokeLinejoin="round" />
      <polygon points={hex(18)} fill="#2b3038" stroke={COLORS.outline} strokeWidth="3" strokeLinejoin="round" />
      <polygon points={hex(15.2)} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.4" strokeLinejoin="round" />
      <polygon points={hex(12.2)} fill="none" stroke={COLORS.red} strokeWidth="4.2" strokeLinejoin="round" />
      <circle r="5" fill={COLORS.steel} stroke={COLORS.outline} strokeWidth="2.2" />
      <circle r="1.7" fill="#0a0b0d" />
    </g>
  );
}

/** Торец перекладины или рукояти блока: стальной круг с насечкой. */
function GripEnd({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <circle r="11" fill="#1e2128" stroke={COLORS.outline} strokeWidth="3.2" />
      <circle r="8.4" fill={COLORS.steel} stroke={COLORS.outline} strokeWidth="2" />
      <circle r="4.6" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.4" />
      <circle r="1.8" fill="#0a0b0d" stroke="#565b66" strokeWidth="1" />
      {Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        return (
          <line
            key={i}
            x1={6.1 * Math.cos(a)}
            y1={6.1 * Math.sin(a)}
            x2={7.8 * Math.cos(a)}
            y2={7.8 * Math.sin(a)}
            stroke="rgba(0,0,0,0.45)"
            strokeWidth="1.3"
          />
        );
      })}
    </g>
  );
}

function CableLine({ from, to }: { from: Pt; to: Pt }) {
  return (
    <g>
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={COLORS.outline} strokeWidth="6" strokeLinecap="round" />
      <line x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#aeb3bc" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}

function Pulley({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="10.5" fill="#22252c" stroke="#4d525d" strokeWidth="2.4" />
      <circle cx={x} cy={y} r="3.6" fill="#090a0c" stroke="#5c616c" strokeWidth="1.4" />
      <circle cx={x} cy={y} r="7.2" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1.4" />
    </g>
  );
}

function BenchProp({ x, y, width }: { x: number; y: number; width: number }) {
  const half = width / 2;
  const legs = [x - width * 0.31, x + width * 0.31];
  return (
    <g>
      {legs.map((lx) => (
        <g key={lx}>
          <Cap a={{ x: lx, y: y + 12 }} b={{ x: lx + (lx < x ? -7 : 7), y: STAGE.floorY - 5 }} w={7.5} color="#1e2128" outline={2.4} />
          <Cap a={{ x: lx + (lx < x ? -15 : 1), y: STAGE.floorY - 4 }} b={{ x: lx + (lx < x ? 1 : 15), y: STAGE.floorY - 4 }} w={5} color="#2a2e36" outline={2.2} />
        </g>
      ))}
      <line x1={x - half + 8} y1={y + 30} x2={x + half - 8} y2={y + 30} stroke="#1e2128" strokeWidth="6" strokeLinecap="round" />
      <rect x={x - half} y={y} width={width} height="13" rx="4" fill="#2c3038" stroke={COLORS.outline} strokeWidth="3.2" />
      <line x1={x - half + 12} y1={y + 3.4} x2={x + half - 12} y2={y + 3.4} stroke="rgba(255,255,255,0.14)" strokeWidth="2" strokeLinecap="round" />
      <line x1={x - half + 22} y1={y + 10.2} x2={x + half - 22} y2={y + 10.2} stroke={COLORS.red} strokeWidth="1.6" opacity="0.75" />
    </g>
  );
}

function PullupBarProp({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const posts = [x1 + 18, x2 - 18];
  return (
    <g>
      {posts.map((px) => (
        <g key={px}>
          <line x1={px} y1={y - 2} x2={px} y2={-6} stroke={COLORS.outline} strokeWidth="14" />
          <line x1={px} y1={y - 2} x2={px} y2={-6} stroke="#252930" strokeWidth="9" />
          <line x1={px - 2} y1={y - 2} x2={px - 2} y2={-6} stroke="rgba(255,255,255,0.07)" strokeWidth="2" />
          <rect x={px - 10} y={y - 12} width="20" height="24" rx="2.5" fill="#1c1f25" stroke="#3c414b" strokeWidth="2.4" />
          <circle cx={px - 4} cy={y - 6} r="1.5" fill="#565b66" />
          <circle cx={px - 4} cy={y + 6} r="1.5" fill="#565b66" />
        </g>
      ))}
      <line x1={x1 - 4} y1={y} x2={x2 + 4} y2={y} stroke={COLORS.outline} strokeWidth="12" strokeLinecap="round" />
      <line x1={x1 - 4} y1={y} x2={x2 + 4} y2={y} stroke={COLORS.steel} strokeWidth="6" strokeLinecap="round" />
      <line x1={x1 + 4} y1={y - 2} x2={x2 - 4} y2={y - 2} stroke="rgba(255,255,255,0.3)" strokeWidth="1.4" strokeLinecap="round" />
      {Array.from({ length: 8 }, (_, i) => {
        const kx = x1 + 44 + i * ((x2 - x1 - 88) / 7);
        return <line key={i} x1={kx} y1={y - 3} x2={kx} y2={y + 3} stroke="rgba(0,0,0,0.28)" strokeWidth="1.6" />;
      })}
    </g>
  );
}

function CableTowerProp({ x, top, pulleyY, pulleyX = x }: { x: number; top: number; pulleyY: number; pulleyX?: number }) {
  return (
    <g>
      {pulleyX !== x && (
        <rect x={pulleyX - 6} y={top} width={x - pulleyX + 14} height="10" rx="2" fill="#1a1d23" stroke="#343943" strokeWidth="2.6" />
      )}
      <rect x={pulleyX - 4} y={top + 6} width="8" height={pulleyY - top - 4} fill="#262a32" stroke={COLORS.outline} strokeWidth="2.2" />
      <rect x={x} y={top} width="34" height={STAGE.floorY - top - 4} fill="#1a1d23" stroke="#343943" strokeWidth="2.6" />
      <line x1={x + 4.5} y1={top + 8} x2={x + 4.5} y2={STAGE.floorY - 12} stroke="rgba(255,255,255,0.08)" strokeWidth="2" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={x + 9} y={top + 58 + i * 13} width="20" height="9" rx="1.5" fill={i === 0 ? '#3a3f49' : '#2a2e36'} stroke="#111317" strokeWidth="1.8" />
      ))}
      <line x1={x + 13} y1={top + 52} x2={x + 13} y2={STAGE.floorY - 10} stroke="#4a505b" strokeWidth="2.2" />
      <line x1={x + 25} y1={top + 52} x2={x + 25} y2={STAGE.floorY - 10} stroke="#4a505b" strokeWidth="2.2" />
      <Pulley x={pulleyX} y={pulleyY} />
    </g>
  );
}

function LatSideProp({ top, pulleyX, pulleyY, columnX }: { top: number; pulleyX: number; pulleyY: number; columnX: number }) {
  return (
    <g>
      <rect x={pulleyX - 28} y={top - 6} width={columnX - pulleyX + 42} height="14" rx="2" fill="#1a1d23" stroke="#343943" strokeWidth="2.6" />
      <rect x={pulleyX - 4} y={top + 6} width="8" height={pulleyY - top - 4} fill="#262a32" stroke={COLORS.outline} strokeWidth="2.2" />
      <rect x={columnX - 6} y={top} width="28" height={STAGE.floorY - top - 4} fill="#1a1d23" stroke="#343943" strokeWidth="2.6" />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x={columnX - 1} y={top + 58 + i * 13} width="18" height="9" rx="1.5" fill={i === 0 ? '#3a3f49' : '#2a2e36'} stroke="#111317" strokeWidth="1.8" />
      ))}
      <line x1={columnX + 4} y1={top + 52} x2={columnX + 4} y2={STAGE.floorY - 10} stroke="#4a505b" strokeWidth="2.2" />
      <line x1={columnX + 15} y1={top + 52} x2={columnX + 15} y2={STAGE.floorY - 10} stroke="#4a505b" strokeWidth="2.2" />
      <Pulley x={pulleyX} y={pulleyY} />
    </g>
  );
}

function LatTowerProp({ top, pulleyY, seat }: { top: number; pulleyY: number; seat: { cx: number; hipY: number } }) {
  return (
    <g>
      <rect x="60" y={top - 7} width="360" height="14" rx="2" fill="#1a1d23" stroke="#343943" strokeWidth="2.6" />
      <rect x="236" y={top + 5} width="8" height={pulleyY - top - 5} fill="#262a32" stroke={COLORS.outline} strokeWidth="2.2" />
      {/* стойка с грузоблоком */}
      <rect x="58" y={top} width="24" height={STAGE.floorY - top - 4} fill="#1a1d23" stroke="#343943" strokeWidth="2.6" />
      {Array.from({ length: 11 }, (_, i) => (
        <rect key={i} x="62" y={top + 58 + i * 13} width="16" height="9" rx="1.5" fill={i === 0 ? '#3a3f49' : '#2a2e36'} stroke="#111317" strokeWidth="1.8" />
      ))}
      <line x1="67" y1={top + 52} x2="67" y2={STAGE.floorY - 10} stroke="#4a505b" strokeWidth="2" />
      <line x1="77" y1={top + 52} x2="77" y2={STAGE.floorY - 10} stroke="#4a505b" strokeWidth="2" />
      {/* сиденье */}
      <rect x={seat.cx - 56} y={seat.hipY + 6} width="112" height="14" rx="5" fill="#2b2f37" stroke={COLORS.outline} strokeWidth="3.2" />
      <line x1={seat.cx - 44} y1={seat.hipY + 9.5} x2={seat.cx + 44} y2={seat.hipY + 9.5} stroke="rgba(255,255,255,0.12)" strokeWidth="2" strokeLinecap="round" />
      <Cap a={{ x: seat.cx, y: seat.hipY + 20 }} b={{ x: seat.cx, y: STAGE.floorY - 5 }} w={11} color="#1e2128" outline={2.6} />
      <Cap a={{ x: seat.cx - 34, y: STAGE.floorY - 4 }} b={{ x: seat.cx + 34, y: STAGE.floorY - 4 }} w={6} color="#272b33" outline={2.4} />
      <Pulley x={240} y={pulleyY} />
    </g>
  );
}

/* ---------- Подсветка мышц ---------- */

function sideHighlights(g: SideGeometry, pose: SidePose, key: MuscleKey): Highlight[] {
  const t = (pose.torso - 90) * RAD;
  const u = { x: Math.sin(pose.torso * RAD), y: -Math.cos(pose.torso * RAD) };
  const w = { x: Math.cos(pose.torso * RAD), y: Math.sin(pose.torso * RAD) };
  const P = (along: number, fwd: number): Pt => ({
    x: g.hip.x + u.x * along + w.x * fwd,
    y: g.hip.y + u.y * along + w.y * fwd,
  });
  const deg = (pose.torso - 90 + 360) % 360;
  const at = (a: Pt, b: Pt, tt: number, offset: number): Highlight => {
    const r = alongNormal(a, b, tt, offset);
    return { cx: r.pt.x, cy: r.pt.y, rx: 1, ry: 1, rot: r.angleDeg };
  };

  switch (key) {
    case 'quads': {
      const r = at(g.hip, g.knee, 0.5, -3.8);
      return [{ ...r, rx: 19, ry: 9.5 }];
    }
    case 'hamstrings': {
      const r = at(g.hip, g.knee, 0.55, 3.8);
      return [{ ...r, rx: 19, ry: 8.5 }];
    }
    case 'calves': {
      const r = at(g.knee, g.ankle, 0.42, 3.2);
      return [{ ...r, rx: 15, ry: 8 }];
    }
    case 'glutes': {
      const c = P(0, -9.5);
      return [{ cx: c.x, cy: c.y, rx: 11.5, ry: 12, rot: 0 }];
    }
    case 'core': {
      const c = P(22, 7.5);
      return [{ cx: c.x, cy: c.y, rx: 15.5, ry: 8.5, rot: deg }];
    }
    case 'lowerBack': {
      const c = P(26, -7);
      return [{ cx: c.x, cy: c.y, rx: 14, ry: 7, rot: deg }];
    }
    case 'chest': {
      const c = P(47, 13);
      return [{ cx: c.x, cy: c.y, rx: 16, ry: 8.5, rot: deg }];
    }
    case 'lats': {
      const c = P(44, -11.5);
      return [{ cx: c.x, cy: c.y, rx: 15, ry: 7, rot: deg }];
    }
    case 'upperBack': {
      const c = P(51, -9);
      return [{ cx: c.x, cy: c.y, rx: 13, ry: 8.5, rot: deg }];
    }
    case 'traps': {
      const c = P(60, -4);
      return [{ cx: c.x, cy: c.y, rx: 10, ry: 6.5, rot: deg }];
    }
    case 'frontDelts': {
      const c = P(51, 9);
      return [{ cx: c.x, cy: c.y, rx: 9, ry: 8.5, rot: 0 }];
    }
    case 'sideDelts':
    case 'rearDelts': {
      const c = P(58, -2);
      return [{ cx: c.x, cy: c.y, rx: 9.5, ry: 9.5, rot: 0 }];
    }
    case 'biceps': {
      const r = at(g.shoulder, g.elbow, 0.5, -3.2);
      return [{ ...r, rx: 14, ry: 6.5 }];
    }
    case 'triceps': {
      const r = at(g.shoulder, g.elbow, 0.5, 3.2);
      return [{ ...r, rx: 14, ry: 6.5 }];
    }
    case 'forearms': {
      const r = at(g.elbow, g.hand, 0.45, 0);
      return [{ ...r, rx: 12, ry: 5.5 }];
    }
    default:
      return [];
  }
}

function frontHighlights(g: FrontGeometry, key: MuscleKey): Highlight[] {
  const { cx, shoulderY, hipY } = g;
  const sym = (pt: (side: -1 | 1) => Highlight): Highlight[] => [pt(-1), pt(1)];
  switch (key) {
    case 'lats':
      return sym((s) => ({ cx: cx + s * 18.5, cy: shoulderY + 27, rx: 8.5, ry: 21, rot: s * 9 }));
    case 'chest':
      return sym((s) => ({ cx: cx + s * 11, cy: shoulderY + 20, rx: 10.5, ry: 8.5, rot: 0 }));
    case 'traps':
      return [{ cx, cy: shoulderY + 2, rx: 25, ry: 8.5, rot: 0 }];
    case 'sideDelts':
      return sym((s) => ({ cx: cx + s * 24.5, cy: shoulderY + 2, rx: 9.5, ry: 10.5, rot: 0 }));
    case 'biceps': {
      const l = alongNormal(g.shoulderL, g.elbowL, 0.5, 0);
      const r = alongNormal(g.shoulderR, g.elbowR, 0.5, 0);
      return [
        { cx: l.pt.x, cy: l.pt.y, rx: 13, ry: 7.5, rot: l.angleDeg },
        { cx: r.pt.x, cy: r.pt.y, rx: 13, ry: 7.5, rot: r.angleDeg },
      ];
    }
    case 'triceps': {
      const l = alongNormal(g.shoulderL, g.elbowL, 0.5, 0);
      const r = alongNormal(g.shoulderR, g.elbowR, 0.5, 0);
      return [
        { cx: l.pt.x, cy: l.pt.y, rx: 13, ry: 7.5, rot: l.angleDeg },
        { cx: r.pt.x, cy: r.pt.y, rx: 13, ry: 7.5, rot: r.angleDeg },
      ];
    }
    case 'forearms': {
      const l = alongNormal(g.elbowL, g.handL, 0.45, 0);
      const r = alongNormal(g.elbowR, g.handR, 0.45, 0);
      return [
        { cx: l.pt.x, cy: l.pt.y, rx: 12, ry: 6, rot: l.angleDeg },
        { cx: r.pt.x, cy: r.pt.y, rx: 12, ry: 6, rot: r.angleDeg },
      ];
    }
    case 'core':
      return [{ cx, cy: hipY - 17, rx: 15, ry: 18, rot: 0 }];
    case 'quads': {
      const l = alongNormal(g.hipL, g.kneeL, 0.5, 0);
      const r = alongNormal(g.hipR, g.kneeR, 0.5, 0);
      return [
        { cx: l.pt.x, cy: l.pt.y, rx: 20, ry: 9.5, rot: l.angleDeg },
        { cx: r.pt.x, cy: r.pt.y, rx: 20, ry: 9.5, rot: r.angleDeg },
      ];
    }
    case 'calves': {
      const l = alongNormal(g.kneeL, g.ankleL, 0.42, 0);
      const r = alongNormal(g.kneeR, g.ankleR, 0.42, 0);
      return [
        { cx: l.pt.x, cy: l.pt.y, rx: 14, ry: 7.5, rot: l.angleDeg },
        { cx: r.pt.x, cy: r.pt.y, rx: 14, ry: 7.5, rot: r.angleDeg },
      ];
    }
    case 'glutes':
      return sym((s) => ({ cx: cx + s * 10, cy: hipY + 5, rx: 10, ry: 10, rot: 0 }));
    default:
      return [];
  }
}

/* ---------- Фигуры ---------- */

function SideTorso({
  pose,
  g,
  uid,
}: {
  pose: SidePose;
  g: SideGeometry;
  uid: string;
}) {
  const t = pose.torso * RAD;
  const u = { x: Math.sin(t), y: -Math.cos(t) };
  const w = { x: Math.cos(t), y: Math.sin(t) };
  const P = (along: number, fwd: number): Pt => ({
    x: g.hip.x + u.x * along + w.x * fwd,
    y: g.hip.y + u.y * along + w.y * fwd,
  });
  const torso = smoothClosed(
    [
      [-18, 2],
      [-15, -8],
      [-12, -15],
      [-3, -19],
      [10, -16],
      [26, -14],
      [42, -17],
      [56, -15],
      [64, -5],
      [62, 7],
      [55, 15],
      [44, 19],
      [32, 16],
      [20, 13],
      [8, 15],
      [-4, 17],
      [-13, 13],
    ].map(([a, f]) => P(a, f)),
  );
  const shorts = smoothClosed(
    [
      [-19, 4],
      [-18, -6],
      [-13, -14],
      [-5, -20],
      [4, -18],
      [9, -11],
      [9, 14],
      [4, 18],
      [-5, 19],
      [-14, 15],
    ].map(([a, f]) => P(a, f)),
  );
  const wb1 = P(9.4, -11);
  const wb2 = P(9.4, 14.5);
  const seam1 = P(0, 15.5);
  const seam2 = P(-1, -17.5);

  return (
    <g>
      <path d={torso} fill={`url(#${uid}-torso)`} stroke={COLORS.outline} strokeWidth="3.6" strokeLinejoin="round" />
      <path d={shorts} fill={COLORS.suit} stroke={COLORS.outline} strokeWidth="3.4" strokeLinejoin="round" />
      <line x1={wb1.x} y1={wb1.y} x2={wb2.x} y2={wb2.y} stroke="rgba(255,255,255,0.16)" strokeWidth="1.6" strokeLinecap="round" />
      <line x1={seam1.x} y1={seam1.y} x2={seam2.x} y2={seam2.y} stroke="rgba(255,255,255,0.14)" strokeWidth="1.4" />
    </g>
  );
}

function SideFigure({ pose, g, uid, headLast = false }: { pose: SidePose; g: SideGeometry; uid: string; headLast?: boolean }) {
  const headA = pose.torso + (pose.head ?? 0);
  const headNode = (
    <g transform={`translate(${g.head.x.toFixed(1)} ${g.head.y.toFixed(1)}) rotate(${headA.toFixed(1)})`}>
      <circle r="15.5" fill={`url(#${uid}-body)`} stroke={COLORS.outline} strokeWidth="3.5" />
      <g clipPath={`url(#${uid}-clip)`}>
        <rect x="-16.5" y="-16.5" width="20.5" height="13" fill="#252931" />
        <rect x="-16.5" y="-16.5" width="3.2" height="13" fill={COLORS.red} />
      </g>
    </g>
  );
  const armNode = (
    <>
      <Chain
        color={COLORS.limb}
        segs={[
          { a: g.shoulder, b: g.elbow, w: 14.5 },
          { a: g.elbow, b: g.hand, w: 12 },
        ]}
      />
      <circle cx={g.hand.x} cy={g.hand.y} r="5.6" fill={COLORS.body} stroke={COLORS.outline} strokeWidth="3" />
    </>
  );
  return (
    <g>
      {g.rear && (
        <>
          <Chain
            color={COLORS.far}
            segs={[
              { a: { x: pose.hipX - 2, y: pose.hipY }, b: g.rear.knee, w: 21 },
              { a: g.rear.knee, b: g.rear.ankle, w: 15 },
            ]}
          />
          <Foot foot={g.rear.foot} color={COLORS.far} />
        </>
      )}

      <Chain
        color={COLORS.limb}
        segs={[
          { a: g.hip, b: g.knee, w: 22 },
          { a: g.knee, b: g.ankle, w: 15.5 },
        ]}
      />
      <Foot foot={g.foot} color={COLORS.limb} />

      <SideTorso pose={pose} g={g} uid={uid} />

      <Cap a={{ x: g.shoulder.x * 0.94 + g.head.x * 0.06 - 1, y: g.shoulder.y - 2 }} b={g.head} w={12} color={COLORS.body} />

      {headLast ? (
        <>
          {armNode}
          {headNode}
        </>
      ) : (
        <>
          {headNode}
          {armNode}
        </>
      )}
    </g>
  );
}

function FrontFigure({
  pose,
  g,
  uid,
  stance,
}: {
  pose: FrontPose;
  g: FrontGeometry;
  uid: string;
  stance: 'stand' | 'sit';
}) {
  const { cx, shoulderY, hipY } = g;
  const torso = smoothClosed(
    [
      { x: cx, y: shoulderY - 7 },
      { x: cx + 10, y: shoulderY - 6 },
      { x: cx + 21, y: shoulderY - 1 },
      { x: cx + 27, y: shoulderY + 10 },
      { x: cx + 24, y: shoulderY + 24 },
      { x: cx + 19, y: shoulderY + 38 },
      { x: cx + 16, y: hipY - 12 },
      { x: cx + 19, y: hipY + 7 },
      { x: cx + 9, y: hipY + 14 },
      { x: cx, y: hipY + 15 },
      { x: cx - 9, y: hipY + 14 },
      { x: cx - 19, y: hipY + 7 },
      { x: cx - 16, y: hipY - 12 },
      { x: cx - 19, y: shoulderY + 38 },
      { x: cx - 24, y: shoulderY + 24 },
      { x: cx - 27, y: shoulderY + 10 },
      { x: cx - 21, y: shoulderY - 1 },
      { x: cx - 10, y: shoulderY - 6 },
    ],
  );
  const shorts = smoothClosed([
    { x: cx - 20, y: hipY - 11 },
    { x: cx - 20.5, y: hipY + 8 },
    { x: cx - 10, y: hipY + 15 },
    { x: cx, y: hipY + 16 },
    { x: cx + 10, y: hipY + 15 },
    { x: cx + 20.5, y: hipY + 8 },
    { x: cx + 20, y: hipY - 11 },
  ]);
  const foot = (ankle: Pt, side: -1 | 1) => ({
    a: ankle,
    b: { x: ankle.x + side * (stance === 'sit' ? 8 : 6), y: Math.min(ankle.y + 9, STAGE.floorY - 3) },
  });
  const fl = foot(g.ankleL, -1);
  const fr = foot(g.ankleR, 1);

  return (
    <g>
      <Chain
        color={COLORS.limb}
        segs={[
          { a: g.hipL, b: g.kneeL, w: 22 },
          { a: g.kneeL, b: g.ankleL, w: 15.5 },
          { a: fl.a, b: fl.b, w: 10 },
        ]}
      />
      <Chain
        color={COLORS.limb}
        segs={[
          { a: g.hipR, b: g.kneeR, w: 22 },
          { a: g.kneeR, b: g.ankleR, w: 15.5 },
          { a: fr.a, b: fr.b, w: 10 },
        ]}
      />

      <path d={torso} fill={`url(#${uid}-torso)`} stroke={COLORS.outline} strokeWidth="3.6" strokeLinejoin="round" />
      <path d={shorts} fill={COLORS.suit} stroke={COLORS.outline} strokeWidth="3.4" strokeLinejoin="round" />
      <line x1={cx - 19.5} y1={hipY - 11} x2={cx + 19.5} y2={hipY - 11} stroke="rgba(255,255,255,0.16)" strokeWidth="1.6" strokeLinecap="round" />
      <line x1={cx} y1={hipY - 10} x2={cx} y2={hipY + 15} stroke="rgba(255,255,255,0.14)" strokeWidth="1.4" />

      <Cap a={{ x: cx, y: shoulderY - 5 }} b={g.head} w={12} color={COLORS.body} />

      <g transform={`translate(${g.head.x.toFixed(1)} ${g.head.y.toFixed(1)}) rotate(${(pose.head ?? 0).toFixed(1)})`}>
        <circle r="15.5" fill={`url(#${uid}-body)`} stroke={COLORS.outline} strokeWidth="3.5" />
        <g clipPath={`url(#${uid}-clip)`}>
          <rect x="-16.5" y="-16.5" width="33" height="10.5" fill="#252931" />
          <rect x="-16.5" y="-16.5" width="33" height="2.6" fill={COLORS.red} />
        </g>
      </g>

      <Chain
        color={COLORS.limb}
        segs={[
          { a: g.shoulderL, b: g.elbowL, w: 14.5 },
          { a: g.elbowL, b: g.handL, w: 12 },
        ]}
      />
      <circle cx={g.handL.x} cy={g.handL.y} r="5.6" fill={COLORS.body} stroke={COLORS.outline} strokeWidth="3" />
      <Chain
        color={COLORS.limb}
        segs={[
          { a: g.shoulderR, b: g.elbowR, w: 14.5 },
          { a: g.elbowR, b: g.handR, w: 12 },
        ]}
      />
      <circle cx={g.handR.x} cy={g.handR.y} r="5.6" fill={COLORS.body} stroke={COLORS.outline} strokeWidth="3" />
    </g>
  );
}

/* ---------- Сцена ---------- */

export interface AnimationSceneProps {
  config: AnimationConfig;
  pose: SidePose | FrontPose;
  playing?: boolean;
  idPrefix?: string;
  className?: string;
}

export default function AnimationScene({ config, pose, playing = false, idPrefix = 'ag', className = '' }: AnimationSceneProps) {
  const uid = idPrefix;
  const isSide = config.view === 'side';
  const view = config.viewBox ?? suggestViewBox(config);
  const baseSideG = isSide ? solveSide(pose as SidePose) : null;
  // В приседе со штангой на спине кисть лежит на грифе: локоть задаём углом, кисть — точкой грифа.
  let sideG: SideGeometry | null = baseSideG;
  if (baseSideG && config.view === 'side' && config.equipment.kind === 'barbell' && config.equipment.anchor === 'back') {
    const p = pose as SidePose;
    const elbow: Pt = {
      x: baseSideG.shoulder.x + 36 * Math.sin(p.upper * RAD),
      y: baseSideG.shoulder.y + 36 * Math.cos(p.upper * RAD),
    };
    sideG = { ...baseSideG, elbow, hand: baseSideG.barBack };
  }
  const frontG = !isSide ? solveFront(pose as FrontPose, (config as FrontConfig).stance ?? 'stand') : null;

  const guideLines = (config.guides ?? []).map((guide: Guide, i: number) => {
    if (guide.type === 'v') {
      return (
        <g key={`gl${i}`}>
          <line x1={guide.at} y1={guide.from} x2={guide.at} y2={guide.to} stroke="rgba(8,8,10,0.55)" strokeWidth="3" strokeLinecap="round" />
          <line x1={guide.at} y1={guide.from} x2={guide.at} y2={guide.to} stroke="rgba(255,196,0,0.72)" strokeWidth="1.4" strokeDasharray="4 5" />
          <line x1={guide.at - 4.5} y1={guide.from} x2={guide.at + 4.5} y2={guide.from} stroke="rgba(255,196,0,0.9)" strokeWidth="1.6" />
          <line x1={guide.at - 4.5} y1={guide.to} x2={guide.at + 4.5} y2={guide.to} stroke="rgba(255,196,0,0.9)" strokeWidth="1.6" />
        </g>
      );
    }
    return (
      <g key={`gl${i}`}>
        <line x1={guide.from} y1={guide.at} x2={guide.to} y2={guide.at} stroke="rgba(8,8,10,0.55)" strokeWidth="3" strokeLinecap="round" />
        <line x1={guide.from} y1={guide.at} x2={guide.to} y2={guide.at} stroke="rgba(255,196,0,0.72)" strokeWidth="1.4" strokeDasharray="4 5" />
      </g>
    );
  });

  const guideLabels = (config.guides ?? [])
    .filter((guide) => Boolean(guide.label))
    .map((guide, i) => {
      const label = guide.label ?? '';
      const mono = { fontFamily: "'JetBrains Mono Variable', monospace", fontSize: '8.2', letterSpacing: '0.4' } as const;
      if (guide.type === 'v') {
        const mono = { fontFamily: "'JetBrains Mono Variable', monospace", fontSize: '8.2', letterSpacing: '0.4' } as const;
        const label = guide.label ?? '';
        if (guide.labelAt === 'bottom') {
          const baseline = Math.min(302, guide.to) - 12;
          const x = guide.at + 24;
          const w = label.length * 5.1 + 10;
          return (
            <g key={`gt${i}`}>
              <rect x={x - 4} y={baseline - 9.5} width={w} height={12.5} fill="rgba(8,8,10,0.86)" />
              <text x={x} y={baseline} {...mono} fill="rgba(255,196,0,0.86)">
                {label}
              </text>
            </g>
          );
        }
        const baseline = guide.from - 2;
        const x = guide.at + 8;
        const w = label.length * 5.1 + 10;
        return (
          <g key={`gt${i}`}>
            <rect x={x - 4} y={baseline - 9.5} width={w} height={12.5} fill="rgba(8,8,10,0.86)" />
            <text x={x} y={baseline} {...mono} fill="rgba(255,196,0,0.86)">
              {label}
            </text>
          </g>
        );
      }
      return (
        <text key={`gt${i}`} x={guide.to + 6} y={guide.at + 3} {...mono} fill="rgba(255,196,0,0.86)">
          {label}
        </text>
      );
    });

  const highlights: Highlight[] = sideG
    ? config.muscles.flatMap((m) => sideHighlights(sideG, pose as SidePose, m))
    : frontG
      ? config.muscles.flatMap((m) => frontHighlights(frontG, m))
      : [];

  const props = (config.props ?? []) as SideProp[];
  const backProps = props.filter((p) => p.type === 'bench' || p.type === 'pullupBar' || p.type === 'cableTower' || p.type === 'latSide');
  const towerProps = props.filter((p) => p.type === 'latTower');

  const renderBackProp = (prop: SideProp) => {
    switch (prop.type) {
      case 'bench':
        return <BenchProp key={`b-${prop.x}`} x={prop.x} y={prop.y} width={prop.width} />;
      case 'pullupBar':
        return <PullupBarProp key={`pb-${prop.y}`} x1={prop.x1} x2={prop.x2} y={prop.y} />;
      case 'cableTower':
        return <CableTowerProp key={`ct-${prop.x}`} x={prop.x} top={prop.top} pulleyY={prop.pulleyY} pulleyX={prop.pulleyX} />;
      case 'latSide':
        return <LatSideProp key={`ls-${prop.pulleyX}`} top={prop.top} pulleyX={prop.pulleyX} pulleyY={prop.pulleyY} columnX={prop.columnX} />;
      case 'latTower':
        return null;
      default:
        return null;
    }
  };

  const renderTower = (prop: Extract<SideProp, { type: 'latTower' }>) => (
    <LatTowerProp key={`lt-${prop.top}`} top={prop.top} pulleyY={prop.pulleyY} seat={{ cx: (pose as FrontPose).hipX, hipY: config.frames[0] && 'hipY' in config.frames[0] ? (config.frames[0] as FrontPose).hipY : (pose as FrontPose).hipY }} />
  );

  /* --- Передний план: инвентарь в руках и тросы --- */
  const foreground: ReactNode[] = [];
  if (sideG) {
    const eq = (config as SideConfig).equipment as SideEquipment;
    // Инвентарь показываем в проекции: сбоку — торец блина, голова гантели, торец перекладины/рукояти.
    if (eq.kind === 'barbell') {
      const pt = eq.anchor === 'back' ? sideG.barBack : sideG.hand;
      foreground.push(<Plate key="plate" x={pt.x} y={pt.y} uid={uid} />);
    } else if (eq.kind === 'dumbbell') {
      foreground.push(<DumbbellHead key="db" x={sideG.hand.x} y={sideG.hand.y} />);
    } else if (eq.kind === 'barEnd') {
      foreground.push(<GripEnd key="barend" x={sideG.hand.x} y={sideG.hand.y} />);
    }
    const cableTower = props.find((p) => p.type === 'cableTower') as Extract<SideProp, { type: 'cableTower' }> | undefined;
    const latSide = props.find((p) => p.type === 'latSide') as Extract<SideProp, { type: 'latSide' }> | undefined;
    const cableSrc = cableTower
      ? { x: cableTower.pulleyX ?? cableTower.x, y: cableTower.pulleyY }
      : latSide
        ? { x: latSide.pulleyX, y: latSide.pulleyY }
        : null;
    if (cableSrc) {
      foreground.push(
        <CableLine key="cable" from={{ x: cableSrc.x, y: cableSrc.y + 4 }} to={{ x: sideG.hand.x, y: sideG.hand.y - 7 }} />,
      );
    }
    if (eq.kind === 'cableHandle') {
      foreground.push(<GripEnd key="grip" x={sideG.hand.x} y={sideG.hand.y} />);
    }
  }
  if (frontG) {
    const eq = (config as FrontConfig).equipment as FrontEquipment;
    if (eq.kind === 'dumbbells') {
      foreground.push(<DumbbellHead key="dbl" x={frontG.handL.x} y={frontG.handL.y} />);
      foreground.push(<DumbbellHead key="dbr" x={frontG.handR.x} y={frontG.handR.y} />);
    }
  }

  const hazard = Array.from({ length: 33 }, (_, i) => `M ${i * 15 + 2} 304 l 4 6`).join(' ');
  const groundShadow = sideG
    ? { cx: sideG.hip.x + (config.slug === 'bench-press' || config.slug === 'push-ups' ? 32 : 8), rx: 86, cy: 303 }
    : frontG
      ? { cx: frontG.cx, rx: 60, cy: 303 }
      : { cx: 240, rx: 70, cy: 303 };

  return (
    <svg
      viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
      className={`ag ${className}`.trim()}
      role="img"
      aria-label={config.description}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern id={`${uid}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.032)" strokeWidth="1" />
        </pattern>
        <radialGradient id={`${uid}-glow`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e11d2e" stopOpacity="0.26" />
          <stop offset="0.55" stopColor="#e11d2e" stopOpacity="0.06" />
          <stop offset="1" stopColor="#e11d2e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-plate`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#474c58" />
          <stop offset="0.55" stopColor="#1d2026" />
          <stop offset="1" stopColor="#0e1014" />
        </radialGradient>
        <radialGradient id={`${uid}-steel`} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" stopColor="#f1f2f4" />
          <stop offset="0.55" stopColor="#b9bdc5" />
          <stop offset="1" stopColor="#7c818b" />
        </radialGradient>
        <linearGradient id={`${uid}-torso`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7a8290" />
          <stop offset="0.45" stopColor="#525a67" />
          <stop offset="1" stopColor="#2c313a" />
        </linearGradient>
        <radialGradient id={`${uid}-body`} cx="0.36" cy="0.3" r="0.85">
          <stop offset="0" stopColor="#f6f7f8" />
          <stop offset="0.6" stopColor="#dfe2e6" />
          <stop offset="1" stopColor="#a8aeb7" />
        </radialGradient>
        <filter id={`${uid}-blur`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="3.4" />
        </filter>
        <filter id={`${uid}-soft`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
        <clipPath id={`${uid}-clip`}>
          <circle cx="0" cy="0" r="15.5" />
        </clipPath>
      </defs>

      <rect x="0" y="0" width={STAGE.width} height={STAGE.height} fill={COLORS.bg} />
      <rect x="0" y="0" width={STAGE.width} height={STAGE.height} fill={`url(#${uid}-grid)`} />
      <circle cx={view.x + view.w * 0.84} cy={view.y + view.h * 0.08} r={Math.max(view.w, view.h) * 0.72} fill={`url(#${uid}-glow)`} />

      {towerProps.map(renderTower)}
      {backProps.map(renderBackProp)}

      {/* Тень на полу */}
      <ellipse cx={groundShadow.cx} cy={groundShadow.cy + 2} rx={groundShadow.rx} ry="6" fill="#000" opacity="0.5" filter={`url(#${uid}-soft)`} />

      {/* Фигура */}
      {sideG && (
        <SideFigure
          pose={pose as SidePose}
          g={sideG}
          uid={uid}
          headLast={config.view === 'side' ? Boolean(config.armBehindHead) : false}
        />
      )}
      {frontG && <FrontFigure pose={pose as FrontPose} g={frontG} uid={uid} stance={(config as FrontConfig).stance ?? 'stand'} />}

      {/* Подсветка рабочих мышц: мягкое свечение + плотное ядро */}
      {highlights.length > 0 && (
        <g className={`ag__hl${playing ? ' is-pulsing' : ''}`}>
          <g filter={`url(#${uid}-blur)`} opacity="0.6">
            {highlights.map((h, i) => (
              <ellipse key={i} cx={h.cx} cy={h.cy} rx={h.rx} ry={h.ry} transform={`rotate(${h.rot.toFixed(1)} ${h.cx.toFixed(1)} ${h.cy.toFixed(1)})`} fill={COLORS.redBright} />
            ))}
          </g>
          <g filter={`url(#${uid}-soft)`} opacity="0.22">
            {highlights.map((h, i) => (
              <ellipse key={i} cx={h.cx} cy={h.cy} rx={h.rx * 0.92} ry={h.ry * 0.92} transform={`rotate(${h.rot.toFixed(1)} ${h.cx.toFixed(1)} ${h.cy.toFixed(1)})`} fill={COLORS.redBright} />
            ))}
          </g>
        </g>
      )}

      {guideLines}
      {foreground}
      {guideLabels}

      {/* Пол */}
      <line x1="0" y1={STAGE.floorY} x2={STAGE.width} y2={STAGE.floorY} stroke="#30343c" strokeWidth="1.6" />
      <line x1="0" y1={STAGE.floorY + 1.8} x2={STAGE.width} y2={STAGE.floorY + 1.8} stroke="rgba(0,0,0,0.6)" strokeWidth="1.2" />
      <path d={hazard} stroke="rgba(255,196,0,0.3)" strokeWidth="3" fill="none" />
      <rect x="0" y={STAGE.floorY + 13} width={STAGE.width} height="15" fill="#050506" opacity="0.55" />
    </svg>
  );
}
