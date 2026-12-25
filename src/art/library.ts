// The symbol library: faction badges, 4,000+ icons from game-icons.net (CC BY 3.0),
// both loaded on first use, and simple field markings.
import type { Art } from '../design'
import { gearInfo } from './gear'
import { MARKS } from './marks'

let icons: Record<string, { body: string }> | null = null
let loading: Promise<Record<string, { body: string }>> | null = null
export const loadIcons = () =>
  (loading ??= import('@iconify-json/game-icons/icons.json').then((m) => (icons = m.default.icons as Record<string, { body: string }>)))
export const iconBody = (name: string) => icons?.[name]?.body
export const iconNames = () => (icons ? Object.keys(icons) : [])

/** Faction and chapter badges, redrawn so every line and gap is wide enough to print. */
let badges: Map<string, string> | null = null
let badgeGroups: [string, string[]][] = []
let loadingBadges: Promise<void> | null = null
export const loadBadges = () =>
  (loadingBadges ??= Promise.all([import('./factions.json'), import('./chapters.json')]).then((files) => {
    const all = files.flatMap((m) => Object.entries(m.default as unknown as Record<string, [string, string][]>))
    badgeGroups = all.map(([g, l]) => [g, l.map(([n]) => n)])
    badges = new Map(all.flatMap(([, l]) => l))
  }))
export const badgeList = () => badgeGroups
export const badgePath = (name: string) => badges?.get(name)
/** Below this size (mm) the finest lines in a badge get too thin to print. */
export const BADGE_MIN = 3

/** How the badges are laid out on shelves. */
export const BADGE_SHELVES: [string, string[]][] = [
  ['Space Marines', ['First Founding', 'Chapters', 'Roles', 'Space Wolves great companies', 'Blood Angels companies', 'Imperial Fists companies', 'Iron Hands clans', 'Dark Angels wings', 'Before the Heresy', 'More chapters, redrawn from written descriptions']],
  ['Imperium', ['Imperium', 'Adepta Sororitas', 'Adeptus Custodes', 'Adeptus Mechanicus', 'Astra Militarum', 'Knights and Titans', 'Agents of the Imperium', 'Solar Auxilia']],
  ['Chaos', ['Chaos', 'Traitors and renegades']],
  ['Xenos', ['Aeldari', 'Harlequins', 'Drukhari', 'Necrons', 'Necron glyphs', 'Orks', "T'au Empire", 'Tyranids and Genestealer Cults', 'Votann and other xenos']],
  ['Roles', ['Arms and battlefield roles']],
  ['Star Wars', ['Star Wars']],
]

export const label = (name: string) => { const s = name.replace(/-/g, ' '); return s[0].toUpperCase() + s.slice(1) }

