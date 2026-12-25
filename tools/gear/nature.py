"""Plants, weather and the night sky."""
from sdf import *
from kit import piece
N = 'Nature and sky'

def veined(g, m=LEAF, up=.3, rise=.25, n=4, lean=.75, gap=.55, y0=0.0):
    """A leaf: a cushion with a midrib and side veins."""
    v = lambda x, y, z: -.07 * groove(x, .09) - .05 * groove((y - y0 - np.abs(x) * lean) % gap - gap / 2, .08)
    return mat(bump(puff(g, up, rise, .5), v), m)

@piece('oak-leaf', 'Oak leaf', N)
def _():
    g = shape([(0, -1.35), (.35, -1.2), (.55, -.75), (.95, -.75), (1.0, -.35), (.65, -.15), (1.1, .1), (1.1, .5), (.65, .6), (.9, .95), (.7, 1.3), (.35, 1.25), (0, 1.85)], 3)
    return union(veined(fold(either(g, oval(.45, 1.3, 0, .1))), LEAF, y0=-.2), mat(rod((0, -1.2, .4), (.08, -2.0, .3), .16), LEATHER))

@piece('oak-spray', 'Oak leaves and acorns', N)
def _():
    from kit import PIECES
    leaf = PIECES['oak-leaf'][2]()
    ac = lambda x, t: move(union(mat(blend(.05, ball((0, -.35, .6), (.42, .6, .42)), rod((0, -.8, .6), (0, -1.05, .6), .12, .05)), BRASS), mat(bump(ball((0, .08, .6), (.52, .36, .46)), lambda a, b, c: .05 * np.sin(a * 14) * np.sin(b * 14)), LEATHER)), x, -.35, .15, turn=t)
    return union(move(leaf, -.75, .95, 0, turn=42, size=.85), move(leaf, .75, .95, 0, turn=-42, size=.85), ac(-.45, -18), ac(.45, 18))

@piece('maple-leaf', 'Maple leaf', N)
def _():
    g = sym([(0, 1.95), (.35, 1.2), (.65, 1.35), (.55, .55), (1.05, .95), (1.2, .65), (1.85, .65), (1.5, .1), (1.7, -.15), (.85, -.65), (.95, -1.0), (0, -.85)])
    rib = fold(either(bar((0, -.8), (0, 1.6), 0), bar((0, -.8), (1.5, .5), 0), bar((0, -.8), (1.0, -.72), 0)))
    return union(mat(score(puff(g, .3, .28, .5), rib, .12, .09), WAX), mat(rod((0, -.85, .4), (.05, -1.85, .32), .19), WAX))

@piece('fern', 'Fern', N)
def _(): return mat(union(curve([(-.35, -1.9, .3), (0, -.6, .35), (.1, .6, .35), (-.1, 1.8, .3)], .19, .15, 5), *[move(bump(ball((0, .5 * L, .3), (.2, .55 * L, .2)), lambda x, y, z: -.05 * groove(x, .08)), -.2 + .22 * math.sin(k * .5), -1.35 + k * .5, 0, turn=s * 58) for k, L in enumerate((1.45, 1.4, 1.25, 1.0, .75, .55)) for s in (-1, 1)]), LEAF)

@piece('rose', 'Rose', N)
def _():
    def bloom(x, y, z):
        q, a = np.hypot(x, y - .7), np.arctan2(y - .7, x); w = q * 2.7 - a / (2 * math.pi) * 1.0; R = 1.08 + .07 * np.cos(a * 5 + 1)
        return np.maximum((q - R) * .9, (z - .45 - .55 * np.sqrt(np.clip(1 - (q / 1.15) ** 2, 0, 1)) + .15 * groove(w % 1 - .5, .3) * (q > .12)) * .55), 0
    leaf = lambda x, y, t: move(veined(fold(shape([(0, -.1), (.35, .35), (.28, .8), (0, 1.25)], 3)), LEAF, .28, .2), x, y, 0, turn=t)
    return union(mat(bloom, WAX), mat(curve([(0, -.2, .4), (.08, -1.1, .4), (-.05, -2.1, .35)], .19, .17, 5), LEAF), leaf(0, -1.35, -62), leaf(0, -1.0, 64), *[mat(rod((.05, y, .45), (.05 + s * .3, y + .12, .4), .14, .05), LEAF) for y, s in ((-1.75, 1), (-.55, 1))])

