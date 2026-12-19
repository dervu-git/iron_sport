/**
 * IRON.SPORT — геометрия анимаций упражнений.
 *
 * Чистые функции без React: прямая кинематика для вида сбоку и спереди,
 * интерполяция поз и общие габариты сцены. Используются в AnimationScene
 * (рендер), ExerciseAnimation (интерактив) и тестах.
 */

export const STAGE = { width: 480, height: 330, floorY: 302 } as const;

/** Длины сегментов манекена (вид сбоку). */
export const SIDE = {
  torso: 58,
  thigh: 52,
  shin: 50,
  upper: 36,
  fore: 32,
  neck: 10,
  headR: 15.5,
} as const;

/** Длины сегментов манекена (вид спереди). */
export const FRONT = {
  torso: 54,
  shoulderHalf: 22,
  hipHalf: 10,
  thigh: 52,
  shin: 50,
  upper: 36,
  fore: 32,
  neck: 10,
  headR: 15.5,
} as const;

export interface Pt {
  x: number;
  y: number;
}

export interface SidePose {
  hipX: number;
  hipY: number;
  /** Наклон корпуса от вертикали: 0 — стоя, + — вперёд (по часовой стрелке). */
  torso: number;
  /** Бедро: 0 — вертикально вниз, + — колено вперёд. */
  thigh: number;
  /** Голень: 0 — вертикально вниз, + — стопа вперёд. */
  shin: number;
  /** Плечо: 0 — рука вниз, + — локоть вперёд, 180 — вверх. */
  upper: number;
  /** Предплечье: 0 — вниз, 180 — вверх. */
  fore: number;
  /** Дополнительная дальняя нога (выпад, сплит-присед). */
  rearThigh?: number;
  rearShin?: number;
  /** Подъём пятки дальней ноги, px. */
  rearHeelLift?: number;
  /** Подъём пятки опорной ноги (подъём на носки), px. */
  heelLift?: number;
  /** Дополнительный наклон головы, градусы. */
  head?: number;
  /** 'air' — стопы не привязаны к полу (вис, подъём ног в висе). */
  footMode?: 'floor' | 'air';
}

export interface FrontPose {
  hipX: number;
  hipY: number;
  /** Половина расстояния между кистями от центра тела. */
  handX: number;
  /** Абсолютная высота кистей, px. */
  handY: number;
  /** Разведение коленей в стойке, px на сторону. */
  kneeOut?: number;
  /** Наклон головы, градусы. */
  head?: number;
}

export type AnyPose = SidePose | FrontPose;

export interface SideFoot {
  heel: Pt;
  ball: Pt;
  toe: Pt;
}

export interface SideGeometry {
  hip: Pt;
  shoulder: Pt;
  head: Pt;
  knee: Pt;
  ankle: Pt;
  foot: SideFoot;
  elbow: Pt;
  hand: Pt;
  rear?: {
    knee: Pt;
    ankle: Pt;
    foot: SideFoot;
  };
  /** Точка на верхней части спины, где лежит штанга в приседе. */
  barBack: Pt;
}

export interface FrontGeometry {
  cx: number;
  hipY: number;
  shoulderY: number;
  head: Pt;
  shoulderL: Pt;
  shoulderR: Pt;
  elbowL: Pt;
  elbowR: Pt;
  handL: Pt;
  handR: Pt;
  hipL: Pt;
  hipR: Pt;
  kneeL: Pt;
  kneeR: Pt;
  ankleL: Pt;
  ankleR: Pt;
}

const RAD = Math.PI / 180;

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function smoothstep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

