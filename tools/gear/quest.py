"""Arms, magic and treasure from fantasy worlds."""
from sdf import *
from kit import piece, wings_of
from grim import grip, sword, rivet, star, small_skull, skull
F, T = 'Swords and sorcery', 'Magic and treasure'

@piece('great-helm', 'Great helm', F)
def _():
    h = mat(bump(blend(.05, drum((0, -1.3, .55), (0, 1.0, .55), 1.1, .98, edge=.12), drum((0, .95, .55), (0, 1.5, .55), .98, .7, edge=.15)), lambda x, y, z: .07 * groove(x, .14)), STEEL)
    h = cut(h, mirror(box((.55, .35, 1.5), (.42, .1, .6), .03)), *[mirror(ball((.35 + .3 * (k % 2), -.35 - .28 * k, 1.5), (.1, .1, .5))) for k in range(3)], m=DARK)
    return union(h, mat(box((0, .02, 1.0), (.16, 1.25, .62), .05), BRASS), mat(both(drum((0, .5, .55), (0, .78, .55), 1.12), box((0, 0, 1), (2, 2, 2))), BRASS))

@piece('knight-helm', "Knight's helm", F)
def _():
    g = sym([(0, .8), (1.1, .62), (1.02, -.1), (.55, -.85), (0, -1.25)], 2)
    head = union(ball((0, .3, .45), (1.05, 1.3, .6)), wedge(g, .8, .1, .75, 1.45), wedge(sym([(0, 1.65), (.2, 1.5), (.2, .75), (0, .7)]), .8, .1, 1.0, 1.15))
    head = cut(mat(head, STEEL), mirror(box((.56, .32, 1.6), (.4, .09, .8), .02)), *[mirror(ball((.2 + .24 * k, y, 1.3), (.09, .1, .5))) for k, y in ((0, -.28), (1, -.2), (0, -.6))], m=DARK)
    plume = mat(bump(blend(.05, *[curve([(-.1 + .05 * k, 1.35, .6), (-.6 - .1 * k, 2.1 - .1 * k, .55), (-1.35 - .05 * k, 1.75 - .42 * k, .4)], .3, .15, 5) for k in range(3)]), lambda x, y, z: .04 * np.sin(x * 9 + y * 6)), WAX)
    return union(plume, head, mat(both(drum((0, -1.4, .5), (0, -.85, .5), .98, .8), box((0, 0, 1), (3, 3, 3))), STEEL), mirror(rivet(1.02, .42, .95, .2, BRASS)))

@piece('horned-helm', 'Horned helm', F)
def _():
    dome = mat(both(ball((0, .1, .5), (1.05, 1.3, .8)), box((0, 1.2, 0), (3, 1.35, 3))), STEEL)
    return union(dome, mat(both(ball((0, .1, .5), (1.14, 1.35, .88)), box((0, 0, 0), (3, .2, 3)), k=.04), BRASS), mat(rod((0, -.05, 1.35), (0, -.85, 1.2), .2, .17), BRASS), mirror(mat(curve([(.95, .45, .55), (1.65, .65, .55), (1.95, 1.35, .5), (1.6, 2.0, .4)], .36, .11, 6), BONE)),
                 *[rivet(x, .02, 1.28 - abs(x) * .32, .14, STEEL) for x in (-.72, -.36, .36, .72)], mirror(mat(slab([(.55, -.1), (1.05, -.1), (.95, -1.0), (.62, -1.2)], 0, .75, .1), STEEL)))

@piece('crown', 'Royal crown', F)
def _():
    pts = [(-1.4, -.8), (-1.75, .8), (-.95, .05), (-.62, 1.15), (0, .1), (.62, 1.15), (.95, .05), (1.75, .8), (1.4, -.8)]
    b = mat(slab(pts, 0, .55, .1, .1), BRASS); band = mat(bump(box((0, -.85, .42), (1.48, .3, .42), .12), lambda x, y, z: 0 * x), BRASS)
    return union(b, band, *[mat(ball((x, y, .45), .27), m) for x, y, m in ((-1.7, .78, WAX), (-.62, 1.12, GEM), (.62, 1.12, GEM), (1.7, .78, WAX))], *[mat(ball((x, -.85, .85), (.2, .16, .12)), m) for x, m in ((-.9, GEM), (0, WAX), (.9, GEM))])

@piece('iron-crown', 'Iron crown', F)
def _():
    g = sym([(0, 2.1), (.36, .2), (.8, 1.55), (1.05, .15), (1.75, 1.15), (1.5, -.75), (0, -.75)])
    return union(mat(wedge(g, .3, .05, .7, .62), DARK), mat(box((0, -.6, .42), (1.55, .36, .42), .12), STEEL), mat(ball((0, -.6, .88), (.3, .3, .16)), WAX), *[rivet(x, -.6, .85, .16, BRASS) for x in (-1.1, -.62, .62, 1.1)])