@piece('tudor-rose', 'Heraldic rose', N)
def _():
    p = lambda R, w, L: fan(oval(w, L), 5, R)
    return union(mat(score(puff(either(p(1.02, .62, .6)), .3, .3, .4), fan(bar((0, 0), (0, .5), .02), 5, 1.0), .12, .08), WAX), mat(puff(either(put(p(.55, .36, .34), 0, 0, 36), circle(.5)), .55, .25, .3), BONE), mat(ball((0, 0, .75), (.3, .3, .22)), BRASS), *[move(mat(wedge([(-.2, 0), (0, .5), (.2, 0)], .3, .1, .8, .5), LEAF), 1.12 * math.sin(a), 1.12 * math.cos(a), 0, turn=-math.degrees(a)) for a in np.radians([36, 108, 180, 252, 324])])

@piece('sunflower', 'Sunflower', N)
def _():
    pt = fan(shape([(0, -.4), (.26, .1), (.2, .55), (0, .85), (-.2, .55), (-.26, .1)], 2), 14, 1.15)
    return union(mat(puff(pt, .3, .2, .25), BRASS), mat(bump(ball((0, 0, .35), (.98, .98, .5)), lambda x, y, z: .06 * np.sin(x * 11) * np.sin(y * 11)), LEATHER))

@piece('thistle', 'Thistle', N)
def _():
    tuft = mat(union(*[rod((x * .4, .55, .5), (x * 1.05, 1.75 - abs(x) * .35, .45), .24, .1) for x in (-1, -.5, 0, .5, 1)]), GEM)
    bulb = mat(bump(ball((0, .1, .55), (.72, .72, .55)), lambda x, y, z: .07 * np.sin(x * 9 + np.round(y * 3) * math.pi) * np.sin(y * 9.4)), LEAF)
    lf = lambda s: move(mat(wedge([(0, 0), (.25, .3), (.55, .35), (.45, .7), (.75, .95), (.35, 1.0), (.2, 1.6), (-.05, 1.0), (-.4, .95), (-.12, .6), (-.35, .3)], .3, .06, .6, .5), LEAF), 0, -1.3, 0, turn=s * 58)
    return union(tuft, bulb, mat(rod((0, -.5, .4), (0, -2.0, .35), .19), LEAF), lf(1), lf(-1))

@piece('lotus', 'Lotus flower', N)
def _():
    pet = lambda t, L, w, z: move(bump(ball((0, L * .55, z), (w, L * .6, .3)), lambda x, y, zz: -.06 * groove(x, .1)), 0, -.9, 0, turn=t)
    return union(mat(union(*[pet(t, 1.75, .36, .3) for t in (-74, 74)], *[pet(t, 1.95, .42, .42) for t in (-48, 48)], *[pet(t, 2.15, .46, .55) for t in (-23, 23)], pet(0, 2.25, .5, .7)), WAX), mat(ball((0, -1.0, .35), (1.15, .32, .35)), LEAF))

@piece('clover', 'Four-leaf clover', N)
def _():
    h = fan(either(put(circle(.52), .36, .55), put(circle(.52), -.36, .55), shape([(-.8, .32), (0, -.35), (.8, .32), (.4, .8), (-.4, .8)])), 4, .32)
    return union(move(mat(score(puff(h, .3, .3, .4), fan(bar((0, -.2), (0, .7), .02), 4, .3), .12, .08), LEAF), 0, .25, 0, turn=45), mat(curve([(0, .1, .35), (.3, -1.0, .35), (.95, -1.85, .3)], .19, .18, 5), LEAF))

