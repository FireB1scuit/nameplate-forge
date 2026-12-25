"""Ships, pirates and the shore."""
from sdf import *
from kit import piece
from grim import skull, small_skull, sword, rivet
S = 'Ships and the sea'

@piece('anchor', 'Anchor', S)
def _():
    arms = mat(curve([(-1.45, -.55, .4), (-1.05, -1.35, .42), (0, -1.75, .45), (1.05, -1.35, .42), (1.45, -.55, .4)], .27, .27, 6), STEEL)
    fluke = mirror(mat(wedge([(1.0, -.6), (1.62, .15), (1.9, -.85)], .25, .05, .8, .65), STEEL))
    rope = mat(bump(curve([(.55, 1.95, .5), (.95, 1.0, .5), (-.2, .45, .85), (-.75, -.35, .5), (.25, -.9, .85), (.8, -1.35, .75)], .22, .22, 6), lambda x, y, z: .035 * np.sin((x + y * 1.4) * 13)), PAPER)
    return union(mat(rod((0, 1.2, .42), (0, -1.7, .45), .25), STEEL), arms, fluke, mat(rod((-.85, 1.0, .42), (.85, 1.0, .42), .22), STEEL), mirror(mat(ball((.88, 1.0, .42), .28), STEEL)), mat(ring((0, 1.65, .42), .4, .2), STEEL), rope)

@piece('ships-wheel', "Ship's wheel", S)
def _():
    sp = spin(blend(.05, rod((0, 0, .4), (0, 1.55, .4), .19), rod((0, 1.6, .4), (0, 2.1, .4), .26, .2)), 8)
    return union(mat(sp, LEATHER), mat(ring((0, 0, .4), 1.25, .28), LEATHER), mat(cut(slab(circle(1.34), 0, .74, .03), slab(circle(1.16), -1, 3, 0)), BRASS), mat(ball((0, 0, .4), (.46, .46, .5)), BRASS))

@piece('galleon', 'Galleon', S)
def _():
    hull = mat(score(slab(shape([(-1.9, -.35), (-1.75, -.95), (-1.2, -1.5), (1.0, -1.5), (1.6, -1.0), (2.0, .1), (1.35, .1), (1.2, -.45), (-1.2, -.45), (-1.35, -.2)]), 0, .8, .12, .1), lambda x, y: (y + .2) % .34 - .17, .07, .06), LEATHER)
    sail = lambda x, y, w, h: mat(puff(shape([(x - w, y + h), (x + w, y + h), (x + w * 1.12, y - h), (x, y - h * .75), (x - w * 1.12, y - h)]), .4, .3, .35), PAPER)
    mast = mat(union(*[rod((x, -.6, .35), (x, t, .35), .2) for x, t in ((-.95, 1.35), (.1, 2.1), (1.05, 1.25))], rod((1.7, -.05, .4), (2.5, .5, .35), .2)), LEATHER)
    flag = mat(slab([(.1, 2.15), (.85, 1.95), (.1, 1.75)], .2, .55, .04), WAX)
    return union(hull, mast, sail(.1, .15, .5, .42), sail(.1, 1.15, .4, .36), sail(-.95, .35, .36, .5), sail(1.05, .35, .34, .45), flag, *[mat(box((x, -.9, .9), (.13, .11, .08), .03), DARK) for x in (-.9, -.3, .3, .9)])

@piece('barrel', 'Barrel', S)
def _():
    b = lambda x, y, z: ((np.hypot(x, z - .3) - (1.15 - .13 * y * y)) * .9, 0)
    staves = lambda x, y, z: -.06 * groove((np.arctan2(x, z - .3) * 3.2) % 1 - .5, .14)
    body = both(b, box((0, 0, .5), (3, 1.5, 3), .05))
    hoop = lambda y: both(bump(b, lambda x, Y, z: .1), box((0, y, 0), (3, .15, 3), .03))
    return union(mat(bump(body, staves), LEATHER), *[mat(hoop(y), STEEL) for y in (-1.25, -.5, .5, 1.25)], mat(drum((0, 0, 1.0), (0, 0, 1.6), .22), BRASS))