@piece('round-shield', 'Round shield', F)
def _():
    w = mat(bump(drum((0, 0, 0), (0, 0, .42), 1.62, edge=.08), lambda x, y, z: -.07 * groove((x + .27) % .54 - .27, .08)), LEATHER)
    rim = mat(cut(slab(circle(1.75), 0, .6, .1), slab(circle(1.42), -1, 3, 0)), STEEL); cr = mat(slab(either(rect(1.5, .17), rect(.17, 1.5)), 0, .56, .05), STEEL)
    return union(w, rim, cr, mat(ball((0, 0, .45), (.55, .55, .5)), BRASS), *[rivet(1.58 * math.sin(a), 1.58 * math.cos(a), .58, .15, BRASS) for a in np.radians(range(0, 360, 45))])

@piece('kite-shield', 'Kite shield', F)
def _():
    g = shape([(0, 1.7), (.75, 1.55), (1.15, .95), (1.05, .1), (.6, -1.05), (0, -2.0), (-.6, -1.05), (-1.05, .1), (-1.15, .95), (-.75, 1.55)], 3)
    face = lambda x, y, z: (puff(grow(g, -.2), .3, .25, .8)(x, y, z)[0], np.where((x > 0) != (y > .2), WAX, BONE))
    return union(mat(cut(slab(g, 0, .55, .1), slab(grow(g, -.34), .3, 3, .02)), BRASS), face, mat(ball((0, .2, .55), (.34, .34, .3)), BRASS))

@piece('heater-shield', 'Lion shield', F)
def _():
    from kit import PIECES
    g = shape([(-1.3, 1.6), (0, 1.75), (1.3, 1.6), (1.3, .3), (.95, -.75), (0, -1.75), (-.95, -.75), (-1.3, .3)])
    return union(mat(cut(slab(g, 0, .55, .1), slab(grow(g, -.34), .3, 3, .02)), BRASS), mat(slab(grow(g, -.2), 0, .34, .02, .1), WAX), move(PIECES['lion'][2](), 0, .3, .2, size=.5))

@piece('longbow', 'Bow and arrow', F)
def _():
    bow = mat(bump(curve([(-.55, 2.2, .35), (-.15, 1.85, .38), (.75, 1.0, .4), (.95, 0, .42), (.75, -1.0, .4), (-.15, -1.85, .38), (-.55, -2.2, .35)], .22, .22, 5), lambda x, y, z: .06 * (np.abs(y) < .35)), LEATHER)
    arrow = union(mat(rod((-1.7, 0, .5), (1.5, 0, .5), .21), BONE), mat(wedge([(1.35, .45), (2.3, 0), (1.35, -.45), (1.55, 0)], .42, .05, .8, .75), STEEL), mat(slab([(-2.0, .42), (-1.3, .42), (-1.0, 0), (-1.3, -.42), (-2.0, -.42), (-1.75, 0)], .1, .66, .04), WAX))
    return union(bow, mat(union(rod((-.5, 2.1, .3), (-1.0, 0, .3), .2), rod((-.5, -2.1, .3), (-1.0, 0, .3), .2)), PAPER), arrow)

@piece('arrows', 'Crossed arrows', F)
def _():
    a = lambda t, z: move(union(mat(rod((0, -2.0, .3), (0, 1.6, .3), .17), LEATHER), mat(wedge([(-.42, 1.35), (0, 2.3), (.42, 1.35), (0, 1.55)], .2, .05, .8, .52), STEEL), mat(slab([(-.4, -2.3), (-.4, -1.5), (0, -1.2), (.4, -1.5), (.4, -2.3), (0, -2.05)], .1, .42, .04), WAX)), 0, 0, z, turn=t)
    return union(a(38, 0), a(-38, .22), mat(ball((0, 0, .6), (.3, .3, .25)), BRASS))

@piece('quiver', 'Quiver of arrows', F)
def _():
    q = mat(bump(blend(.05, drum((0, -1.8, .5), (0, .75, .5), .52, .66, edge=.12)), lambda x, y, z: .05 * groove(np.abs(x) - .05, .1)), LEATHER)
    ar = [union(mat(rod((x * .7, .5, .5), (x, 1.5, .5), .155), BONE), mat(slab([(x - .22, 1.25), (x - .22, 1.95), (x, 1.75), (x + .22, 1.95), (x + .22, 1.25)], .3, .75, .04), m)) for x, m in ((-.5, WAX), (0, BONE), (.5, WAX))]
    return move(union(*ar, q, *[mat(drum((0, y - .13, .5), (0, y + .13, .5), r), BRASS) for y, r in ((.7, .74), (-.6, .66), (-1.7, .6))], mat(curve([(.6, .6, .3), (1.25, -.4, .25), (.55, -1.6, .3)], .18, .18, 5), LEATHER)), turn=-16)