@piece('ivy', 'Ivy sprig', N)
def _():
    lf = lambda x, y, t, s: move(mat(score(puff(fold(shape([(0, 1.3), (.32, .7), (1.0, .55), (.62, .0), (.55, -.45), (0, -.2)])), .28, .25, .4), fold(either(bar((0, -.2), (0, 1.1), .02), bar((0, -.1), (.8, .45), .02))), .12, .08), LEAF), x, y, .08, turn=t, size=s)
    return union(mat(curve([(-.9, -2.0, .28), (.25, -1.1, .3), (-.3, .1, .3), (.35, 1.1, .3), (.1, 1.9, .26)], .18, .155, 6), LEATHER), lf(.45, -1.05, -70, .8), lf(-.5, -.25, 78, .85), lf(.4, .55, -62, .8), lf(-.1, 1.15, 35, .85), lf(-.75, -1.55, 100, .62))

@piece('holly', 'Holly', N)
def _():
    g = fold(shape([(0, -.95), (.4, -.75), (.4, -.42), (.82, -.32), (.55, .05), (.85, .3), (.45, .52), (.5, .9), (.18, .95), (0, 1.45)]))
    return union(*[move(veined(g, LEAF, .3, .25), s * .75, .45, 0, turn=-s * 62) for s in (-1, 1)], move(veined(g, LEAF, .3, .25), 0, .9, .1, size=.95), *[mat(ball((x, y, .75), .34), WAX) for x, y in ((-.36, -.25), (.36, -.25), (0, .3))])

@piece('mushroom', 'Toadstool', N)
def _():
    cap = mat(both(blend(.1, ball((0, .35, .6), (1.45, 1.3, .8))), lambda x, y, z: (.2 + .1 * np.cos(x * 2) - y, 0), k=.15), WAX)
    return union(mat(blend(.1, drum((0, -1.6, .55), (0, .5, .55), .5, .36, edge=.12), ball((0, -1.5, .5), (.65, .3, .5))), BONE), mat(ball((0, .15, .55), (.7, .2, .6)), PAPER), cap, *[mat(ball((x, y, z), (r, r, .12)), BONE) for x, y, z, r in ((0, .95, 1.32, .27), (-.72, .65, 1.15, .22), (.75, .7, 1.12, .24), (-.35, 1.4, .95, .17), (.45, 1.35, .98, .18), (1.15, .35, .85, .15), (-1.15, .35, .85, .15))])

@piece('mushrooms', 'Cluster of mushrooms', N)
def _():
    def one(x, y, h, w, t): return move(union(mat(rod((0, 0, .45), (0, h, .45), .24, .2), BONE), mat(both(ball((0, h, .5), (w, w * .85, .6)), lambda a, b, c: (h - .05 + .06 * np.cos(a * 4) - b, 0), k=.08), LEATHER), mat(score(ball((0, h + .02, .42), (w * .85, .14, .5)), lambda a, b: a % .22 - .11, .06, .04), PAPER)), x, y, 0, turn=t)
    return union(one(0, -1.5, 1.9, 1.0, 0), one(-.85, -1.5, 1.05, .72, 16), one(.95, -1.5, 1.2, .76, -14), one(.35, -1.55, .5, .5, -6), mat(bump(ball((0, -1.6, .25), (1.6, .36, .45)), lambda x, y, z: .06 * np.sin(x * 9) * np.sin(y * 9 + 1)), LEAF))

@piece('pumpkin', 'Carved pumpkin', N)
def _():
    b = mat(bump(ball((0, -.2, .6), (1.6, 1.3, .8)), lambda x, y, z: -.12 * groove((x / np.sqrt(np.clip(1.05 - ((y + .2) / 1.3) ** 2, .05, 2)) + .3) % .6 - .3, .12)), FIRE)
    e = mirror(slab([(.25, .05), (.95, .1), (.62, .62)], .6, 3, .02)); n = slab([(-.18, -.32), (.18, -.32), (0, 0)], .6, 3, .02); m = slab([(-1.05, -.5), (-.6, -.62), (-.45, -.42), (-.2, -.66), (.2, -.66), (.45, -.42), (.6, -.62), (1.05, -.5), (.6, -1.05), (.3, -.92), (0, -1.12), (-.3, -.92), (-.6, -1.05)], .6, 3, .02)
    return union(cut(b, e, n, m, m=DARK), mat(ball((0, -.25, .5), (1.35, 1.0, .62)), DARK), mat(curve([(0, 1.0, .6), (.08, 1.4, .6), (.4, 1.65, .55)], .25, .18, 4), LEAF))