@piece('cannon', 'Cannon', S)
def _():
    b = blend(.03, drum((-1.35, .25, .8), (1.75, .75, .8), .56, .38), drum((1.55, .72, .8), (1.95, .785, .8), .5), drum((-1.2, .27, .8), (-.9, .32, .8), .66), drum((.1, .49, .8), (.35, .53, .8), .55), ball((-1.6, .21, .8), .28))
    wheel = lambda x, y, r: union(mat(ring((x, y, .95), r, .19), LEATHER), mat(union(*[rod((x - r * math.cos(a), y - r * math.sin(a), .95), (x + r * math.cos(a), y + r * math.sin(a), .95), .17) for a in (0, 1.05, 2.09)]), LEATHER), mat(ball((x, y, 1.05), (.23, .23, .25)), STEEL))
    return union(cut(mat(b, BRASS), drum((1.8, .76, .8), (2.4, .85, .8), .27), m=DARK), mat(slab([(-1.9, -.75), (-1.75, .05), (.9, .15), (1.25, -.75)], 0, .75, .08), LEATHER), wheel(-1.2, -.85, .52), wheel(.75, -.85, .52))

@piece('cannonballs', 'Cannonballs', S)
def _(): return union(*[mat(ball((x, y, z), .68), DARK) for x, y, z in ((-1.2, -.7, .5), (0, -.7, .5), (1.2, -.7, .5), (-.6, .32, .55), (.6, .32, .55), (0, 1.32, .6))], mat(box((0, -1.4, .4), (1.95, .2, .4), .06), LEATHER))

@piece('pirate-hat', "Pirate's hat", S)
def _():
    g = sym([(0, 1.35), (.8, 1.15), (1.35, .45), (2.1, -.1), (1.95, -.65), (1.0, -.5), (0, -.7)], 4)
    trim = inside(g, lambda x, y: -grow(g, -.2)(x, y))
    hat = mat(puff(g, .5, .4, .7), DARK)
    return union(paint(hat, trim, BRASS, .06), move(small_skull(0, 0, 0, .52), 0, .35, .72), *[mat(rod((-.55 * s, -.42, .95), (.55 * s, -.05, .95), .17), BONE) for s in (-1, 1)])

@piece('jolly-roger', 'Skull and crossbones', S)
def _():
    bone = lambda s: mat(blend(.08, rod((-1.6 * s, -1.35, .4), (1.6 * s, .1, .4), .24), *[ball((k * 1.65 * s + a, (-.62 + k * .75) + b, .4), .29) for k in (-1, 1) for a, b in ((.12 * k * s, .2 * k), (.18 * k * s, -.2 * k))]), BONE)
    return union(bone(1), bone(-1), move(skull(), 0, .45, .25, size=.88))

@piece('jolly-roger-flag', 'Pirate flag', S)
def _():
    w = lambda x: .16 * np.sin(x * 2.4)
    cloth = lambda x, y, z: slab(shape([(-1.4, 1.1), (1.7, 1.1), (1.5, .3), (1.75, -.3), (1.45, -.95), (-1.4, -.95)]), 0, .42, .05)(x, y - w(x), z - .14 * np.sin(x * 2.4 + 1))
    return union(mat(cloth, DARK), mat(rod((-1.55, -2.2, .4), (-1.55, 1.6, .4), .2), LEATHER), mat(ball((-1.55, 1.65, .4), .3), BRASS), move(small_skull(0, 0, 0, .5), .12, .28, .34), *[mat(rod((.12 - .6 * s, -.55, .5), (.12 + .6 * s, -.12, .5), .17), BONE) for s in (-1, 1)])

