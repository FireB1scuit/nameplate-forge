// The sculpts: small carvings stored as height maps, made by tools/gear.
import list from './gear.json'

export interface GearInfo {
  name: string; label: string; group: string
  size: number // mm across its longest side as sculpted
  tall: number
  mats: number[] // what it is made of: places in MATERIALS, from 1
  w: number; h: number // proportions
}
/** Every sculpt, in the order of the picture sheet. */
export const GEAR = list as GearInfo[]
const all = new Map(GEAR.map((g) => [g.name, g]))
export const gearInfo = (name: string) => all.get(name)
export const gearGroups = () => [...new Set(GEAR.map((g) => g.group))].map((g): [string, GearInfo[]] => [g, GEAR.filter((x) => x.group === g)])

/** Words people may search for that are not in a sculpt's own name. */
export const THEMES: [string, string][] = [
  ['star wars jedi sith rebel empire lightsaber lightsabre laser saber blaster droid galaxy', 'energy-sword energy-swords energy-staff trooper-helmet dark-helmet visor-helmet dome-droid space-fighter orb-fighter star-cruiser ray-gun robot'],
  ['viking norse nordic thor mjolnir', 'horned-helm mjolnir runestone longship round-shield battle-axe axe axes-crossed raven world-tree wolf ship-prow celtic-knot'],
  ['samurai ninja japan japanese asia oriental', 'kabuto katana katanas torii oni-mask shuriken folding-fan lotus yin-yang dragon'],
  ['egypt egyptian necron tomb desert', 'ankh eye-of-horus pharaoh anubis pyramid sphinx scarab'],
  ['roman rome legion legionary empire', 'galea scutum gladius laurel-crown laurels laurel-frame eagle-standard column temple amphora'],
  ['greek greece sparta spartan hoplite troy', 'corinthian spartan-shield column temple amphora lyre laurel-crown minotaur cyclops trident'],
  ['celtic celt irish druid scottish', 'celtic-cross celtic-knot endless-knot triskele druid-stones clover thistle'],
  ['pirate treasure sailor navy captain', 'anchor ships-wheel galleon barrel cannon cannonballs pirate-hat jolly-roger jolly-roger-flag cutlass cutlasses hook spyglass treasure-map treasure-chest coins compass compass-rose'],
  ['dungeons dragons dnd d&d rpg roleplay adventurer', 'd20 dice dragon dragon-front dragon-claw eye-beast goblin orc wizard-hat wizard-staff spellbook potion treasure-chest torch ale-tankard longbow great-helm'],
  ['knight medieval bretonnia crusade crusader heraldry', 'great-helm knight-helm heater-shield kite-shield shield-blank fleur-de-lis fleur-shield castle tower crown sword mace flail maltese-cross lion horse'],
  ['witch halloween spooky horror undead', 'pumpkin ghost bat cat cauldron zombie-hand skull spider wizard-hat owl candles'],
  ['christmas xmas winter holiday festive', 'santa-hat snowman gift holly pine snowflake bell candles star-five'],
  ['cowboy western wild west', 'cowboy-hat sheriff-star horseshoe revolver bull skull campfire'],
  ['army military world war soldier ww1 ww2 historical', 'steel-helmet tank first-tank field-gun jet biplane bomb rifle rifles assault-rifle revolver ammo-box machine-gun parachute gas-mask dog-tags medal binoculars grenade'],
  ['elf elves aeldari forest wood nature', 'oak-leaf oak-spray fern ivy tree world-tree stag antlers longbow quiver gem-tear vine branch butterfly unicorn'],
  ['dwarf dwarves forge smith', 'anvil hammer battle-axe axe ale-tankard beer-mug runestone mjolnir barrel mountain gem-diamond'],
  ['ork orc goblin greenskin', 'orc goblin skull-ork teeth axe round-bomb dynamite boar'],
  ['chaos daemon demon hell devil', 'demon skull-devil skull-horned flame gargoyle eye-beast dragon-wings'],
  ['mechanicus steampunk machine engineer', 'cog-skull cog-wrench cyber-eye robot-skull piston circuit steam-engine spark-plug'],
  ['wolves fenris', 'wolf wolf-howling wolf-pelt wolf-tail skull-wolf'],
  ['blood angels vampire', 'blood-drop bat goblet winged-star heart-winged'],
  ['shield frame plaque empty number blank', 'shield-blank shield-round-blank shield-swiss plaque-oval cartouche hexagon scroll-frame ribbon laurel-frame star-badge'],
  ['love valentine wedding', 'heart heart-winged heart-flaming rose ring'],
  ['birthday party food drink', 'cupcake gift beer-mug wine-glass pizza burger coffee-cup'],
  ['games gaming board tabletop', 'dice d20 meeple playing-cards chess-knight chess-queen chess-rook game-pad pixel-invader'],
  ['painting painter hobby modelling miniatures', 'paint-palette paint-brush paint-pots hobby-knife'],
  ['music band rock', 'guitar music-note headphones lyre war-drum'],
  ['garage car racing biker', 'car motorbike piston spark-plug wings-star spanner-hammer cog-wrench'],
  ['space astronaut science sci-fi scifi alien', 'astronaut rocket planet flying-saucer alien satellite atom radiation biohazard moon stars'],
  ['bird eagle hawk', 'eagle-head eagle-soaring aquila eagle-standard'],
]
const words = new Map<string, string>()
for (const [theme, names] of THEMES) for (const n of names.split(' ')) words.set(n, `${words.get(n) ?? ''} ${theme}`)
/** Sculpts that match every word typed. */
export function findGear(q: string): GearInfo[] {
  const w = q.toLowerCase().split(/\s+/).filter(Boolean)
  return GEAR.filter((g) => { const t = `${g.label} ${g.name} ${g.group}${words.get(g.name) ?? ''}`.toLowerCase(); return w.every((x) => t.includes(x)) })
}