@piece('tree', 'Great tree', N)
def _():
    crown = mat(bump(blend(.15, *[ball((x, y, .5), (r, r * .9, .55)) for x, y, r in ((0, 1.2, .95), (-.95, .75, .8), (.95, .75, .8), (-.45, .3, .75), (.5, .3, .75), (-1.35, .15, .5), (1.35, .15, .5))]), lambda x, y, z: .06 * np.sin(x * 9 + np.sin(y * 5)) * np.sin(y * 9)), LEAF)
    trunk = mat(bump(blend(.1, rod((0, -1.6, .45), (0, 0, .5), .36, .27), *[rod((0, -1.35, .4), (x, -2.0, .25), .25, .15) for x in (-.95, -.4, .45, 1.0)], *[rod((0, -.6, .5), (x, .3, .55), .22, .15) for x in (-.7, .7)]), lambda x, y, z: .03 * np.sin(x * 16 + np.sin(y * 3))), LEATHER)
    return union(crown, trunk)

@piece('world-tree', 'Bare tree', N)
def _():
    b = [((0, -.7), (0, .4), .32, .24), ((0, .2), (-.85, 1.0), .24, .18), ((0, .2), (.85, 1.0), .24, .18), ((0, .4), (0, 1.75), .24, .13), ((-.85, 1.0), (-1.55, 1.15), .18, .12), ((-.85, 1.0), (-.75, 1.75), .18, .12), ((.85, 1.0), (1.55, 1.15), .18, .12), ((.85, 1.0), (.75, 1.75), .18, .12), ((0, -.6), (-.9, -1.15), .28, .19), ((0, -.6), (.9, -1.15), .28, .19), ((-.9, -1.15), (-1.55, -1.05), .19, .12), ((-.9, -1.15), (-1.0, -1.8), .19, .12), ((.9, -1.15), (1.55, -1.05), .19, .12), ((.9, -1.15), (1.0, -1.8), .19, .12), ((0, -.7), (0, -1.9), .26, .13)]
    rim = mat(cut(slab(circle(2.12), 0, .42, .08), slab(circle(1.72), -1, 3, 0)), BRASS)
    return union(mat(blend(.12, *[rod((*p, .4), (*q, .36), r, s) for p, q, r, s in b]), LEATHER), rim)

@piece('pine', 'Pine tree', N)
def _():
    tier = lambda y, w, h: slab([(0, y + h), (w, y - .1), (w * .66, y + .08), (w * .33, y - .12), (0, y + .08), (-w * .33, y - .12), (-w * .66, y + .08), (-w, y - .1)], 0, .3 + .16 * (y + 1.2) / 2.4 * 1.5 + .1, .06, .2)
    return union(mat(union(tier(-1.2, 1.3, 1.4), tier(-.35, 1.02, 1.3), tier(.45, .75, 1.35)), LEAF), mat(drum((0, -1.95, .35), (0, -1.15, .35), .28), LEATHER))

@piece('wheat', 'Wheat sheaf', N)
def _():
    def ear(t): return move(union(rod((0, -.4, .35), (0, .9, .35), .16), *[move(ball((0, .24, .4), (.18, .3, .2)), s * .14, .75 + k * .3, 0, turn=-s * 28) for k in range(4) for s in (-1, 1)], ball((0, 2.05, .4), (.17, .3, .2))), 0, -.5, 0, turn=t)
    return union(mat(union(*[ear(t) for t in (-38, -19, 0, 19, 38)], *[rod((0, -.6, .35), (x, -1.9, .28), .2, .16) for x in (-.85, -.42, 0, .42, .85)]), BRASS), mat(drum((-.42, -.62, .42), (.42, -.62, .42), .32), WAX))