@piece('crossbow', 'Crossbow', F)
def _():
    stock = mat(bump(slab([(-.24, 1.7), (.24, 1.7), (.24, -.9), (.42, -1.9), (-.42, -1.9), (-.24, -.9)], 0, .62, .1), lambda x, y, z: -.08 * groove(x, .1) * (y > -.6)), LEATHER)
    return union(stock, mat(curve([(-1.85, .55, .35), (-1.0, 1.25, .4), (0, 1.45, .45), (1.0, 1.25, .4), (1.85, .55, .35)], .23, .23, 5), STEEL), mirror(mat(rod((1.8, .55, .4), (.1, -.35, .55), .2), PAPER)), mat(rod((0, -.4, .75), (0, 1.7, .75), .19), BONE), mat(wedge([(-.36, 1.65), (0, 2.45), (.36, 1.65)], .55, .05, .8, .9), STEEL), mat(box((0, 1.4, .4), (.36, .2, .45), .06), BRASS), mat(rod((.1, -.8, .5), (.5, -1.2, .45), .2), STEEL))

@piece('spear', 'Spear', F)
def _(): return move(union(mat(rod((0, -2.5, .35), (0, 1.3, .35), .19), LEATHER), mat(wedge(shape([(0, 2.7), (.42, 1.75), (.3, 1.3), (0, 1.05), (-.3, 1.3), (-.42, 1.75)], 2), .25, .04, 1.0, .65), STEEL), mat(drum((0, .85, .35), (0, 1.2, .35), .28), BRASS), mat(union(rod((.1, .85, .4), (.42, .1, .35), .19, .14), rod((-.1, .85, .4), (-.36, .2, .35), .19, .14)), WAX), mat(ball((0, -2.5, .35), .27), BRASS)), turn=-22)

@piece('trident', 'Trident', F)
def _():
    pr = lambda x: wedge([(x - .32, 1.45), (x, 2.3), (x + .32, 1.45), (x + .1, 1.6), (x - .1, 1.6)], .25, .05, .8, .6)
    return union(mat(rod((0, -2.3, .35), (0, 1.7, .35), .2), BRASS), mirror(mat(curve([(0, .45, .38), (.75, .6, .38), (.92, 1.5, .36)], .2, .18, 6), BRASS)), mat(union(pr(0), mirror(pr(.92))), BRASS), mat(ball((0, .4, .45), (.36, .32, .32)), GEM), *[mat(drum((0, y - .1, .35), (0, y + .1, .35), .3), BRASS) for y in (-.6, -1.9)])

@piece('mace', 'Flanged mace', F)
def _():
    fl = mat(union(*[slab([(x * .3, .4), (x * 1.0, .8), (x * 1.05, 1.55), (x * .3, 2.0)], .25, .55 + .3 * (1 - abs(x)) , .05) for x in (-1, 1)], both(ball((0, 1.2, .5), (.5, .85, .5)), box((0, 0, 0), (9, 9, 9))), slab([(-.16, .35), (.16, .35), (.2, 1.2), (.16, 2.05), (-.16, 2.05), (-.2, 1.2)], .3, 1.15, .05), *[slab([(x - .1, .45), (x + .1, .45), (x * 1.35 + .1, 1.2), (x + .1, 1.95), (x - .1, 1.95), (x * 1.35 - .1, 1.2)], .3, .95, .05) for x in (-.42, .42)]), STEEL)
    return move(union(mat(rod((0, -2.2, .45), (0, .6, .45), .22), LEATHER), fl, mat(ball((0, 2.12, .5), .27), BRASS), mat(ball((0, -2.25, .45), .34), BRASS), mat(drum((0, .15, .45), (0, .42, .45), .35), BRASS), mat(drum((0, -1.0, .45), (0, -.8, .45), .31), BRASS)), turn=-18)

@piece('flail', 'Morning star', F)
def _():
    sp = lambda x, y, z, d: mat(rod((x + d[0] * .4, y + d[1] * .4, z + d[2] * .4), (x + d[0] * .98, y + d[1] * .98, z + d[2] * .85), .2, .05), STEEL)
    ds = [(math.sin(a), math.cos(a), .1) for a in np.radians(range(0, 360, 45))] + [(.38 * a, .38 * b, .85) for a, b in ((1, 1), (-1, 1), (1, -1), (-1, -1))]
    head = union(mat(ball((.85, -.6, .75), .66), STEEL), *[sp(.85, -.6, .75, d) for d in ds])
    ch = [mat(ring((x, y, .5), .23, .155), STEEL) if k % 2 == 0 else move(mat(rod((-.2, 0, 0), (.2, 0, 0), .17), STEEL), x, y, .5, turn=t) for k, (x, y, t) in enumerate(((-.42, 1.7, 0), (-.05, 1.72, -15), (.32, 1.5, 0), (.58, 1.12, -60), (.75, .68, 0), (.84, .25, -85)))]
    return union(mat(rod((-.95, -2.1, .4), (-.75, 1.3, .4), .24), LEATHER), mat(drum((-.76, 1.1, .4), (-.73, 1.55, .4), .33), BRASS), mat(ball((-.96, -2.15, .4), .33), BRASS), mat(drum((-.86, -.5, .4), (-.85, -.25, .4), .32), BRASS), *ch, head)