/** Плавное ускорение/замедление с лёгким акцентом в конце (ease-in-out). */
export function ease(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function solveSide(p: SidePose): SideGeometry {
  const hip: Pt = { x: p.hipX, y: p.hipY };
  const t = p.torso * RAD;
  const shoulder: Pt = {
    x: hip.x + SIDE.torso * Math.sin(t),
    y: hip.y - SIDE.torso * Math.cos(t),
  };
  const headT = (p.torso + (p.head ?? 0)) * RAD;
  const head: Pt = {
    x: shoulder.x + (SIDE.neck + SIDE.headR) * Math.sin(headT),
    y: shoulder.y - (SIDE.neck + SIDE.headR) * Math.cos(headT),
  };

  const thigh = p.thigh * RAD;
  const knee: Pt = { x: hip.x + SIDE.thigh * Math.sin(thigh), y: hip.y + SIDE.thigh * Math.cos(thigh) };
  const shin = p.shin * RAD;
  const ankle: Pt = { x: knee.x + SIDE.shin * Math.sin(shin), y: knee.y + SIDE.shin * Math.cos(shin) };

  const heelLift = Math.max(0, p.heelLift ?? 0);
  let foot: SideFoot;
  if (p.footMode === 'air') {
    foot = {
      heel: { x: ankle.x - 9, y: ankle.y + 7 },
      ball: { x: ankle.x + 14, y: ankle.y + 10.5 },
      toe: { x: ankle.x + 23, y: ankle.y + 9 },
    };
  } else {
    // Стопа стоит на полу: носок фиксирован, пятка поднимается на heelLift.
    foot = {
      heel: { x: ankle.x - 9 - heelLift * 0.3, y: STAGE.floorY - 4.5 - heelLift },
      ball: { x: ankle.x + 14, y: STAGE.floorY - 4.5 },
      toe: { x: ankle.x + 23, y: STAGE.floorY - 4 },
    };
  }

  const upper = p.upper * RAD;
  const elbow: Pt = { x: shoulder.x + SIDE.upper * Math.sin(upper), y: shoulder.y + SIDE.upper * Math.cos(upper) };
  const fore = p.fore * RAD;
  const hand: Pt = { x: elbow.x + SIDE.fore * Math.sin(fore), y: elbow.y + SIDE.fore * Math.cos(fore) };

  let rear: SideGeometry['rear'];
  if (p.rearThigh != null) {
    const rThigh = p.rearThigh * RAD;
    const rk: Pt = { x: hip.x - 2 + SIDE.thigh * Math.sin(rThigh), y: hip.y + SIDE.thigh * Math.cos(rThigh) };
    const rShin = (p.rearShin ?? 0) * RAD;
    const ra: Pt = { x: rk.x + SIDE.shin * Math.sin(rShin), y: rk.y + SIDE.shin * Math.cos(rShin) };
    const rl = Math.max(0, p.rearHeelLift ?? 0);
    let rFoot: SideFoot;
    if (p.footMode === 'air') {
      rFoot = {
        heel: { x: ra.x - 9, y: ra.y + 7 },
        ball: { x: ra.x + 14, y: ra.y + 10.5 },
        toe: { x: ra.x + 23, y: ra.y + 9 },
      };
    } else {
      rFoot = {
        heel: { x: ra.x - 9 - rl * 0.3, y: STAGE.floorY - 4.5 - rl },
        ball: { x: ra.x + 14, y: STAGE.floorY - 4.5 },
        toe: { x: ra.x + 23, y: STAGE.floorY - 4 },
      };
    }
    rear = { knee: rk, ankle: ra, foot: rFoot };
  }

  // Точка на верхней части спины, где лежит штанга в приседе: на линии спины, чуть ниже плеча.
  const barBack: Pt = {
    x: shoulder.x - Math.sin(t) * 16 - Math.cos(t) * 16,
    y: shoulder.y + Math.cos(t) * 16 - Math.sin(t) * 16,
  };

  return { hip, shoulder, head, knee, ankle, foot, elbow, hand, rear, barBack };
}

/** Двухзвенная ИК руки в плоскости лица: локоть выбирается ниже и наружу. */
function solveFrontArm(shoulder: Pt, hand: Pt, cx: number): Pt {
  const a = FRONT.upper;
  const b = FRONT.fore;
  const dx = hand.x - shoulder.x;
  const dy = hand.y - shoulder.y;
  const raw = Math.hypot(dx, dy);
  const d = clamp(raw, Math.abs(a - b) + 0.5, a + b - 0.25);
  const ux = raw > 0.001 ? dx / raw : 0;
  const uy = raw > 0.001 ? dy / raw : 1;
  const along = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - along * along));
  const bx = shoulder.x + ux * along;
  const by = shoulder.y + uy * along;
  // Два перпендикуляра к направлению «плечо → кисть».
  const e1: Pt = { x: bx - uy * h, y: by + ux * h };
  const e2: Pt = { x: bx + uy * h, y: by - ux * h };
  const score = (pt: Pt) => pt.y * 1.0 + Math.abs(pt.x - cx) * 0.35;
  return score(e1) >= score(e2) ? e1 : e2;
}

