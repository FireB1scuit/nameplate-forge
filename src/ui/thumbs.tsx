import { useEffect, useRef } from 'react';
import { PLAIN_END, PLAIN_RIM, PLAIN_SURFACE, type Detail, type EdgeCut, type EndShape, type Field, type Line, type Pattern, type Profile, type Skyline, type Stud } from '../design';
import { fieldDist } from '../geometry/heights';
import { loopOf, outlineOf } from '../geometry/outline';
import { BANDS, PIECES, bandHeight, detailDefaults, fitBand, ledge, pieceHeight, pieceSize, spotAt } from '../geometry/ornaments';
import { STAMPED, chainAt, chainPeriod, cov, edgeAt, lattice, patternAt, profileAt, ropeAt, ropePeriod, stamp } from '../geometry/patterns';
import { reliefAt } from '../geometry/relief';

/** Lights a small height map so a button shows the real shape it makes, in white styrene. */
function Relief({ w, h, mm, f, k }: { w: number; h: number; mm: number; f: (x: number, y: number) => number; k: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const W = w * 2;
    const H = h * 2;
    const g = c.getContext('2d')!;
    const px = mm / W;
    c.width = W;
    c.height = H;
    const hs = new Float32Array((W + 2) * (H + 2));
    for (let y = 0; y < H + 2; y++) for (let x = 0; x < W + 2; x++) hs[y * (W + 2) + x] = f((x - W / 2) * px, (H / 2 - y) * px);
    const im = g.createImageData(W, H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const o = (y + 1) * (W + 2) + x + 1;
        const dx = (hs[o + 1] - hs[o - 1]) / (2 * px);
        const dy = (hs[o - (W + 2)] - hs[o + W + 2]) / (2 * px);
        const d = Math.max(0, (dx * 0.62 + dy * -0.72 + 0.62) / Math.hypot(dx, dy, 1));
        // raised parts catch a little more light, so a flat step still reads
        const v = (66 + 178 * Math.min(1.06, d * 1.28) ** 1.15) * (0.93 + 0.28 * Math.max(-0.35, Math.min(0.4, hs[o])));
        const i = (y * W + x) * 4;
        const off = hs[o] <= -0.4; // past the plate's edge
        im.data[i] = v * 0.965;
        im.data[i + 1] = v * 0.995;
        im.data[i + 2] = v * 0.98;
        im.data[i + 3] = off ? 0 : 255;
      }
    g.putImageData(im, 0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);
  return <canvas ref={ref} style={{ width: '100%', aspectRatio: `${w} / ${h}` }} aria-hidden />;
}

const star = (x: number, y: number, r: number) => {
  const a = Math.abs((((Math.atan2(x, y) / (Math.PI * 2)) * 5 + 10.5) % 1) - 0.5) * 2;
  return cov(r * (1 - 0.56 * a) - Math.hypot(x, y), 0.1);
};
const LAYOUT = ['halved', 'quartered', 'pale', 'bend', 'saltire', 'chevron'];

export function PatternThumb({ kind }: { kind: Pattern }) {
  const pts = STAMPED.has(kind) ? lattice(1.5, 6, 5).map(([a, b]) => [a, b - 3.03]) : [];
  return (
    <Relief w={72} h={44} mm={5.6} k={kind} f={(x, y) => {
      if (kind === 'smooth') return 0;
      if (STAMPED.has(kind)) {
        let m = 0;
        const r = kind === 'rivets' ? 0.3 : 0.46;
        for (const [a, b] of pts) m = Math.max(m, kind === 'icon' ? star(x - a, y - b, 0.62) : stamp(kind, x - a, y - b, r));
        return m * 0.42;
      }
      return patternAt(kind, x + (LAYOUT.includes(kind) ? 0 : 3.1), LAYOUT.includes(kind) ? y : y + 6.1, kind === 'pale' ? 2 : 1.4, 0.09, 3) * 0.24;
    }} />
  );
}

export function TrimThumb({ profile = 'flat', edge = 'straight' }: { profile?: Profile; edge?: EdgeCut }) {
  const w = 1.5;
  return (
    <Relief w={72} h={40} mm={5.4} k={`${profile}${edge}`} f={(x, y) => {
      const t = 1.15 - y; // distance in from the plate's top edge
      if (t < 0) return -0.5;
      const lim = w + (edge === 'straight' ? 0 : 0.55 * edgeAt(edge, x, 1.1));
      if (profile === 'chain') return 0.5 * chainAt(x, t - w / 2, w, chainPeriod(w));
      if (profile === 'rope') return 0.5 * ropeAt(x, t - w / 2, w, ropePeriod(w));
      return profile === 'none' ? 0 : 0.32 * profileAt(profile, t / lim, w, 0.09) * cov(lim - t, 0.09);
    }} />
  );
}

/** A decoration as it lies on a trim: along the top edge, or down the left end between two rims. */
export function DetailThumb({ detail, at }: { detail: Detail; at: 'rim' | 'end' }) {
  const [w, h, mm] = at === 'rim' ? [72, 38, 3.5] : [60, 68, 3.7];
  const q = detailDefaults(detail, at === 'rim' ? 0.7 : 1);
  const t = { ...PLAIN_RIM, ...q, profile: 'flat' as const, height: 0.2, detail, detailHeight: q.detailHeight * 1.25 };
  const total = at === 'rim' ? 12 : 4.2;
  const rim = at === 'rim' ? 0 : 0.45;
  const run: [number, number][] = [[rim ? rim + 0.12 : 0, total - (rim ? rim + 0.12 : 0)]];
  const e = 0.07;
  const fits = BANDS.has(detail) ? fitBand(detail, run, t.width, t.detailSize, total) : [];
  const { r, at: inset } = pieceSize(t);
  const every = Math.min(t.detailGap, 1.6);
  const spots = PIECES.has(detail) ? (rim ? [run[0][0] + r + 0.1, run[0][1] - r - 0.1] : [-1, 0, 1].map((k) => 6 + k * every)) : [];
  return (
    <Relief w={w} h={h} mm={mm} k={`${detail}${at}`} f={(x, y) => {
      const s = rim ? total / 2 - y : 6 + x; // along the edge
      const d = rim ? x + mm / 2 - 0.35 : 0.6 - y; // in from it
      if (d < 0 || (rim && (s < 0 || s > total))) return -0.5;
      const edge = rim ? Math.min(s, total - s) : 9;
      let v = t.height * Math.max(cov(t.width - d, e), cov(rim - edge, e));
      if (fits.length && d < t.width + e) {
        const spot = spotAt(detail, fits, s, d - t.width / 2, t.width, total);
        const b = spot ? bandHeight(detail, spot, d - t.width / 2, t.width, e, rim ? 'left' : 'top') * cov(t.width - d, e) : 0;
        if (edge > rim) v = v * ledge(t) + (t.detailHeight + t.height * (1 - ledge(t))) * b;
      }
      for (const p of spots) {
        const [a, b] = rim ? [d - inset, p - s] : [s - p, inset - d];
        if (Math.hypot(a, b) > r * 1.6) continue;
        const [along, over] = rim ? [b, a] : [a, b];
        const turned = ['diamonds', 'straps', 'squares', 'spikes'].includes(detail);
        const up = detail === 'icon' ? star(a, b, r) : pieceHeight(detail, turned ? along : a, turned ? over : b, r, e, t.width);
        if (up > 0) v = Math.max(v, t.height + t.detailHeight * up);
      }
      return v;
    }} />
  );
}

export function StudThumb({ kind }: { kind: Stud }) {
  return <Relief w={56} h={36} mm={4} k={kind} f={(x, y) => (y > 1 || x < -1.6 ? -0.5 : kind === 'none' ? 0 : 0.5 * (kind === 'icon' ? star(x + 0.6, y, 0.8) : pieceHeight(kind, x + 0.6, y, 0.72, 0.08)))} />;
}

/** One stroke of a letter with each finish. */
export function ReliefThumb({ kind, sunk }: { kind: Line['relief']; sunk: boolean }) {
  return (
    <Relief w={56} h={40} mm={5} k={`${kind}${sunk}`} f={(x, y) => {
      const stroke = (a: number, b: number, hw: number, hh: number) => Math.min(hw - Math.abs(x - a), hh - Math.abs(y - b));
      const d = Math.max(stroke(0, 0, 0.42, 1.3), stroke(0, 1, 1.4, 0.36));
      return (sunk ? -0.45 : 0.55) * reliefAt(kind, d, 0.6, 0.42, 0.1);
    }} />
  );
}

export function FieldThumb({ shape, sunk }: { shape: Field['shape']; sunk: boolean }) {
  return <Relief w={72} h={32} mm={6} k={`${shape}${sunk}`} f={(x, y) => (shape === 'none' ? 0 : (sunk ? -0.3 : 0.3) * cov(fieldDist(shape, x, y, 2.4, 0.85, 3), 0.1))} />;
}

const path = (p: [number, number][], y: number) => p.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(2)} ${(y - b).toFixed(2)}`).join('') + 'Z';
const shape = { top: PLAIN_RIM, bottom: PLAIN_RIM, left: PLAIN_END, right: PLAIN_END, surface: PLAIN_SURFACE };

/** The real outline an end shape makes. */
export function EndThumb({ kind }: { kind: EndShape }) {
  const e = { ...PLAIN_END, shape: kind, cut: kind === 'point' ? 2.2 : kind === 'wave' || kind === 'torn' ? 0.7 : kind === 'round' ? 1.5 : 1.25 };
  const d = loopOf(outlineOf({ ...shape, left: e, right: e }, 10, 0, 4.4)) as [number, number][];
  return <svg className="outline" viewBox="-5.300 -0.300 10.600 5" aria-hidden><path d={path(d, 4.4)} /></svg>;
}
export function SkyThumb({ kind, low }: { kind: Skyline; low?: boolean }) {
  const r = { ...PLAIN_RIM, skyline: kind, rise: 1, span: 0.55, pitch: 1.5 };
  const d = loopOf(outlineOf({ ...shape, [low ? 'bottom' : 'top']: r }, 10, 0, 3)) as [number, number][];
  return <svg className="outline" viewBox={low ? '-5.300 -1.100 10.600 4.600' : '-5.300 -1.300 10.600 4.600'} aria-hidden><path d={path(d, 3)} /></svg>;
}
