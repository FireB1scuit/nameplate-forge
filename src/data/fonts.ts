/** Lettering. Bundled fonts carry open licences, kept beside each file in public/fonts. */
export interface FontEntry {
  id: string;
  name: string;
  group: FontGroup;
  file: string;
  /** variable-font settings to use */
  variation?: Record<string, number>;
  user?: boolean;
}
export type FontGroup = 'Imperial' | 'Gothic' | 'Machine' | 'Stencil' | 'Savage' | 'Storybook' | 'Plain';

const f = (id: string, name: string, group: FontGroup, file: string, wght?: number): FontEntry => ({
  id,
  name,
  group,
  file,
  ...(wght ? { variation: { wght } } : {}),
});

export const FONTS: FontEntry[] = [
  f('cinzel', 'Cinzel', 'Imperial', 'Cinzel.ttf', 700),
  f('cinzeldeco', 'Cinzel Decorative', 'Imperial', 'CinzelDecorative.ttf'),
  f('marcellus', 'Marcellus', 'Imperial', 'MarcellusSC.ttf'),
  f('federant', 'Federant', 'Imperial', 'Federant.ttf'),
  f('imfell', 'IM Fell', 'Imperial', 'IMFellEnglishSC.ttf'),
  f('unifrakturcook', 'Fraktur Cook', 'Gothic', 'UnifrakturCook.ttf'),
  f('unifrakturmaguntia', 'Fraktur Maguntia', 'Gothic', 'UnifrakturMaguntia.ttf'),
  f('grenze', 'Grenze Gotisch', 'Gothic', 'GrenzeGotisch.ttf', 700),
  f('pirataone', 'Pirata One', 'Gothic', 'PirataOne.ttf'),
  f('germania', 'Germania One', 'Gothic', 'GermaniaOne.ttf'),
  f('metamorphous', 'Metamorphous', 'Gothic', 'Metamorphous.ttf'),
  f('newrocker', 'New Rocker', 'Gothic', 'NewRocker.ttf'),
  f('orbitron', 'Orbitron', 'Machine', 'Orbitron.ttf', 700),
  f('oxanium', 'Oxanium', 'Machine', 'Oxanium.ttf', 700),
  f('audiowide', 'Audiowide', 'Machine', 'Audiowide.ttf'),
  f('michroma', 'Michroma', 'Machine', 'Michroma.ttf'),
  f('aldrich', 'Aldrich', 'Machine', 'Aldrich.ttf'),
  f('zendots', 'Zen Dots', 'Machine', 'ZenDots.ttf'),
  f('novasquare', 'Nova Square', 'Machine', 'NovaSquare.ttf'),
  f('iceland', 'Iceland', 'Machine', 'Iceland.ttf'),
  f('aurebesh', 'Aurebesh', 'Machine', 'AurebeshOmaTres.otf'),
  f('blackops', 'Black Ops One', 'Stencil', 'BlackOpsOne.ttf'),
  f('sairastencil', 'Saira Stencil', 'Stencil', 'SairaStencilOne.ttf'),
  f('stardos', 'Stardos Stencil', 'Stencil', 'StardosStencil.ttf'),
  f('metalmania', 'Metal Mania', 'Savage', 'MetalMania.ttf'),
  f('guerrilla', 'Protest Guerrilla', 'Savage', 'ProtestGuerrilla.ttf'),
  f('caesar', 'Caesar Dressing', 'Savage', 'CaesarDressing.ttf'),
  f('eater', 'Eater', 'Savage', 'Eater.ttf'),
  f('nosifer', 'Nosifer', 'Savage', 'Nosifer.ttf'),
  f('uncial', 'Uncial Antiqua', 'Storybook', 'UncialAntiqua.ttf'),
  f('medieval', 'MedievalSharp', 'Storybook', 'MedievalSharp.ttf'),
  f('almendra', 'Almendra', 'Storybook', 'AlmendraSC.ttf'),
  f('rye', 'Rye', 'Storybook', 'Rye.ttf'),
  f('routed', 'Routed Gothic', 'Plain', 'RoutedGothic.ttf'),
  f('barlow', 'Barlow Condensed', 'Plain', 'BarlowCondensed.ttf'),
  f('newscycle', 'News Cycle', 'Plain', 'NewsCycle.ttf'),
  f('anton', 'Anton', 'Plain', 'Anton.ttf'),
  f('bungee', 'Bungee', 'Plain', 'Bungee.ttf'),
];
export const FONT_GROUPS = [...new Set(FONTS.map((x) => x.group))];
export const DEFAULT_FONT = 'cinzel';

/** Fonts someone has added in this browser tab. */
const own = new Map<string, FontEntry>();
export const addFont = (id: string, name: string) => {
  const e: FontEntry = { id, name, group: 'Plain', file: '', user: true };
  own.set(id, e);
  return e;
};
export const ownFonts = () => [...own.values()];
export const findFont = (id: string) => FONTS.find((x) => x.id === id) ?? own.get(id);
/** The font a design asks for, or the default when an uploaded one is no longer here. */
export const fontFor = (id: string) => findFont(id) ?? FONTS[0];
/** CSS family each font is registered under, for buttons. */
export const cssFamily = (id: string) => `NF ${fontFor(id).id}`;
export const cssWeight = (id: string) => (fontFor(id).variation ? 700 : 400);
