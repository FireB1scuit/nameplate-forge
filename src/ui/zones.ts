import { gearInfo } from '../art/gear';
import { MATERIALS, type Design, type Material, type Zone } from '../design';

export const ZONE_NAMES: Record<Zone, string> = {
  plate: 'Plate', pattern: 'Texture', top: 'Top rim', bottom: 'Bottom rim', ends: 'Ends', detail: 'Rivets and pieces',
  field: 'Name panel', name: 'Name', sub: 'Smaller lines', symbol: 'Symbols', back: 'Symbol backing', rim: 'Edge of the base', ground: 'Top of the base',
  bone: 'Bone', steel: 'Steel', brass: 'Brass', leather: 'Leather', paper: 'Parchment', wax: 'Wax and cloth', fur: 'Fur',
  leaf: 'Leaves and scales', gem: 'Gems and glass', dark: 'Dark iron', fire: 'Fire', stone: 'Stone',
};

/** What a sculpt can be painted as, in a word. */
export const MADE_OF = MATERIALS.map((m): [Material, string] => [m, m === 'wax' ? 'Cloth' : m === 'leaf' ? 'Leaves' : m === 'gem' ? 'Glass' : ZONE_NAMES[m]]);

/** Only the parts this plate has. */
export function zonesOf(d: Design): Zone[] {
  const on = d.symbols.filter((s) => !s.hidden);
  const made = new Set(on.flatMap((s) => (s.art.kind === 'model' ? [MATERIALS.indexOf(s.art.mat ?? 'steel') + 1] : s.art.kind === 'gear' ? (gearInfo(s.art.name)?.mats ?? []) : [])));
  const trims = [d.top, d.bottom, d.left, d.right];
  const has: Partial<Record<Zone, boolean>> = {
    plate: true, name: true, rim: d.base.shape !== 'flat', ground: d.base.shape !== 'flat',
    pattern: d.surface.pattern !== 'smooth',
    top: d.top.profile !== 'none' || d.top.block, bottom: d.bottom.profile !== 'none' || d.bottom.block,
    ends: d.left.profile !== 'none' || d.right.profile !== 'none',
    detail: trims.some((t) => t.profile !== 'none' && t.detail !== 'none') || d.left.stud !== 'none' || d.right.stud !== 'none',
    field: d.field.shape !== 'none', sub: d.lines.slice(1).some((l) => l.text.trim()),
    symbol: on.some((s) => s.art.kind !== 'gear' && s.art.kind !== 'model'), back: on.some((s) => s.back !== 'none') || (d.field.shape !== 'none' && d.field.edge > 0),
  };
  MATERIALS.forEach((m: Material, i) => (has[m] = made.has(i + 1)));
  return (Object.keys(ZONE_NAMES) as Zone[]).filter((z) => has[z]);
}