export function solveFront(p: FrontPose, stance: 'stand' | 'sit' = 'stand'): FrontGeometry {
  const cx = p.hipX;
  const hipY = p.hipY;
  const shoulderY = hipY - FRONT.torso;
  const head: Pt = { x: cx + Math.sin((p.head ?? 0) * RAD) * (FRONT.neck + FRONT.headR), y: shoulderY - Math.cos((p.head ?? 0) * RAD) * (FRONT.neck + FRONT.headR) };
  const shoulderL: Pt = { x: cx - FRONT.shoulderHalf, y: shoulderY + 2 };
  const shoulderR: Pt = { x: cx + FRONT.shoulderHalf, y: shoulderY + 2 };
  const handL: Pt = { x: cx - p.handX, y: p.handY };
  const handR: Pt = { x: cx + p.handX, y: p.handY };
  const elbowL = solveFrontArm(shoulderL, handL, cx);
  const elbowR = solveFrontArm(shoulderR, handR, cx);

  const hipL: Pt = { x: cx - FRONT.hipHalf, y: hipY + 2 };
  const hipR: Pt = { x: cx + FRONT.hipHalf, y: hipY + 2 };
  const kneeOut = p.kneeOut ?? 0;

  let kneeL: Pt;
  let kneeR: Pt;
  let ankleL: Pt;
  let ankleR: Pt;
  if (stance === 'sit') {
    const out = 14 + kneeOut;
    kneeL = { x: cx - FRONT.hipHalf - out, y: hipY + 20 };
    kneeR = { x: cx + FRONT.hipHalf + out, y: hipY + 20 };
    ankleL = { x: kneeL.x + 2, y: STAGE.floorY - 10 };
    ankleR = { x: kneeR.x - 2, y: STAGE.floorY - 10 };
  } else {
    const out = 4 + kneeOut;
    kneeL = { x: cx - FRONT.hipHalf - out, y: hipY + 52 };
    kneeR = { x: cx + FRONT.hipHalf + out, y: hipY + 52 };
    ankleL = { x: kneeL.x, y: kneeL.y + 50 };
    ankleR = { x: kneeR.x, y: kneeR.y + 50 };
  }

  return { cx, hipY, shoulderY, head, shoulderL, shoulderR, elbowL, elbowR, handL, handR, hipL, hipR, kneeL, kneeR, ankleL, ankleR };
}

export function blendSide(a: SidePose, b: SidePose, t: number): SidePose {
  const mix = (x: number | undefined, y: number | undefined, fallback: number) => lerp(x ?? fallback, y ?? fallback, t);
  const out: SidePose = {
    hipX: lerp(a.hipX, b.hipX, t),
    hipY: lerp(a.hipY, b.hipY, t),
    torso: lerp(a.torso, b.torso, t),
    thigh: lerp(a.thigh, b.thigh, t),
    shin: lerp(a.shin, b.shin, t),
    upper: lerp(a.upper, b.upper, t),
    fore: lerp(a.fore, b.fore, t),
    heelLift: mix(a.heelLift, b.heelLift, 0),
  };
  if (a.rearThigh != null || b.rearThigh != null) {
    out.rearThigh = mix(a.rearThigh, b.rearThigh, a.rearThigh ?? a.thigh);
    out.rearShin = mix(a.rearShin, b.rearShin, a.rearShin ?? a.shin);
    out.rearHeelLift = mix(a.rearHeelLift, b.rearHeelLift, 0);
  }
  if (a.head != null || b.head != null) out.head = mix(a.head, b.head, 0);
  const footMode = a.footMode ?? b.footMode;
  if (footMode) out.footMode = footMode;
  return out;
}

