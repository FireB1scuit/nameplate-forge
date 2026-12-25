// Rolls a new plate by mixing whole parts of the presets, so the result always hangs together.
import type { Design } from './design';
import { PRESETS } from './presets';

export type Rng = () => number;
const pick = <T,>(r: Rng, list: T[]): T => list[Math.floor(r() * list.length) % list.length];

export function rollPlate(d: Design, r: Rng, keep: { symbols: boolean; fonts: boolean }): Design {
  const near = pick(r, PRESETS);
  const kin = PRESETS.filter((p) => p.group === near.group);
  // parts mostly come from the same family of presets, now and then from anywhere
  const from = () => (r() < 0.65 ? pick(r, kin) : pick(r, PRESETS)).apply(d);
  const [edges, face, words, art] = [from(), from(), from(), pick(r, kin).apply(d)];
  const out: Design = {
    ...edges,
    preset: 'Random',
    surface: r() < 0.35 ? edges.surface : { ...face.surface, seed: 1 + Math.floor(r() * 99) },
    field: r() < 0.2 ? { ...edges.field, shape: pick(r, ['bar', 'round', 'chamfer', 'ribbon', 'notch'] as const), height: r() < 0.5 ? -0.2 : 0.22, edge: r() < 0.5 ? 0.14 : 0 } : face.field,
    lines: keep.fonts ? d.lines : words.lines,
    symbols: keep.symbols ? d.symbols : art.symbols,
    paint: near.paint,
    rule: d.lines.filter((l) => l.text.trim()).length > 1 && r() < 0.4 ? pick(r, ['beside', 'between', 'diamond'] as const) : 'none',
  };
  if (r() < 0.35) out.top = { ...out.top, skyline: pick(r, ['arch', 'gable', 'dome', 'step', 'steps'] as const), rise: 0.4 + r() * 0.4, span: 0.25 + r() * 0.35 };
  return out;
}