@piece('cutlass', 'Cutlass', S)
def _(): return move(cutlass(), .2, -.2, 0, turn=-35)
def cutlass():
    g = shape([(-.2, .0), (-.25, 1.2), (-.05, 2.3), (.75, 3.2), (.62, 2.1), (.42, 1.1), (.3, 0)], 3)
    guard = mat(curve([(-.5, -.05, .42), (0, .02, .5), (.62, -.1, .5), (.72, -.75, .45), (.12, -1.25, .42)], .19, .19, 6), BRASS)
    return move(union(mat(wedge(g, .16, .05, .9, .5), STEEL), mat(bump(rod((0, 0, .42), (0, -1.1, .42), .25), lambda x, y, z: .04 * np.sin(y * 18)), DARK), guard, mat(ball((0, -1.25, .42), .29), BRASS)), 0, -1)

@piece('cutlasses', 'Crossed cutlasses', S)
def _(): return union(move(cutlass(), .35, .1, .2, turn=-42), move(lambda x, y, z, f=cutlass(): f(-x, y, z), -.35, .1, 0, turn=42), move(small_skull(0, 0, 0, .55), 0, .15, .45))

@piece('hook', "Pirate's hook", S)
def _():
    cup = mat(bump(drum((0, -1.6, .6), (0, -.4, .6), .85, .55, edge=.1), lambda x, y, z: -.07 * groove((y + 1.0) % .45 - .22, .1)), LEATHER)
    return union(cup, mat(drum((0, -.5, .6), (0, -.15, .6), .5, edge=.06), BRASS), mat(curve([(0, -.2, .55), (0, .45, .55), (.75, .85, .55), (.95, 1.65, .55), (.25, 2.15, .55), (-.45, 1.75, .5), (-.55, 1.25, .45)], .29, .13, 7), STEEL))

@piece('spyglass', 'Spyglass', S)
def _(): return move(union(mat(drum((-1.9, 0, .55), (-.75, 0, .55), .36), BRASS), mat(drum((-.85, 0, .55), (.45, 0, .55), .46), LEATHER), mat(drum((.35, 0, .55), (1.75, 0, .55), .58), BRASS), *[mat(drum((x, 0, .55), (x + .2, 0, .55), r), BRASS) for x, r in ((-2.0, .45), (-.9, .55), (.3, .68), (1.65, .7))]), turn=28)

@piece('treasure-map', 'Treasure map', S)
def _():
    g = shape([(-1.7, 1.2), (-.6, 1.3), (.5, 1.15), (1.7, 1.3), (1.6, .3), (1.75, -.6), (1.6, -1.3), (.3, -1.15), (-.7, -1.3), (-1.7, -1.15), (-1.6, -.2)])
    sheet = bump(mat(slab(g, 0, .42, .05), PAPER), lambda x, y, z: .05 * np.sin(x * 2.2))
    sheet = paint(sheet, either(*[bar(a, b, .09) for a, b in (((-1.3, -.7), (-1.05, -.35)), ((-.8, -.2), (-.45, -.15)), ((-.15, -.3), (.15, -.5)), ((.4, -.4), (.55, -.05)))]), DARK, .05)
    sheet = paint(sheet, either(bar((.5, .25), (1.1, .85), .13), bar((.5, .85), (1.1, .25), .13)), WAX, .1)
    sheet = paint(sheet, without(shape([(-1.35, .35), (-.95, 1.0), (-.55, .35)]), shape([(-1.05, .5), (-.95, .68), (-.85, .5)])), LEATHER, .06)
    return union(sheet, mirror(mat(rod((1.75, -1.35, .38), (1.75, 1.35, .38), .28), PAPER)))

@piece('lighthouse', 'Lighthouse', S)
def _():
    t = drum((0, -1.45, .55), (0, .9, .55), .8, .5, edge=.05)
    body = lambda x, y, z: (t(x, y, z)[0], np.where((y + 1.5) % .96 < .48, WAX, BONE))
    beam = mirror(mat(wedge([(.5, 1.25), (2.1, 1.75), (2.1, .75)], .2, .02, .5, .4), FIRE))
    return union(body, mat(drum((0, .85, .55), (0, 1.02, .55), .68), STEEL), mat(drum((0, 1.0, .55), (0, 1.5, .55), .4), FIRE), mat(drum((0, 1.45, .55), (0, 2.0, .55), .58, .1), DARK), beam, mat(bump(ball((0, -1.6, .3), (1.6, .42, .55)), lambda x, y, z: .08 * np.sin(x * 6) * np.sin(y * 7 + 1)), STONE), mat(box((0, -1.05, 1.28), (.17, .27, .15), .03), DARK))