/**
 * Двухзвенная ИК ноги: из положения таза и целевого положения стопы находит
 * углы бедра и голени (колено вперёд). Нужна, чтобы стопа не «плавала» и не
 * проваливалась под пол при интерполяции между ключевыми позами.
 */
export function solveLegIK(hip: Pt, target: Pt): { thigh: number; shin: number } {
  const a = SIDE.thigh;
  const b = SIDE.shin;
  const dx = target.x - hip.x;
  const dy = target.y - hip.y;
  const raw = Math.hypot(dx, dy) || 0.001;
  const d = clamp(raw, Math.abs(a - b) + 0.5, a + b - 0.12);
  const dir = Math.atan2(dx, dy);
  const cosA = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
  const alpha = Math.acos(cosA);
  const thigh = dir + alpha;
  const tx = dx * (d / raw);
  const ty = dy * (d / raw);
  const knee: Pt = { x: hip.x + a * Math.sin(thigh), y: hip.y + a * Math.cos(thigh) };
  const shin = Math.atan2(hip.x + tx - knee.x, hip.y + ty - knee.y);
  return { thigh: thigh / RAD, shin: shin / RAD };
}

/**
 * Интерполяция позы для вида сбоку с фиксацией стоп: таз, корпус и руки
 * интерполируются линейно, а положения стоп — по прямой между крайними
 * точками; углы ног восстанавливаются через ИК. Стопа не скользит и не
 * уходит под пол в середине движения.
 */
export function interpolateSide(a: SidePose, b: SidePose, t: number): SidePose {
  const out = blendSide(a, b, t);
  const ga = solveSide(a);
  const gb = solveSide(b);
  const target = { x: lerp(ga.ankle.x, gb.ankle.x, t), y: lerp(ga.ankle.y, gb.ankle.y, t) };
  const front = solveLegIK({ x: out.hipX, y: out.hipY }, target);
  out.thigh = front.thigh;
  out.shin = front.shin;
  if (out.rearThigh != null) {
    const ra = ga.rear?.ankle ?? ga.ankle;
    const rb = gb.rear?.ankle ?? gb.ankle;
    const rearTarget = { x: lerp(ra.x, rb.x, t), y: lerp(ra.y, rb.y, t) };
    const rear = solveLegIK({ x: out.hipX - 2, y: out.hipY }, rearTarget);
    out.rearThigh = rear.thigh;
    out.rearShin = rear.shin;
  }
  return out;
}

export function blendFront(a: FrontPose, b: FrontPose, t: number): FrontPose {
  return {
    hipX: lerp(a.hipX, b.hipX, t),
    hipY: lerp(a.hipY, b.hipY, t),
    handX: lerp(a.handX, b.handX, t),
    handY: lerp(a.handY, b.handY, t),
    kneeOut: lerp(a.kneeOut ?? 0, b.kneeOut ?? 0, t),
    head: lerp(a.head ?? 0, b.head ?? 0, t),
  };
}

/** Точка на отрезке ab со смещением по нормали. */
export function alongNormal(a: Pt, b: Pt, t: number, normalOffset: number): { pt: Pt; angleDeg: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return {
    pt: { x: a.x + dx * t + nx * normalOffset, y: a.y + dy * t + ny * normalOffset },
    angleDeg: (Math.atan2(dy, dx) * 180) / Math.PI,
  };
}