@piece('snowflake', 'Snowflake', N)
def _():
    a = either(bar((0, 0), (0, 1.95), .17), bar((0, .95), (.52, 1.45), .15), bar((0, .95), (-.52, 1.45), .15), bar((0, .45), (.38, .85), .15), bar((0, .45), (-.38, .85), .15))
    return mat(wedge(fan(a, 6), .3, .02, 1.0, .5), GEM)

@piece('flame', 'Flame', N)
def _():
    g = shape([(0, -1.7), (.95, -1.35), (1.25, -.45), (.95, .35), (.85, 1.0), (.5, .55), (.3, 1.3), (-.15, 2.0), (-.25, 1.1), (-.75, .75), (-.75, .15), (-1.2, -.4), (-1.0, -1.3)], 3)
    core = shape([(0, -1.5), (.55, -1.2), (.6, -.55), (.25, .1), (-.05, .65), (-.3, 0), (-.62, -.6), (-.5, -1.2)], 3)
    return union(mat(puff(g, .3, .45, .5), FIRE), mat(puff(core, .6, .4, .4), BRASS))

@piece('fireball', 'Fireball', N)
def _():
    tail = [curve([(-.1 + .3 * a, .3 - .3 * a, .5), (-.9 + .4 * a, .95 + .25 * a, .45), (-1.9 + .75 * a, 1.55 + .55 * a, .3)], .55 - .1 * abs(a), .12, 6) for a in (-1.4, -.5, .4, 1.3)]
    return union(mat(blend(.1, *tail), FIRE), mat(bump(ball((.5, -.5, .6), (.98, .98, .7)), lambda x, y, z: .08 * np.sin(x * 5 + np.sin(y * 4) * 1.5) * np.sin(y * 6)), BRASS))

@piece('lightning', 'Lightning bolt', N)
def _(): return mat(wedge([(.35, 2.1), (-1.0, -.15), (-.1, -.05), (-.75, -2.1), (1.05, .45), (.15, .4), (1.0, 2.1)], .35, .03, .9, .65), BRASS)

@piece('storm-cloud', 'Storm cloud', N)
def _():
    c = mat(blend(.1, *[ball((x, y, .5), (r, r * .85, .5)) for x, y, r in ((-1.1, .6, .7), (-.35, 1.0, .85), (.55, .95, .8), (1.2, .55, .65), (0, .45, .9))]), STONE)
    return union(c, mat(wedge([(.1, .2), (-.55, -.85), (0, -.8), (-.35, -1.95), (.65, -.45), (.1, -.5), (.55, .2)], .35, .03, .9, .7), BRASS), *[mat(rod((x, -.45, .35), (x - .18, -1.05, .3), .17, .155), GEM) for x in (-1.15, 1.15)])

@piece('sun', 'Sun face', N)
def _():
    rays = fan(either(shape([(-.3, 0), (0, .95), (.3, 0)])), 8, 1.1); wavy = fan(shape([(-.24, 0), (-.02, .35), (-.18, .75), (.06, .5), (.24, 0)], 2), 8, 1.1, 22.5)
    f = blend(.12, ball((0, 0, .4), (1.15, 1.15, .6)), rod((0, .25, .95), (0, -.15, 1.05), .13, .18), mirror(rod((.2, .42, .9), (.62, .42, .8), .13, .1)), mirror(ball((.5, -.25, .8), (.25, .2, .2))))
    f = bump(f, lambda x, y, z: -.12 * groove(y + .55 - .35 * x * x, .1) * (np.abs(x) < .5) - .1 * mirror_eye(x, y))
    return union(mat(wedge(rays, .25, .02, .8, .45), BRASS), mat(wedge(wavy, .22, .02, .8, .4), FIRE), mat(f, BRASS))