@piece('halberd', 'Halberd', F)
def _():
    g = shape([(.1, .35), (.65, .2), (1.35, -.1), (1.2, .75), (1.4, 1.5), (.65, 1.25), (.1, 1.15)])
    return union(mat(rod((0, -2.5, .38), (0, 1.6, .38), .2), LEATHER), mat(wedge(g, .18, .03, .9, .55), STEEL), mat(wedge([(-.1, 1.05), (-1.15, .55), (-.1, .45)], .18, .03, .9, .55), STEEL), mat(wedge([(-.26, 1.4), (0, 2.7), (.26, 1.4)], .22, .03, .9, .6), STEEL), mat(box((0, .8, .4), (.3, .55, .38), .08), BRASS), rivet(0, .8, .8, .17), mat(union(rod((.1, .1, .4), (.38, -.6, .35), .17, .14), rod((-.1, .1, .4), (-.38, -.6, .35), .17, .14)), WAX), mat(ball((0, -2.5, .38), .28), BRASS))

@piece('battle-axe', 'Double axe', F)
def _():
    g = shape([(.1, .45), (.55, .55), (1.25, -.05), (1.5, .8), (1.25, 1.7), (.55, 1.1), (.1, 1.2)])
    return union(mat(rod((0, -2.2, .4), (0, 1.75, .4), .24), LEATHER), mat(cut(wedge(fold(g), .16, .03, .85, .58), mirror(ball((.75, .82, .75), (.17, .17, .25)))), STEEL), mat(box((0, .82, .42), (.34, .6, .42), .08), BRASS), mat(wedge([(-.24, 1.5), (0, 2.35), (.24, 1.5)], .25, .05, .9, .65), STEEL), mat(ball((0, -2.25, .4), .36), BRASS), *[mat(drum((0, y - .12, .4), (0, y + .12, .4), .33), BRASS) for y in (-1.5, -.2)], move(small_skull(0, 0, 0, .27, BRASS), 0, .85, .72))

@piece('dagger', 'Wavy dagger', F)
def _():
    L = [(math.sin(t * 9) * .14 * (1 - t * .5), -t * 2.8) for t in np.linspace(0, 1, 16)]; w = lambda t: .42 * (1 - t) ** .6 + .02
    g = poly2([(x - w(k / 15), y) for k, (x, y) in enumerate(L)] + [(x + w(k / 15), y) for k, (x, y) in reversed(list(enumerate(L)))])
    return move(union(mat(wedge(g, .16, .04, 1.0, .5), STEEL), mat(curve([(-.85, .4, .38), (-.5, .1, .4), (0, .1, .42), (.5, .1, .4), (.85, .4, .38)], .21, .21, 5), BRASS), grip(.15, 1.2, .25, .4, DARK), mat(ball((0, 1.4, .42), .33), WAX), mat(drum((0, 1.08, .4), (0, 1.26, .4), .3), BRASS)), 0, .65)

@piece('gauntlet', 'Armoured fist', F)
def _():
    fing = [blend(.05, mat(box((x, .72, .75), (.24, .42, .42), .14), STEEL), mat(box((x, .28, .98), (.24, .3, .3), .12), STEEL)) for x in (-.72, -.24, .24, .72)]
    return union(*fing, mat(box((0, .1, .55), (.98, .62, .5), .18), STEEL), mat(move(box((0, 0, 0), (.25, .55, .28), .14), .75, -.1, 1.05, turn=58), STEEL), mat(bump(drum((0, -1.7, .55), (0, -.4, .55), .95, .72, edge=.1), lambda x, y, z: .08 * groove((y + .7) % .5 - .25, .12)), STEEL), mat(both(drum((0, -1.75, .55), (0, -1.5, .55), 1.05), box((0, 0, 1), (3, 3, 3))), BRASS), *[rivet(x, .95, 1.12, .13, BRASS) for x in (-.72, -.24, .24, .72)])

