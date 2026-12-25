// The accessories: small sculpts stored as height maps, made by tools/gear.
import list from './gear.json'

export interface GearInfo {
  name: string; label: string; group: string
  size: number // mm across its longest side (or, for a run, its width) as sculpted
  tall: number
  mats: number[]
  rigid?: boolean
  w?: number; h?: number // proportions
  // pieces with a period repeat along a line
  period?: number; bolted?: boolean; cord?: number; px?: number
}
const all = new Map((list as GearInfo[]).map((g) => [g.name, g]))
/** In the order of the picture sheet. */
export const SHEET = [...all.values()].filter((g) => g.label)
/** Chains that run right across a shoulder pad have no place on a nameplate. */
export const GEAR = SHEET.filter((g) => !g.period)
export const gearInfo = (name: string) => { const g = all.get(name); return g?.period ? undefined : g }
export const gearGroups = () => [...new Set(GEAR.map((g) => g.group))].map((g): [string, GearInfo[]] => [g, GEAR.filter((x) => x.group === g)])