@piece('seashell', 'Scallop shell', S)
def _():
    ribs = lambda x, y, z: .09 * np.cos(np.arctan2(x, y + 1.35) * 17) * step(.2, .9, np.hypot(x, y + 1.35))
    g = lambda x, y: np.hypot(x * .86, y + .1) - 1.45 - .06 * np.cos(np.arctan2(x, y + 1.35) * 17)
    return mat(union(bump(puff(inside(g, lambda x, y: (np.abs(x) * .78 - (y + 1.55)) * .7), .3, .55, 1.0), ribs), slab(rect(.75, .28, .1, 0, -1.4), 0, .5, .08)), BONE)

@piece('nautilus', 'Nautilus shell', S)
def _():
    def f(x, y, z):
        a = np.arctan2(y, x); r = np.maximum(np.hypot(x, y), .02); b = .19; best = np.full(np.shape(x), 9.0)
        for k in range(-2, 4):
            t = a + 2 * math.pi * k; R = .36 * np.exp(b * t); w = R * .42; ok = (t < 7.6) & (t > -4)
            best = np.where(ok, np.minimum(best, np.hypot(r - R, z - .1 - .35 * w) - w - .06), best)
        return best * .7, np.where(np.sin(a * 9 + np.log(r) * 4) > .25, LEATHER, BONE)
    return f

@piece('starfish', 'Starfish', S)
def _():
    g = soft(.35, *[bar((0, 0), (1.75 * math.sin(a), 1.75 * math.cos(a)), .5, .2) for a in np.radians(range(0, 360, 72))])
    st = [(r * math.sin(a), r * math.cos(a)) for a in np.radians(range(0, 360, 72)) for r in (.4, .8, 1.2, 1.55)]
    return union(mat(puff(g, .3, .35, .45), FIRE), *[mat(ball((x, y, .62), (.14, .14, .12)), BONE) for x, y in st], mat(ball((0, 0, .65), (.16, .16, .12)), BONE))

@piece('whale', 'Whale', S)
def _():
    g = shape([(-2.0, -.1), (-1.8, .6), (-.9, 1.0), (.2, .75), (1.1, .1), (1.6, .2), (1.75, 1.0), (1.35, 1.55), (2.0, 1.45), (2.3, 1.1), (2.6, 1.55), (2.95, 1.35), (2.45, .7), (2.1, -.1), (1.2, -.75), (-.2, -1.05), (-1.5, -.85)], 3)
    b = mat(puff(g, .35, .6, .8), GEM); belly = shape([(-2.1, -.25), (-.9, -.3), (.3, -.6), (.9, -1.0), (-.2, -1.3), (-1.8, -1.2)], 3)
    b = paint(b, belly, BONE); b = score(b, lambda x, y: np.where(belly(x, y) < 0, (y + .06 * x) % .24 - .12, 9), .07, .06)
    return union(b, mat(ball((-1.35, .1, .88), (.13, .13, .12)), DARK), mat(blend(.06, ball((-.25, -.72, .8), (.5, .24, .2))), GEM), mat(union(curve([(-.95, .95, .5), (-1.0, 1.5, .45), (-1.5, 1.7, .4)], .2, .17, 4), curve([(-.95, .95, .5), (-.9, 1.5, .45), (-.4, 1.7, .4)], .2, .17, 4)), BONE))