@piece('castle', 'Castle', F)
def _():
    def tower(x, w, y1, z=.55): return union(mat(bump(drum((x, -1.6, z), (x, y1, z), w, edge=.05), lambda a, b, c: -.04 * groove((b + .2) % .42 - .21, .07)), STONE), mat(drum((x, y1 - .05, z), (x, y1 + .22, z), w * 1.2, edge=.05), STONE), mat(drum((x, y1 + .2, z), (x, y1 + .2 + w * 2.1, z), w * 1.2, .08), WAX))
    wall = mat(slab([(-1.5, -1.6), (-1.5, .1), (-1.15, .1), (-1.15, -.12), (-.8, -.12), (-.8, .1), (.8, .1), (.8, -.12), (1.15, -.12), (1.15, .1), (1.5, .1), (1.5, -1.6)], 0, .75, .04), STONE)
    gate = slab(either(rect(.36, .5, 0, 0, -1.2), circle(.36, 0, -.7)), .5, 3, .02)
    return union(tower(-1.35, .42, .35), tower(1.35, .42, .35), cut(union(wall, tower(0, .62, .75, .6)), gate, m=DARK), *[mat(box((x, y, 1.16 if x == 0 else .98), (.09, .2, .1), .03), DARK) for x, y in ((0, .3), (-1.35, -.1), (1.35, -.1))])

@piece('tower', 'Watchtower', F)
def _():
    t = mat(bump(drum((0, -1.8, .6), (0, .9, .6), .95, .72, edge=.06), lambda x, y, z: -.06 * groove((y + .1) % .5 - .25, .08) - .05 * groove(((x + .25 * (np.floor((y + .1) / .5) % 2)) % .5) - .25, .07)), STONE)
    top = union(mat(drum((0, .85, .6), (0, 1.35, .6), 1.0, edge=.06), STONE), *[mat(box((x, 1.55, .6 + .72 * math.sqrt(max(0, 1 - x * x)) * .75), (.17, .24, .2), .04), STONE) for x in (-.84, -.42, 0, .42, .84)])
    door = slab(either(rect(.28, .4, 0, 0, -1.4), circle(.28, 0, -1.0)), 1.1, 3, .02); win = box((0, .1, 1.6), (.12, .28, .6), .04)
    return union(cut(t, door, win, m=DARK), top)

# ---------------------------------------------------------------- magic and treasure
@piece('wizard-hat', "Wizard's hat", T)
def _():
    cone = mat(bump(blend(.08, curve([(0, -.9, .6), (.05, .2, .65), (-.12, 1.1, .6), (-.75, 1.85, .45)], .98, .12, 8)), lambda x, y, z: .04 * np.sin(y * 7 + x * 3)), GEM)
    for x, y, r, t in ((.12, .12, .44, 0), (-.18, .98, .34, 20), (-.5, -.35, .28, 10), (.55, -.42, .26, -15)): cone = paint(cone, put(shape(spike(5, r, r * .48)), x, y, t), BRASS, .06)
    return union(cone, mat(ball((0, -1.0, .45), (1.95, .42, .5)), GEM), mat(both(ball((0, -.72, .55), (1.12, .22, 1.2)), box((0, 0, 1), (3, 3, 3))), BRASS))

@piece('wizard-staff', "Wizard's staff", T)
def _():
    claws = [mat(curve([(.05 * s, .9, .45), (.75 * s, 1.15, .5), (.72 * s, 1.8, .5), (.3 * s, 2.2, .5)], .22, .1, 6), LEATHER) for s in (-1, 1)]
    return union(mat(bump(rod((0, -2.4, .4), (0, 1.0, .45), .2, .26), lambda x, y, z: .04 * np.sin(y * 7 + x * 5)), LEATHER), *claws, mat(ball((0, 1.5, .6), .5), GEM), *[mat(drum((0, y - .1, .42), (0, y + .1, .42), .31), BRASS) for y in (.6, -.1, -2.0)])

@piece('wand', 'Magic wand', T)
def _(): return move(union(mat(rod((0, -2.0, .32), (0, 1.0, .32), .22, .19), DARK), mat(drum((0, -2.05, .32), (0, -1.5, .32), .27), BRASS), move(mat(wedge(spike(5, .85, .36), .25, .05, .9, .7), BRASS), 0, 1.5), *[move(mat(wedge(spike(4, .5, .24), .25, .05, .8, .5), FIRE), x, y) for x, y in ((1.05, .6), (-1.05, .8))]), turn=-32)

@piece('potion', 'Round potion', T)
def _():
    def b(x, y, z):
        d = blend(.12, ball((0, -.5, .65), (1.15, 1.15, .7)), rod((0, .3, .65), (0, 1.05, .65), .34))(x, y, z)[0]; return d, np.where(y < -.15 + .06 * np.sin(x * 5), WAX, PAPER)
    return union(b, mat(drum((0, .95, .65), (0, 1.15, .65), .46), PAPER), mat(drum((0, 1.1, .65), (0, 1.6, .65), .3, .34), LEATHER), *[mat(ball((x, y, z), r), BONE) for x, y, z, r in ((-.45, -.6, 1.25, .16), (.3, -.85, 1.27, .19), (.05, -.42, 1.32, .13))], mat(drum((0, .5, .65), (0, .68, .65), .42), BRASS))

