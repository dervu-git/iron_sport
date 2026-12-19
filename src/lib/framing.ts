/**
 * Автокадрирование анимаций: считает габариты содержимого (фигура, один блин/голова
 * гантели в проекции, инвентарь, направляющие с подписями) и подбирает viewBox так,
 * чтобы фигура занимала максимум кадра и ничего не обрезалось.
 */
import { STAGE, blendFront, blendSide, interpolateSide, solveFront, solveSide } from './animation';
import type { AnimationConfig, FrontConfig, Guide, SideConfig, SideEquipment, SideProp } from '../data/animations';

export interface Box {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Радиус одного блина (торец ближнего блина) на виде сбоку. */
export const PLATE_RADIUS = 23;
/** Полуразмер одной видимой головы гантели (гранёный торец). */
export const HEX_RADIUS = 18;
/** Радиус торца перекладины / рукояти блока. */
export const GRIP_RADIUS = 11;

export const LABEL_CHAR_W = 5.1;

function makeBox(): Box {
  return { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
}

function add(b: Box, x: number, y: number, r = 0): void {
  b.minX = Math.min(b.minX, x - r);
  b.maxX = Math.max(b.maxX, x + r);
  b.minY = Math.min(b.minY, y - r);
  b.maxY = Math.max(b.maxY, y + r);
}

function merge(target: Box, other: Box): void {
  target.minX = Math.min(target.minX, other.minX);
  target.maxX = Math.max(target.maxX, other.maxX);
  target.minY = Math.min(target.minY, other.minY);
  target.maxY = Math.max(target.maxY, other.maxY);
}

export function guideLabelRect(guide: Guide, index: number): { x: number; y: number; w: number; h: number; tx: number; ty: number } | null {
  const label = guide.label;
  if (!label) return null;
  const w = label.length * LABEL_CHAR_W + 10;
  if (guide.type === 'v') {
    if (guide.labelAt === 'bottom') {
      const baseline = Math.min(STAGE.floorY, guide.to) - 12;
      const x = guide.at + 24;
      return { x: x - 4, y: baseline - 9.5, w, h: 12.5, tx: x, ty: baseline };
    }
    const baseline = guide.from - 2;
    const x = guide.at + 8;
    return { x: x - 4, y: baseline - 9.5, w, h: 12.5, tx: x, ty: baseline };
  }
  // горизонтальная направляющая
  void index;
  return { x: guide.to + 6, y: guide.at - 6, w, h: 14, tx: guide.to + 6, ty: guide.at + 3 };
}

function addGuide(b: Box, guide: Guide): void {
  if (guide.type === 'v') {
    add(b, guide.at - 4, guide.from, 0);
    add(b, guide.at + 4, guide.from, 0);
    add(b, guide.at - 4, guide.to, 0);
    add(b, guide.at + 4, guide.to, 0);
  } else {
    add(b, guide.from, guide.at - 4, 0);
    add(b, guide.to, guide.at + 4, 0);
  }
  const rect = guideLabelRect(guide, 0);
  if (rect) {
    add(b, rect.x, rect.y, 0);
    add(b, rect.x + rect.w, rect.y + rect.h, 0);
  }
}

function addProp(b: Box, prop: SideProp): void {
  switch (prop.type) {
    case 'bench':
      add(b, prop.x - prop.width / 2 - 10, prop.y - 6, 0);
      add(b, prop.x + prop.width / 2 + 10, STAGE.floorY + 14, 0);
      add(b, prop.x - prop.width / 2, STAGE.floorY + 14, 0);
      add(b, prop.x + prop.width / 2, prop.y - 2, 0);
      break;
    case 'pullupBar':
      add(b, prop.x1 - 14, 0, 0);
      add(b, prop.x2 + 14, prop.y + 12, 0);
      break;
    case 'cableTower': {
      const px = prop.pulleyX ?? prop.x;
      add(b, Math.min(prop.x, px - 16) - 4, prop.top - 8, 0);
      add(b, prop.x + 40, STAGE.floorY + 14, 0);
      break;
    }
    case 'latSide':
      add(b, prop.pulleyX - 36, prop.top - 8, 0);
      add(b, prop.columnX + 34, STAGE.floorY + 14, 0);
      break;
    case 'latTower':
      add(b, 48, prop.top - 8, 0);
      add(b, 432, STAGE.floorY + 14, 0);
      break;
    default:
      break;
  }
}

function addSideEquipment(b: Box, equipment: SideEquipment, gesture: { hand: { x: number; y: number }; barBack: { x: number; y: number } }): void {
  switch (equipment.kind) {
    case 'barbell': {
      const p = equipment.anchor === 'back' ? gesture.barBack : gesture.hand;
      add(b, p.x, p.y, PLATE_RADIUS + 7);
      break;
    }
    case 'dumbbell':
      add(b, gesture.hand.x, gesture.hand.y, HEX_RADIUS + 6);
      break;
    case 'cableHandle':
    case 'barEnd':
      add(b, gesture.hand.x, gesture.hand.y, GRIP_RADIUS + 5);
      break;
    default:
      break;
  }
}

/** Габариты содержимого одной анимации (без подложки и пола). */
export function contentBox(config: AnimationConfig): Box {
  const b = makeBox();

  if (config.view === 'side') {
    const cfg = config as SideConfig;
    const ts = cfg.pinFeet === false ? [0, 0.5, 1] : [0, 0.5, 1];
    const poses = ts.map((t) => {
      const a = cfg.frames[0];
      const z = cfg.frames[1];
      if (t === 0) return a;
      if (t === 1) return z;
      return cfg.pinFeet === false ? blendSide(a, z, t) : interpolateSide(a, z, t);
    });
    for (const p of poses) {
      const g = solveSide(p);
      add(b, g.hip.x, g.hip.y, 32);
      add(b, g.shoulder.x, g.shoulder.y, 28);
      add(b, g.head.x, g.head.y, 28);
      add(b, g.knee.x, g.knee.y, 24);
      add(b, g.ankle.x, g.ankle.y, 22);
      for (const fp of [g.foot.heel, g.foot.ball, g.foot.toe]) add(b, fp.x, fp.y, 10);
      add(b, g.elbow.x, g.elbow.y, 22);
      add(b, g.hand.x, g.hand.y, 22);
      if (g.rear) {
        add(b, g.rear.knee.x, g.rear.knee.y, 24);
        add(b, g.rear.ankle.x, g.rear.ankle.y, 22);
        for (const fp of [g.rear.foot.heel, g.rear.foot.ball, g.rear.foot.toe]) add(b, fp.x, fp.y, 10);
      }
      // Для приседа со штангой на спине кисть лежит на грифе: якорь — точка на спине.
      addSideEquipment(b, cfg.equipment, { hand: g.hand, barBack: g.barBack });
      if (cfg.equipment.kind === 'barbell' && cfg.equipment.anchor === 'back') {
        const elbow = {
          x: g.shoulder.x + 36 * Math.sin((p.upper * Math.PI) / 180),
          y: g.shoulder.y + 36 * Math.cos((p.upper * Math.PI) / 180),
        };
        add(b, elbow.x, elbow.y, 22);
      }
    }
    for (const prop of cfg.props ?? []) addProp(b, prop);
    for (const guide of cfg.guides ?? []) addGuide(b, guide);
  } else {
    const cfg = config as FrontConfig;
    const poses = [cfg.frames[0], blendFront(cfg.frames[0], cfg.frames[1], 0.5), cfg.frames[1]];
    for (const p of poses) {
      const g = solveFront(p, cfg.stance ?? 'stand');
      add(b, g.head.x, g.head.y, 28);
      add(b, g.shoulderL.x, g.shoulderL.y, 24);
      add(b, g.shoulderR.x, g.shoulderR.y, 24);
      add(b, g.elbowL.x, g.elbowL.y, 22);
      add(b, g.elbowR.x, g.elbowR.y, 22);
      add(b, g.hipL.x, g.hipL.y, 26);
      add(b, g.hipR.x, g.hipR.y, 26);
      add(b, g.kneeL.x, g.kneeL.y, 22);
      add(b, g.kneeR.x, g.kneeR.y, 22);
      add(b, g.ankleL.x, g.ankleL.y, 18);
      add(b, g.ankleR.x, g.ankleR.y, 18);
      if (cfg.equipment.kind === 'dumbbells') {
        add(b, g.handL.x, g.handL.y, HEX_RADIUS + 6);
        add(b, g.handR.x, g.handR.y, HEX_RADIUS + 6);
      } else {
        add(b, g.handL.x, g.handL.y, 18);
        add(b, g.handR.x, g.handR.y, 18);
      }
    }
    for (const prop of cfg.props ?? []) addProp(b, prop);
    for (const guide of cfg.guides ?? []) addGuide(b, guide);
  }

  if (!Number.isFinite(b.minX)) return { minX: 0, maxX: STAGE.width, minY: 0, maxY: STAGE.height };
  return b;
}

const MIN_ASPECT = 1.22;

/**
 * Подбирает viewBox: максимально крупный кадр вокруг содержимого.
 * Если содержимое «узкое и высокое» — добирает ширину по бокам (не уже 1.22:1),
 * чтобы фигура не превращалась в вертикальную полосу.
 */
export function suggestViewBox(config: AnimationConfig): ViewBox {
  const c = contentBox(config);
  const padX = 9;
  let minX = c.minX - padX;
  let maxX = c.maxX + padX;
  let minY = c.minY - 9;
  const maxY = Math.max(c.maxY + 5, STAGE.floorY + 14);

  let w = maxX - minX;
  let h = maxY - minY;

  // Ограничиваем высоту сцены и добираем ширину по минимальному соотношению сторон.
  if (h > STAGE.height - 4) {
    const excess = h - (STAGE.height - 4);
    minY += excess;
    h = STAGE.height - 4;
  }
  if (w / h < MIN_ASPECT) {
    const nw = h * MIN_ASPECT;
    const cx = (minX + maxX) / 2;
    minX = cx - nw / 2;
    maxX = cx + nw / 2;
    w = maxX - minX;
  }
  // Ширина не должна превышать сцену.
  if (w > STAGE.width - 6) {
    const nw = STAGE.width - 6;
    const cx = (minX + maxX) / 2;
    minX = cx - nw / 2;
    maxX = cx + nw / 2;
    w = maxX - minX;
  }

  // Округляем наружу и зажимаем в пределах сцены.
  let x = Math.floor(minX);
  let y = Math.floor(minY);
  let rw = Math.ceil(maxX) - x;
  let rh = Math.ceil(maxY) - y;
  if (x < 0) x = 0;
  if (y < 0) y = 0;
  if (x + rw > STAGE.width) x = STAGE.width - rw;
  if (y + rh > STAGE.height) y = STAGE.height - rh;
  if (x < 0) { x = 0; rw = Math.min(rw, STAGE.width); }
  if (y < 0) { y = 0; rh = Math.min(rh, STAGE.height); }
  return { x, y, w: rw, h: rh };
}