/** Hand-picked shelves so the good nameplate symbols are one click away. */
export const SHELVES: { name: string; icons: string[] }[] = [
  { name: 'Fantasy', icons: ['dragon-head', 'orc-head', 'goblin-head', 'elf-helmet', 'dwarf-helmet', 'dwarf-face', 'wizard-staff', 'spell-book', 'vampire-dracula', 'bat-mask', 'raise-zombie', 'skeleton', 'spectre', 'ghost', 'rat', 'lizardman', 'evil-tree', 'oak-leaf', 'oak', 'griffin-symbol', 'minotaur', 'unicorn', 'cauldron', 'crystal-ball', 'magic-swirl', 'rune-stone', 'rune-sword', 'viking-helmet', 'viking-shield', 'viking-longhouse', 'crossed-axes', 'castle', 'dungeon-gate', 'tentacle-strike', 'beard', 'mushroom-house', 'moon-claws', 'triton-head'] },
  { name: 'Sci-fi', icons: ['space-suit', 'astronaut-helmet', 'rocket', 'spaceship', 'starfighter', 'space-shuttle', 'ringed-planet', 'planet-core', 'orbital', 'orbital-rays', 'ray-gun', 'laser-blast', 'laser-turret', 'mecha-head', 'mecha-mask', 'robot-golem', 'robot-helmet', 'cyborg-face', 'android-mask', 'battle-mech', 'sentry-gun', 'atom', 'atomic-slashes', 'radar-sweep', 'targeting', 'crosshair', 'circuitry', 'processor', 'microchip', 'power-generator', 'light-sabers', 'jetpack', 'alien-skull', 'alien-bug', 'biohazard', 'radioactive', 'nuclear', 'defense-satellite', 'interceptor-ship', 'energy-shield'] },
  { name: 'Skulls', icons: ['death-skull', 'skull-crossed-bones', 'crowned-skull', 'horned-skull', 'daemon-skull', 'pirate-skull', 'burning-skull', 'broken-skull', 'fanged-skull', 'desert-skull', 'animal-skull', 'dread-skull', 'diablo-skull', 'skull-bolt', 'cracked-alien-skull', 'chopped-skull'] },
  { name: 'Beasts', icons: ['wolf-head', 'wolf-howl', 'raven', 'eagle-emblem', 'eagle-head', 'lion', 'dragon-head', 'spiked-dragon-head', 'double-dragon', 'sea-dragon', 'bear-head', 'boar-tusks', 'bull', 'bull-horns', 'minotaur', 'shark-jaws', 'horse-head', 'snake', 'snake-totem', 'scorpion', 'spider-alt', 'hydra', 'griffin-symbol', 'gorilla', 'tiger-head', 'stag-head', 'falcon-moon', 'octopus', 'cobra', 'bat-mask'] },
  { name: 'Wings', icons: ['feathered-wing', 'angel-wings', 'winged-sword', 'winged-emblem', 'winged-shield', 'spiky-wing', 'bat-wing', 'evil-wings', 'heart-wings', 'winged-arrow', 'winged-scepter', 'liberty-wing', 'batwing-emblem', 'curly-wing'] },
  { name: 'Weapons', icons: ['crossed-swords', 'pointy-sword', 'broadsword', 'two-handed-sword', 'dripping-sword', 'bloody-sword', 'sword-brandish', 'crossed-axes', 'battle-axe', 'war-axe', 'thor-hammer', 'flat-hammer', 'gear-hammer', 'scythe', 'reaper-scythe', 'spears', 'trident', 'mailed-fist', 'fist', 'thor-fist', 'crossed-pistols', 'mace-head', 'flanged-mace', 'plain-dagger', 'crossed-claws'] },
  { name: 'Heraldry', icons: ['crown', 'imperial-crown', 'laurels', 'laurel-crown', 'fleur-de-lys', 'heraldic-sun', 'jerusalem-cross', 'gothic-cross', 'iron-cross', 'jeweled-chalice', 'holy-grail', 'castle', 'stone-tower', 'griffin-shield', 'cross-shield', 'dragon-shield', 'lightning-shield', 'eye-shield', 'rose', 'heart-shield', 'anvil', 'anvil-impact', 'cog', 'big-gear', 'tribal-gear', 'omega'] },
  { name: 'Elements', icons: ['drop', 'fire', 'flame', 'fire-silhouette', 'small-fire', 'fireball', 'burning-eye', 'lightning-storm', 'heavy-lightning', 'lightning-trio', 'moon', 'sun', 'sun-radiations', 'polar-star', 'barbed-star', 'mountains', 'big-wave', 'frozen-orb', 'snowflake-2', 'crystal-cluster', 'hourglass', 'all-seeing-eye', 'evil-eyes', 'pentacle', 'biohazard'] },
]

export function artLabel(a: Art): string {
  switch (a.kind) {
    case 'icon': return label(a.name)
    case 'chapter': return a.name
    case 'mark': return MARKS[a.name]?.label ?? a.name
    case 'text': return `“${a.text}”`
    case 'gear': return gearInfo(a.name)?.label ?? a.name
    case 'image': case 'model': return a.name
  }
}

/** Artwork as SVG markup for buttons and lists; null for uploads and text. */
export function artSvg(a: Art): string | null {
  if (a.kind === 'chapter') {
    const d = badgePath(a.name)
    return d ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" color="#000"><path fill="currentColor" fill-rule="evenodd" d="${d}"/></svg>` : null
  }
  const body = a.kind === 'mark' ? `<path fill="currentColor" d="${MARKS[a.name]?.path ?? ''}"/>` : a.kind === 'icon' ? iconBody(a.name) : null
  return body ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" color="#000">${body}</svg>` : null
}