@piece('potion-tall', 'Tall potion', T)
def _():
    b = mat(bump(blend(.1, slab([(-.75, -1.7), (.75, -1.7), (.75, .3), (.3, .8), (.3, 1.3), (-.3, 1.3), (-.3, .8), (-.75, .3)], 0, 1.0, .2)), lambda x, y, z: 0 * x), GEM)
    return union(b, mat(drum((0, 1.15, .5), (0, 1.35, .5), .44), BRASS), mat(drum((0, 1.3, .5), (0, 1.8, .5), .28, .33), LEATHER), mat(box((0, -.65, 1.0), (.62, .55, .08), .04), PAPER), move(small_skull(0, 0, 0, .3), 0, -.62, .92))

@piece('potion-rack', 'Row of potions', T)
def _():
    v = lambda x, m: move(union(mat(blend(.08, ball((0, -.35, .5), (.5, .55, .48)), rod((0, 0, .5), (0, .65, .5), .19)), m), mat(drum((0, .6, .5), (0, .95, .5), .24), LEATHER)), x, .15)
    return union(v(-1.15, WAX), v(0, LEAF), v(1.15, GEM), mat(box((0, -.95, .45), (1.8, .22, .45), .08), LEATHER), mirror(mat(rod((1.75, -.9, .4), (1.75, .55, .4), .2, .18), LEATHER)))

@piece('cauldron', 'Cauldron', T)
def _():
    pot = mat(blend(.05, ball((0, -.4, .65), (1.4, 1.1, .85))), DARK); lip = mat(ball((0, .45, .6), (1.25, .3, .8)), STEEL); brew = mat(ball((0, .6, .62), (1.0, .2, .66)), LEAF)
    return union(pot, lip, brew, *[mat(ball((x, y, z), r), LEAF) for x, y, z, r in ((-.4, .95, .7, .27), (.25, 1.15, .7, .34), (.65, .8, .75, .2), (-.05, 1.65, .6, .19))], mirror(mat(rod((.75, -1.2, .7), (.95, -1.75, .6), .25, .17), DARK)), mirror(mat(ring((1.45, -.05, .5), .28, .17), BRASS)))

@piece('spellbook', 'Spell book', T)
def _():
    from grim import tome
    b, d = tome(m=GEM)
    lid = mat(cut(ball((0, .05, d), (.72, .5, .32)), ball((0, .05, d + .3), (.5, .28, .3))), LEATHER)
    return union(b, lid, mat(ball((0, .05, d + .02), (.45, .4, .25)), BONE), mat(ball((0, .05, d + .18), (.2, .22, .14)), WAX), mat(union(*[box((1.15, y, d * .55), (.32, .17, d * .55), .06) for y in (-.95, .95)]), BRASS))

@piece('crystal-ball', 'Crystal ball', T)
def _():
    return union(mat(bump(ball((0, .4, .7), 1.12), lambda x, y, z: .03 * np.sin(x * 4 + 2 * np.sin(y * 3)) * np.sin(y * 4) - .08 * groove(np.hypot(x, y - .4) - .8, .12) * (x < -.3) * (y > .45)), GEM), mat(blend(.05, drum((0, -1.55, .6), (0, -1.15, .6), 1.15, .85, edge=.1), drum((0, -1.2, .6), (0, -.6, .6), .6, .85, edge=.1)), BRASS), *[mat(curve([(x, -.95, .9), (x * 1.35, -.45, 1.25), (x * 1.1, -.1, 1.4)], .21, .13, 4), BRASS) for x in (-.7, 0, .7)])

@piece('crystals', 'Crystal cluster', T)
def _():
    def c(x, y, h, w, t, m):
        g = shape([(-w, 0), (-w, h * .72), (0, h), (w, h * .72), (w, 0)])
        return move(mat(both(wedge(g, .3, .05, .8, 1.0), lambda X, Y, Z: ((np.abs(X) * .55 + Z * .8 - .42 - w * .55), 0)), m), x, y, 0, turn=t)
    return union(c(0, -1.3, 3.2, .5, 0, GEM), c(-.45, -1.2, 2.3, .42, 26, GEM), c(.5, -1.2, 2.4, .42, -24, GEM), c(-.7, -1.2, 1.5, .36, 52, GEM), c(.75, -1.2, 1.55, .36, -50, GEM), mat(bump(ball((0, -1.4, .3), (1.35, .5, .6)), lambda x, y, z: .08 * np.sin(x * 7) * np.sin(y * 8)), STONE))

@piece('amulet', 'Amulet', T)
def _():
    chain = [mat(ball((1.25 * math.sin(a), 1.15 + 1.1 * math.cos(a), .28), .21), BRASS) for a in np.linspace(-2.45, 2.45, 13)]
    drop = union(mat(puff(either(fan(oval(.32, .36), 8, .85), circle(.88)), .3, .2, .3), BRASS), mat(ball((0, 0, .45), (.58, .58, .42)), LEAF))
    return union(*chain, move(drop, 0, -.85), mat(ball((0, .2, .4), (.22, .28, .25)), BRASS))