@piece('seahorse', 'Seahorse', S)
def _():
    b = blend(.12, curve([(.25, 1.35, .6), (.6, .7, .6), (.2, .1, .65), (-.35, -.35, .6), (-.1, -1.1, .5), (.35, -1.6, .45), (.05, -2.0, .4), (-.3, -1.75, .4), (-.15, -1.5, .4)], .38, .16, 6), ball((.2, .3, .6), (.55, .72, .5)), ball((.05, 1.45, .65), (.48, .42, .45)), rod((-.2, 1.35, .65), (-.95, 1.1, .6), .25, .18))
    rid = lambda x, y, z: .04 * np.sin(y * 15 + x * 3) * (y < 1.0)
    return union(mat(bump(b, rid), BRASS), mat(wedge([(.6, .75), (1.35, .6), (1.15, .2), (1.35, -.15), (.5, -.15)], .3, .05, .6, .5), BRASS), *[mat(rod((x, y, .55), (x * 1.6 + .1, y + .42, .5), .2, .12), BRASS) for x, y in ((0, 1.75), (.25, 1.7), (.5, 1.45))], mat(ball((-.05, 1.5, 1.05), (.13, .13, .1)), DARK))

@piece('mermaid-tail', "Mermaid's tail", S)
def _():
    tail = blend(.1, curve([(.35, -2.0, .5), (.55, -1.2, .6), (.1, -.35, .6), (-.05, .45, .5)], .68, .27, 7))
    sc = lambda x, y, z: .055 * np.sin(x * 10) * np.sin(y * 10)
    fl = sym([(0, .55), (.55, 1.35), (1.75, 1.85), (1.55, 1.0), (.95, .45), (.2, .1), (0, .05)], 3)
    fin = mat(score(puff(fl, .3, .25, .4), lambda x, y: np.arctan2(np.abs(x), y + .3) % .22 - .11, .05, .07), GEM)
    return union(mat(bump(tail, sc), LEAF), fin)

@piece('bottle-message', 'Message in a bottle', S)
def _():
    b = blend(.1, drum((-1.6, 0, .6), (.6, 0, .6), .74, edge=.25), drum((.5, 0, .6), (1.6, 0, .6), .5, .28, edge=.08), drum((1.5, 0, .6), (1.72, 0, .6), .36))
    win = cut(mat(b, LEAF), box((-.5, 0, 1.6), (.85, .42, .75), .1), m=DARK)
    return move(union(win, mat(rod((-1.05, 0, .72), (.1, 0, .72), .34), PAPER), mat(drum((-.55, 0, .72), (-.35, 0, .72), .39), WAX), mat(drum((1.7, 0, .6), (2.1, 0, .6), .26), LEATHER)), turn=24)

@piece('life-ring', 'Life ring', S)
def _():
    r = ring((0, 0, .35), 1.2, .45)
    f = lambda x, y, z: (r(x, y, z)[0], np.where(np.abs((np.degrees(np.arctan2(y, x)) + 45) % 90 - 45) < 17, WAX, BONE))
    return union(f, mat(bump(ring((0, 0, .3), 1.72, .19), lambda x, y, z: .03 * np.sin(np.arctan2(y, x) * 50)), PAPER))

@piece('submarine', 'Submarine', S)
def _():
    b = blend(.1, ball((0, -.3, .55), (1.85, .72, .7)), slab(shape([(-.5, 0), (-.35, .85), (.45, .85), (.6, 0)]), .1, .85, .12))
    b = cut(mat(b, BRASS), *[drum((x, -.25, 1.0), (x, -.25, 2.0), .24) for x in (-.85, 0, .85)], m=GEM)
    return union(b, *[mat(ring((x, -.25, 1.15 - abs(x) * .14), .3, .16), STEEL) for x in (-.85, 0, .85)], mat(union(rod((.1, .8, .5), (.1, 1.5, .5), .2), rod((.1, 1.5, .5), (-.45, 1.5, .5), .2)), STEEL), mat(slab(either(oval(.2, .48, 2.05, .15), oval(.2, .48, 2.05, -.75)), .2, .7, .05), STEEL), mat(rod((1.7, -.3, .5), (2.1, -.3, .5), .2), STEEL))

@piece('ship-prow', "Ship's figurehead", S)
def _():
    from kit import PIECES
    return union(move(PIECES['dragon'][2](), -.1, .75, .2, size=.8), mat(score(slab(shape([(-1.7, .1), (-.2, .1), (1.0, -1.7), (-1.7, -1.7)], 0), 0, .7, .1, .1), lambda x, y: (y * .9 + x * .25 + .1) % .42 - .21, .08, .07), LEATHER))