def mirror_eye(x, y): return step(.16, .06, np.hypot((np.abs(x) - .4) / 1.5, y - .18))

@piece('moon', 'Crescent moon', N)
def _():
    g = without(circle(1.6), circle(1.35, .75, .15))
    pits = lambda x, y, z: -.08 * step(.2, .05, np.hypot(x + 1.1, y - .2)) - .07 * step(.16, .04, np.hypot(x + .65, y + .95))
    return union(mat(bump(puff(g, .35, .4, .5), pits), STEEL), move(mat(wedge(spike(5, .62, .26), .3, .03, .9, .6), BRASS), .55, .3))

@piece('stars', 'Shooting star', N)
def _():
    t = [stroke([(.2, .3 - k * .12), (-.8, .05 - k * .35), (-2.1, -.2 - k * .72)], .24, .08, 5) for k in (0, 1, 2)]
    return union(mat(wedge(either(*t), .28, .02, .8, .42), FIRE), move(mat(wedge(spike(5, 1.1, .45, 8), .4, .04, .9, .85), BRASS), .85, .55))

@piece('wave', 'Breaking wave', N)
def _():
    g = shape([(-2.2, -1.2), (-1.8, -.3), (-1.1, .55), (-.2, 1.2), (.75, 1.25), (1.45, .75), (1.6, .1), (1.2, -.2), (1.15, .3), (.75, .55), (.3, .35), (.15, -.2), (.55, -.75), (1.3, -.85), (2.2, -.7), (2.2, -1.2)], 3)
    w = mat(bump(puff(g, .35, .35, .5), lambda x, y, z: -.08 * groove((np.hypot(x - .75, y + .1) * 1.0) % .48 - .24, .1) * (x < .9)), GEM)
    return union(w, *[mat(ball((x, y, .5), (r, r, .35)), BONE) for x, y, r in ((1.6, .0, .24), (1.25, -.25, .22), (1.6, .45, .25), (1.35, .85, .27), (.95, 1.15, .27), (.5, 1.3, .26))])

@piece('mountain', 'Mountain peaks', N)
def _():
    def peak(x, y, w, z):
        def g(X, Y, Z):
            d = np.maximum((np.abs(X - x) - (y - Y) * w) / math.hypot(1, w), -1.45 - Y); h = z + .4 * np.clip(1 - np.abs(X - x - .1 * np.sin(Y * 6)) / .9, 0, 1)
            return np.maximum(d, (Z - h) * .6), np.where(Y > y - .8 + .17 * np.sin(X * 10), BONE, STONE)
        return g
    return union(peak(0, 1.6, .55, .5), peak(-1.15, .65, .55, .32), peak(1.2, .85, .55, .32))

@piece('raindrop', 'Water drop', N)
def _(): return mat(bump(blend(.3, ball((0, -.5, .55), (1.0, 1.0, .65)), rod((0, 0, .5), (0, 1.6, .4), .62, .06)), lambda x, y, z: -.1 * groove(np.hypot(x + .05, y + .5) - .68, .12) * (x < -.1) * (y < -.3)), GEM)

@piece('log', 'Tree stump', N)
def _():
    top = mat(bump(ball((0, .55, .6), (1.15, .55, .75)), lambda x, y, z: -.06 * groove((np.hypot(x, (y - .55) * 2.1) * 3) % 1 - .5, .3)), PAPER)
    return union(mat(bump(blend(.12, drum((0, -1.2, .55), (0, .5, .55), 1.12, edge=.1), *[rod((x * .8, -.9, .45), (x * 1.3, -1.55, .3), .36, .2) for x in (-1.1, -.3, .5, 1.15)]), lambda x, y, z: .06 * np.sin(x * 11 + np.sin(y * 3))), LEATHER), top, mat(union(rod((.8, -.1, .9), (1.55, .45, .75), .19, .16)), LEATHER), move(mat(ball((0, 0, 0), (.32, .42, .16)), LEAF), 1.65, .7, .75, turn=-40))