@piece('ring', 'Magic ring', T)
def _(): return union(mat(bump(ring((0, -.45, .5), 1.05, .3), lambda x, y, z: -.05 * groove((np.arctan2(y + .45, x) * 3) % 1 - .5, .2)), BRASS), mat(blend(.05, slab(circle(.72, 0, .85), 0, .75, .1)), BRASS), mat(both(ball((0, .85, .8), (.6, .6, .5)), lambda x, y, z: (np.maximum(np.maximum(np.abs(x), np.abs(y - .85)), (np.abs(x) + np.abs(y - .85)) * .7071) * .8 + z * .6 - 1.02, 0)), WAX))

@piece('treasure-chest', 'Treasure chest', T)
def _():
    body = mat(bump(box((0, -.75, .7), (1.6, .75, .7), .08), lambda x, y, z: -.06 * groove((y + .75) % .5 - .25, .08)), LEATHER); lid = mat(both(drum((-1.6, .62, .15), (1.6, .62, .15), .95), box((0, 1.45, 0), (3, .85, 3))), LEATHER)
    straps = [mat(box((x, -.75, .75), (.19, .8, .75), .06), BRASS) for x in (-1.2, 1.2)] + [mat(both(drum((x - .19, .62, .15), (x + .19, .62, .15), 1.05), box((0, 1.45, 0), (3, .85, 3))), BRASS) for x in (-1.2, 1.2)]
    coins = [mat(ball((x, y, .95), (.3, .2, .25)), BRASS) for x, y in ((-1.1, .18), (-.65, .28), (-.2, .2), (.25, .3), (.7, .2), (1.1, .28), (-.42, .42), (.05, .45), (.5, .45))]
    return union(body, lid, *straps, *coins, mat(ball((-.85, .42, 1.05), .22), WAX), mat(ball((.85, .45, 1.05), .22), GEM), mat(box((0, -.35, 1.45), (.34, .36, .12), .06), BRASS), mat(union(ball((0, -.28, 1.58), (.12, .12, .06)), box((0, -.45, 1.56), (.06, .14, .06), .02)), DARK))

@piece('coins', 'Pile of coins', T)
def _():
    disc = lambda x, y, t, z=0, tip=0: move(mat(cut(drum((0, 0, 0), (0, 0, .34), .68, edge=.05), slab(without(circle(.5), circle(.2)), .25, 3, .02)), BRASS), x, y, z, tip=tip)
    stack = lambda x, n: union(*[mat(drum((x, -1.4 + k * .3, .55), (x, -1.14 + k * .3, .55), .62, edge=.06), BRASS) for k in range(n)])
    return union(stack(-1.05, 6), stack(.35, 8), stack(1.5, 3), disc(-.35, -1.1, 0, .9, 0), disc(1.05, -1.15, 0, .85), disc(1.6, .1, 0, .3))

@piece('goblet', 'Goblet', T)
def _():
    cup = both(ball((0, 1.1, .65), (1.0, 1.35, .72)), box((0, .1, 0), (3, 1.15, 3)), k=.03)
    return union(mat(blend(.08, cup, rod((0, -.3, .6), (0, -1.3, .6), .22, .2), ball((0, -.75, .6), (.36, .24, .36)), drum((0, -1.8, .6), (0, -1.5, .6), 1.0, .4, edge=.08)), BRASS), mat(ball((0, 1.22, .62), (.88, .14, .62)), WAX), *[mat(ball((x, .5, 1.3 - abs(x) * .28), (.19, .22, .14)), m) for x, m in ((-.55, GEM), (0, WAX), (.55, GEM))])

@piece('torch', 'Burning torch', T)
def _():
    fl = lambda pts, a, b, z, m: mat(puff(shape(pts, 3), z, a, b), m)
    return union(fl([(0, .2), (.75, .55), (.85, 1.2), (.45, 1.6), (.15, 2.4), (-.3, 1.75), (-.75, 1.5), (-.7, .6)], .4, .5, .35, FIRE), fl([(0, .35), (.4, .7), (.3, 1.25), (0, 1.7), (-.32, 1.2), (-.4, .7)], .35, .35, .7, BRASS), mat(bump(drum((0, -.35, .5), (0, .4, .5), .42, .58, edge=.08), lambda x, y, z: .05 * np.sin((y + x * .6) * 13)), PAPER), mat(bump(rod((0, -2.2, .45), (0, -.2, .45), .22, .3), lambda x, y, z: .03 * np.sin(y * 8 + x * 6)), LEATHER), mat(drum((0, -.42, .5), (0, -.2, .5), .5), STEEL))

