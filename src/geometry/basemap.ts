/** Picks the map that wraps a plate onto each kind of base, and builds the base itself. */
import type { Manifold, ManifoldToplevel } from 'manifold-3d';
import type { Base } from '../data/bases';
import type { Design } from '../design';
import { createRimMap, type RimMap, type Vec2, type Vec3 } from './conemap';
import { createFaceMap, createOvalMap, createPlaneMap } from './surfacemaps';

const sizes = (b: Base) => {
  const bottom: Vec2 = b.shape === 'oval' || b.shape === 'rect' ? [b.size[0], b.size[1]] : [b.size[0], b.size[0]];
  const inset = Math.max(0, Math.min(b.inset, Math.min(...bottom) - 1));
  return { bottom, top: [bottom[0] - inset, bottom[1] - inset] as Vec2, H: b.height };
};

export function createBaseMap(b: Base, angleDeg: number, plateHeight = 10): RimMap {
  const { bottom, top, H } = sizes(b);
  switch (b.shape) {
    case 'flat':
      return createFaceMap({ halfWb: 260, halfWt: 260, depthB: 0.001, depthT: 0.001, H: plateHeight }, 0);
    case 'round':
      return createRimMap({ Rb: bottom[0] / 2, Rt: top[0] / 2, H }, angleDeg);
    case 'oval':
      return Math.abs(bottom[0] - bottom[1]) < 1e-6
        ? createRimMap({ Rb: bottom[0] / 2, Rt: top[0] / 2, H }, angleDeg)
        : createOvalMap({ bottom, top, H }, angleDeg);
    case 'polygon': {
      const step = 360 / b.sides;
      const k = Math.tan(Math.PI / b.sides);
      return createFaceMap(
        { halfWb: (bottom[0] / 2) * k, halfWt: (top[0] / 2) * k, depthB: bottom[0] / 2, depthT: top[0] / 2, H },
        (Math.round(angleDeg / step) * step * Math.PI) / 180,
      );
    }
    default:
      return createPlaneMap({ bottom, top, H }, angleDeg);
  }
}

/** Outline of the base at height fraction f (0 = table, 1 = top), anticlockwise from above. */
export function baseRing(b: Base, f: number, segments = 160): Vec2[] {
  const { bottom, top } = sizes(b);
  const sx = (bottom[0] + (top[0] - bottom[0]) * f) / 2;
  const sy = (bottom[1] + (top[1] - bottom[1]) * f) / 2;
  if (b.shape === 'flat') return [];
  if (b.shape === 'square' || b.shape === 'rect') return [[-sx, -sy], [sx, -sy], [sx, sy], [-sx, sy]];
  if (b.shape === 'polygon') {
    const R = sx / Math.cos(Math.PI / b.sides);
    // one face looks to the front (-y)
    return Array.from({ length: b.sides }, (_, i) => {
      const a = -Math.PI / 2 + ((i - 0.5) * 2 * Math.PI) / b.sides;
      return [R * Math.cos(a), R * Math.sin(a)];
    });
  }
  return Array.from({ length: segments }, (_, i) => {
    const a = (2 * Math.PI * i) / segments;
    return [sx * Math.cos(a), sy * Math.sin(a)];
  });
}

/** The base as a solid, for downloads that include it. */
export function baseSolid(M: ManifoldToplevel, b: Base): Manifold {
  return M.Manifold.hull([
    ...baseRing(b, 0).map(([x, y]): Vec3 => [x, y, 0]),
    ...baseRing(b, 1).map(([x, y]): Vec3 => [x, y, b.height]),
  ]);
}

export interface PlateFrame {
  p: Vec3;
  /** along the plate, up it, and straight out of it */
  t: Vec3;
  s: Vec3;
  n: Vec3;
}

/** Where every point of a flat plate ends up on the base. */
export class PlateSurface {
  readonly map: RimMap;
  /** The height at which distances along the plate are true: its middle. */
  readonly mid: number;
  /** How far the plate is slid along the edge. */
  shift: number;
  constructor(
    readonly design: Pick<Design, 'base' | 'plate'>,
    readonly y0: number,
    readonly y1: number,
  ) {
    const { base, plate } = design;
    this.map = createBaseMap(base, plate.angle, plate.height);
    this.mid = (y0 + y1) / 2;
    this.shift = plate.shift;
  }
  /** World position of plate point (x, y), w above the base's surface. */
  at(x: number, y: number, w: number): Vec3 {
    const { map, mid } = this;
    const [X, Y] = map.bend(x + this.shift, y, mid);
    return map.toWorld(X, Y, w);
  }
  frame(x: number, y: number): PlateFrame {
    const h = 0.01;
    const p = this.at(x, y, 0);
    const a = this.at(x + h, y, 0);
    const b = this.at(x, y + h, 0);
    const o = this.at(x, y, 1);
    const unit = (q: Vec3): Vec3 => {
      const v: Vec3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
      const l = Math.hypot(...v) || 1;
      return [v[0] / l, v[1] / l, v[2] / l];
    };
    return { p, t: unit(a), s: unit(b), n: unit(o) };
  }
  /** Plate coordinates (x, y) and height above the surface of a world point. */
  locate(P: Vec3): Vec3 {
    const { map, mid } = this;
    const [X, Y, w] = map.toFlat(P);
    const [u, v] = map.unbend(X, Y, mid);
    return [u - this.shift, v, w];
  }
}