@piece('anvil', 'Anvil and hammer', T)
def _():
    a = mat(slab(shape([(-1.0, .5), (-2.0, .35), (-1.0, -.15), (-.5, -.3), (-.55, -.85), (-1.1, -1.15), (-1.1, -1.5), (1.1, -1.5), (1.1, -1.15), (.55, -.85), (.5, -.3), (1.3, -.1), (1.3, .5)]), 0, .85, .1, .08), DARK)
    from kit import PIECES
    return union(a, move(PIECES['hammer'][2](), .15, .95, .35, turn=-62, size=.55))

@piece('scales', 'Scales of justice', T)
def _():
    pan = lambda x, y: union(mat(both(ball((x, y, .5), (.74, .5, .5)), box((0, y - 1, 0), (9, 1.0, 9)), k=.03), BRASS), *[mat(rod((x + .56 * k, y - .05, .35), (x, 1.35, .35), .2), BRASS) for k in (-1, 1)])
    return union(mat(rod((0, -1.7, .45), (0, 1.75, .45), .22), BRASS), mat(curve([(-1.45, 1.35, .42), (0, 1.55, .5), (1.45, 1.35, .42)], .23, .23, 5), BRASS), pan(-1.45, -.35), pan(1.45, -.35), mat(drum((0, -1.95, .45), (0, -1.6, .45), .95, .45, edge=.07), BRASS), mat(ball((0, 1.9, .5), .3), BRASS), mat(ball((0, 1.5, .7), .24), WAX))

@piece('scepter', 'Sceptre', T)
def _(): return move(union(mat(bump(rod((0, -2.3, .4), (0, 1.0, .4), .2), lambda x, y, z: .05 * groove((y + .2) % .8 - .4, .12)), BRASS), mat(ball((0, 1.45, .55), .5), WAX), *[mat(curve([(0, .95, .5), (.62 * s, 1.45, .55), (0, 2.0, .55)], .17, .17, 6), BRASS) for s in (-1, 1)], mat(ball((0, 2.15, .5), .25), BRASS), mat(ball((0, .85, .45), (.42, .24, .36)), BRASS), mat(ball((0, -2.35, .4), .3), BRASS)), turn=-24)

@piece('d20', 'Twenty-sided die', T)
def _():
    p = (1 + math.sqrt(5)) / 2; V = np.array([v for a in (-1, 1) for b in (-p, p) for v in ((0, a, b), (a, b, 0), (b, 0, a))]); V = V / np.linalg.norm(V[0])
    F = [(i, j, k) for i in range(12) for j in range(i) for k in range(j) if min(V[i] @ V[j], V[j] @ V[k], V[i] @ V[k]) > .4]
    nrm = np.array([V[list(t)].sum(0) for t in F]); nrm /= np.linalg.norm(nrm, axis=1)[:, None]
    out = nrm[0]; up = V[F[0][0]] - (V[F[0][0]] @ out) * out; up /= np.linalg.norm(up); nrm = nrm @ np.stack([np.cross(up, out), up, out], 1)
    def solid(x, y, z): return np.max([a * x + b * y + c * z for a, b, c in nrm], axis=0) - 1.28, 0
    two = stroke([(-.42, .22), (-.28, .4), (-.08, .28), (-.2, .02), (-.44, -.25), (-.05, -.25)], .07, .07, 4); nil = without(oval(.21, .36, .26, .06), oval(.07, .2, .26, .06))
    return paint(mat(solid, WAX), put(either(two, nil), 0, -.02, 0, .95), BONE, .09, .03)

@piece('dice', 'Pair of dice', T)
def _():
    def die(x, y, t, z, dots_): return move(union(mat(box((0, 0, .62), (.78, .78, .62), .16), BONE), *[mat(ball((a, b, 1.24), (.16, .16, .1)), WAX) for a, b in dots_]), x, y, z, turn=t)
    q = .4; five = [(-q, -q), (q, -q), (0, 0), (-q, q), (q, q)]; six = [(-q, -q), (-q, 0), (-q, q), (q, -q), (q, 0), (q, q)]
    return union(die(-.75, .45, 14, 0, five), die(.85, -.5, -20, .15, six))

@piece('key-ornate', 'Ornate key', T)
def _():
    bow = mat(slab(without(fan(circle(.6), 4, .55), fan(circle(.24), 4, .6)), 0, .5, .1), BRASS)
    return union(move(bow, 0, 1.3), mat(rod((0, .5, .3), (0, -2.0, .3), .22), BRASS), mat(ball((0, 1.3, .5), .27), WAX), *[mat(drum((0, y - .1, .3), (0, y + .1, .3), .34), BRASS) for y in (.2, -.15)], mat(slab([(.05, -.95), (.9, -.95), (.9, -1.32), (.55, -1.32), (.55, -1.55), (.9, -1.55), (.9, -1.95), (.05, -1.95)], .1, .5, .05), BRASS))
