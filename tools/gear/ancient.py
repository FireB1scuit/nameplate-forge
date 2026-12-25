"""Rome, Greece, Egypt, the North, Japan and other old worlds."""
from sdf import *
from kit import piece, wings_of
from grim import grip, sword, rivet, leaves, small_skull
W = 'Ancient worlds'

@piece('galea', 'Roman helmet', W)
def _():
    dome = mat(both(ball((0, .15, .5), (1.0, 1.1, .8)), box((0, 1.05, 0), (3, 1.2, 3))), BRASS)
    crest = mat(bump(slab(without(oval(1.75, 1.55, 0, .45), oval(1.05, 1.0, 0, .3), rect(3, 2, 0, 0, -1.75)), 0, .75, .1, .1), lambda x, y, z: .05 * np.sin(np.arctan2(x, y - .2) * 26)), WAX)
    face = cut(mat(ball((0, -.35, .45), (.85, 1.05, .65)), DARK), box((0, -2.0, 0), (3, .75, 3)))
    cheek = mirror(mat(puff(shape([(.3, -.15), (1.0, -.1), (.92, -.9), (.5, -1.45), (.28, -1.1), (.42, -.6)]), .7, .35, .3), BRASS))
    return union(crest, dome, face, cheek, mat(both(ball((0, .15, .55), (1.12, 1.2, .95)), box((0, -.02, 0), (3, .15, 3))), BRASS), mirror(rivet(.65, -.35, 1.05, .14)))

@piece('corinthian', 'Greek helmet', W)
def _():
    g = sym([(0, 1.35), (.65, 1.2), (1.05, .55), (1.05, -.35), (.95, -1.55), (.38, -1.7), (.3, -.6), (0, -.6)], 0)
    h = mat(both(ball((0, .15, .3), (1.2, 2.3, 1.05)), slab(g, 0, 3, .05)), BRASS)
    eye = mirror(slab(shape([(.2, -.05), (.45, .22), (.85, .2), (.8, -.1), (.42, -.22)], 3), .3, 3, .02)); slot = slab(sym([(0, -.55), (.22, -.55), (.28, -1.8), (0, -1.8)]), .2, 3, .02)
    crest = mat(bump(slab(without(oval(.62, 1.9, 0, .45), rect(3, 2, 0, 0, -1.4)), 0, .9, .15), lambda x, y, z: .05 * np.sin(y * 17)), WAX)
    return union(mat(ball((0, -.3, .3), (.8, 1.1, .5)), DARK), cut(h, eye, slot, m=DARK), mat(rod((0, .25, 1.35), (0, -.52, 1.32), .17), BRASS), crest)

@piece('spartan-shield', "Hoplite's shield", W)
def _():
    from kit import PIECES
    v = either(bar((0, .75), (.72, -.75), .19), bar((0, .75), (-.72, -.75), .19))
    b = paint(mat(puff(circle(1.7), .35, .35, 1.0), WAX), v, BRASS, .1)
    return union(b, mat(cut(slab(circle(1.78), 0, .55, .1), slab(circle(1.42), -1, 3, 0)), BRASS))

@piece('scutum', 'Roman shield', W)
def _():
    g = rect(1.1, 1.65, .15); s = lambda x, y, z: slab(g, -1, .75, .06)(x, y, z + .28 * x * x)
    s = paint(mat(s, WAX), inside(g, lambda x, y: -rect(.92, 1.47, .1)(x, y)), BRASS, .06)
    bolt = lambda t: put(shape([(.12, 1.25), (-.2, .62), (.0, .66), (-.12, .3), (.24, .85), (.04, .82)]), turn=t)
    s = paint(s, either(*[bolt(t) for t in (28, 152, 208, 332)], *[bar((0, y), (0, y * 1.8), .1) for y in (.6, -.6)]), BRASS, .06)
    return union(s, mat(ball((0, 0, .7), (.45, .45, .4)), BRASS))

@piece('gladius', 'Gladius', W)
def _():
    b = mat(wedge([(-.36, 0), (-.3, -1.1), (-.38, -2.0), (0, -2.9), (.38, -2.0), (.3, -1.1), (.36, 0)], .16, .04, .9, .5), STEEL)
    return move(union(b, mat(blend(.05, ball((0, .12, .42), (.62, .27, .4))), LEATHER), mat(bump(rod((0, .25, .42), (0, 1.1, .42), .26), lambda x, y, z: .05 * np.cos(y * 20)), BONE), mat(ball((0, 1.35, .45), .42), LEATHER)), 0, .75)

@piece('laurel-crown', 'Laurel crown', W)
def _(): return union(leaves(1.6, 7, 14, 158, BRASS, .95), mat(curve([(-.55, -1.75, .3), (0, -1.6, .45), (.55, -1.75, .3)], .22, .22, 5), WAX))

@piece('eagle-standard', "Legion's standard", W)
def _():
    from kit import PIECES
    return union(mat(rod((0, -2.4, .35), (0, 1.0, .35), .2), LEATHER), move(PIECES['aquila'][2](), 0, 1.35, .1, size=.62), mat(slab(rect(.95, .3, .06, 0, .1), 0, .75, .05), WAX), mat(cut(slab(rect(1.05, .4, .08, 0, .1), 0, .65, .05), slab(rect(.85, .22, .02, 0, .1), .3, 3, 0)), BRASS), *[mat(drum((0, y, .2), (0, y, .72), .42), BRASS) for y in (-.75, -1.55)])

@piece('column', 'Greek column', W)
def _():
    sh = mat(bump(drum((0, -1.3, .55), (0, 1.0, .55), .72, .6, edge=.03), lambda x, y, z: -.08 * groove((np.arctan2(x, z - .45) * 2.6) % 1 - .5, .3)), STONE)
    vol = mirror(mat(union(cut(slab(circle(.44, .85, 1.12), 0, 1.15, .06), ring((.85, 1.12, 1.2), .25, .08)), ball((.85, 1.12, 1.15), (.13, .13, .12))), STONE))
    return union(sh, vol, mat(union(box((0, 1.42, .6), (1.25, .16, .6), .05), box((0, 1.2, .55), (.85, .22, .55), .05), box((0, -1.42, .6), (.98, .17, .6), .05), box((0, -1.72, .65), (1.2, .18, .65), .05)), STONE))

@piece('temple', 'Temple', W)
def _():
    roof = mat(cut(slab([(-2.0, .75), (0, 1.75), (2.0, .75)], 0, .95, .05), slab([(-1.35, .9), (0, 1.52), (1.35, .9)], .72, 3, .03)), STONE)
    col = [mat(bump(drum((x, -1.1, .55), (x, .5, .55), .25, .22), lambda X, y, z, x=x: -.03 * groove((X - x) % .2 - .1, .08)), STONE) for x in (-1.5, -.75, .75, 1.5)]
    return union(roof, *col, mat(box((0, .62, .45), (1.85, .18, .45), .04), STONE), mat(union(box((0, -1.2, .45), (1.85, .15, .45), .04), box((0, -1.45, .5), (2.05, .15, .5), .04)), STONE), mat(box((0, -.3, .15), (1.7, .9, .15), .02), DARK), mat(blend(.05, ball((0, .05, .5), (.27, .27, .27)), rod((0, -.95, .4), (0, -.2, .45), .27, .2)), BRASS))

@piece('amphora', 'Amphora', W)
def _():
    def b(x, y, z):
        d = blend(.15, ball((0, -.1, .55), (1.0, 1.15, .72)), drum((0, -1.7, .55), (0, -1.0, .55), .42, .5), drum((0, .8, .55), (0, 1.55, .55), .38), drum((0, 1.5, .55), (0, 1.72, .55), .56))(x, y, z)[0]
        band = (np.abs(y - .55) < .1) | (np.abs(y + .62) < .1) | ((np.abs(y) < .3) & (np.abs((x * 2.4) % 1 - .5) + np.abs(y) * 1.4 < .42))
        return d, np.where(band, DARK, FIRE)
    return union(b, mirror(mat(curve([(.35, 1.45, .55), (.95, 1.5, .5), (1.15, .95, .5), (.85, .5, .55)], .2, .2, 6), DARK)))

@piece('lyre', 'Lyre', W)
def _():
    arm = mirror(mat(curve([(.35, -1.3, .45), (1.15, -.75, .45), (.75, .3, .45), (1.1, 1.3, .42), (1.55, 1.55, .4)], .3, .2, 7), BRASS))
    return union(arm, mat(ball((0, -1.25, .45), (.85, .48, .45)), BRASS), mat(rod((-1.15, 1.15, .45), (1.15, 1.15, .45), .22), BRASS), *[mat(rod((x, -1.1, .55), (x, 1.15, .5), .19), BONE) for x in (-.48, 0, .48)])

@piece('ankh', 'Ankh', W)
def _():
    loop = without(oval(.85, 1.05, 0, 1.0), oval(.46, .66, 0, 1.02))
    return mat(wedge(either(loop, shape([(-.18, .1), (-.32, -2.0), (.32, -2.0), (.18, .1)]), fold(shape([(0, .2), (1.2, .38), (1.2, -.3), (0, -.12)]))), .3, .03, .8, .55), BRASS)

@piece('eye-of-horus', 'Eye of Horus', W)
def _():
    brow = stroke([(-1.9, .75), (-.9, 1.25), (.4, 1.2), (1.9, .65)], .21, .19); lid = stroke([(-1.75, .0), (-.8, .62), (.4, .6), (1.3, .1), (2.1, -.05)], .2, .19); low = stroke([(-1.75, .0), (-.6, -.45), (.5, -.35), (1.3, .1)], .2, .19)
    tail = either(stroke([(-.35, -.4), (-.3, -1.0), (-.45, -1.6)], .21, .19), stroke([(.35, -.35), (.75, -1.1), (1.5, -1.45), (1.95, -1.0), (1.55, -.7)], .21, .19))
    return union(mat(slab(either(brow, lid, low, tail), 0, .5, .1), BRASS), mat(ball((-.2, .1, .25), (.42, .42, .35)), GEM), mat(slab(oval(1.3, .45, -.3, .08), 0, .25, .03), BONE))

@piece('pharaoh', "Pharaoh's mask", W)
def _():
    hood = sym([(0, 1.75), (.75, 1.6), (1.15, .95), (1.65, -.75), (1.45, -1.5), (.55, -1.65), (0, -1.65)], 3)
    h = lambda x, y, z: (puff(hood, .45, .35, .7)(x, y, z)[0], np.where((y * 1.0 + np.abs(x) * .35) % .46 < .23, GEM, BRASS))
    face = mat(blend(.08, ball((0, .1, .75), (.75, 1.0, .6)), rod((0, .15, 1.28), (0, -.2, 1.38), .13, .17), ball((0, -.5, 1.18), (.27, .13, .15))), BRASS)
    return union(h, face, mirror(mat(ball((.32, .22, 1.2), (.2, .1, .13)), BONE)), mirror(mat(ball((.32, .22, 1.3), (.1, .1, .07)), DARK)), mirror(mat(curve([(.1, .42, 1.25), (.35, .5, 1.2), (.62, .35, 1.05)], .16, .16, 4), GEM)), mat(bump(rod((0, -.85, 1.0), (0, -1.6, .95), .2, .26), lambda x, y, z: .04 * np.sin(y * 18)), GEM), mat(curve([(0, .95, 1.0), (0, 1.35, 1.15), (0, 1.6, 1.0)], .22, .18, 4), BRASS))

@piece('anubis', 'Jackal-headed god', W)
def _():
    head = blend(.12, ball((-.2, .55, .6), (.62, .52, .5)), rod((-.5, .45, .65), (-1.65, .1, .6), .36, .2), rod((.1, .3, .55), (.45, -.8, .5), .5, .62)); ear = [wedge([(-.35, .8), (-.3, 2.2), (.12, .85)], .35, .1, .8, .6), wedge([(.05, .8), (.4, 2.1), (.5, .65)], .25, .1, .8, .5)]
    col = [mat(curve([(-.35, y, .75), (.25, y - .28, 1.1), (1.05, y + .05, .6)], .22, .22, 5), m) for y, m in ((-.35, BRASS), (-.72, GEM), (-1.1, BRASS))]
    drape = mat(bump(slab(shape([(.2, .75), (.75, .55), (1.25, -.6), (1.3, -1.6), (-.65, -1.6), (-.3, -.6)], 3), 0, .55, .1), lambda x, y, z: .05 * np.sin(y * 14)), GEM)
    return union(drape, mat(union(head, *ear), DARK), *col, mat(ball((-.5, .62, 1.05), (.16, .11, .1)), BRASS), mat(ball((-1.72, .15, .65), (.15, .14, .15)), STONE))

@piece('pyramid', 'Pyramids', W)
def _():
    def p(x, y, w, h, z):
        def f(X, Y, Z):
            d = np.maximum((np.abs(X - x) * h - (y + h - Y) * w) / math.hypot(w, h), y - Y); split = (X - x) - .22 * w * (y + h - Y) / h
            return np.maximum(d, (Z - z - .3 + np.abs(split) * .32 + .05 * groove((Y - y) % .36 - .18, .08)) * .8), BRASS
        return f
    return union(p(-.45, -1.1, 1.65, 2.3, .55), p(1.3, -1.1, 1.0, 1.4, .3), mat(box((0, -1.2, .3), (2.4, .18, .3), .06), BRASS), move(mat(wedge(spike(12, .62, .42), .25, .02, .6, .4), FIRE), 1.5, 1.2))

@piece('mjolnir', "Thunder god's hammer", W)
def _():
    g = sym([(0, -.3), (1.35, -.3), (1.6, -.75), (1.35, -1.25), (.45, -1.4), (0, -1.75)])
    knot = either(put(without(rect(.42, .42, .05), rect(.14, .14)), 0, -.85, 45), bar((-.95, -.8), (-.6, -.8), .1), bar((.95, -.8), (.6, -.8), .1))
    head = paint(mat(slab(g, 0, .85, .12, .1), STEEL), knot, BRASS, .08)
    return union(head, mat(bump(rod((0, -.4, .45), (0, 1.35, .45), .3), lambda x, y, z: .05 * np.sin(y * 13 + x * 5)), LEATHER), mat(ring((0, 1.75, .4), .36, .19), BRASS), mat(drum((0, 1.2, .45), (0, 1.45, .45), .4), BRASS))

@piece('runestone', 'Rune stone', W)
def _():
    g = shape([(-1.1, -1.8), (-1.25, -.2), (-1.0, 1.1), (-.35, 1.75), (.5, 1.65), (1.1, .95), (1.2, -.4), (1.05, -1.8)], 3)
    run = either(*[put(either(*[bar(a, b, 0) for a, b in q]), x, y, 0, .8) for x, y, q in ((-.5, .75, (((0, -.45), (0, .45)), ((0, .45), (.35, .15)), ((0, .1), (.35, -.2)))), (.3, .75, (((-.2, -.45), (-.2, .45)), ((.25, -.45), (.25, .45)), ((-.2, .2), (.25, -.15)))), (-.45, -.25, (((-.15, -.45), (-.15, .45)), ((-.15, .45), (.25, .22)), ((.25, .22), (-.15, .0)), ((-.15, .0), (.25, -.45)))), (.4, -.25, (((-.2, .45), (-.2, -.45)), ((-.2, .1), (.25, .45)), ((-.2, .1), (.25, -.45)))), (-.45, -1.2, (((-.2, -.45), (-.2, .45)), ((-.2, .45), (.25, .0)), ((.25, .0), (.25, -.45)))), (.4, -1.2, (((0, -.45), (0, .45)), ((-.25, .2), (.25, -.2)))))])
    return mat(score(bump(puff(g, .45, .3, .35), lambda x, y, z: .025 * np.sin(x * 9 + y * 3) * np.sin(y * 7 - x * 2)), run, .15, .17), STONE)

@piece('longship', 'Longship', W)
def _():
    hull = shape([(-2.35, .8), (-1.8, -.35), (-.9, -.95), (.9, -.95), (1.8, -.35), (2.35, .8), (1.85, .75), (1.2, -.12), (0, -.35), (-1.2, -.12), (-1.85, .75)], 3)
    sail = lambda x, y, z: (puff(shape([(-1.0, 1.75), (1.0, 1.75), (1.15, .2), (0, .05), (-1.15, .2)]), .4, .3, .4)(x, y, z)[0], np.where((x + .25) % .8 < .4, WAX, BONE))
    return union(mat(score(puff(hull, .5, .3, .3), lambda x, y: (y - .12 * x * x) % .3 - .15, .07, .06), LEATHER), mat(rod((0, -.4, .35), (0, 2.1, .35), .2), LEATHER), sail, *[mat(ball((x, -.36 + .13 * x * x, .82), (.23, .23, .16)), m) for x, m in ((-1.15, BRASS), (-.58, STEEL), (0, BRASS), (.58, STEEL), (1.15, BRASS))], mat(curve([(2.0, .4, .55), (2.25, 1.05, .55), (2.0, 1.45, .55), (1.65, 1.35, .5)], .28, .17, 5), BRASS), mat(curve([(-2.0, .4, .55), (-2.25, 1.05, .55), (-1.95, 1.4, .55), (-1.7, 1.1, .5)], .28, .17, 5), BRASS))

@piece('celtic-cross', 'Celtic cross', W)
def _():
    arm = lambda L: shape([(-.2, 0), (-.4, L), (.4, L), (.2, 0)]); g = either(put(arm(1.55), 0, .55), put(arm(1.25), 0, .55, 90), put(arm(1.25), 0, .55, -90), put(arm(2.6), 0, .55, 180)); hoop = without(circle(1.0, 0, .55), circle(.66, 0, .55))
    c = slab(g, 0, .7, .06); lines = lambda x, y: np.where(grow(g, .16)(x, y) < 0, np.minimum(np.abs((y + .15 * np.sin(x * 9)) % .42 - .21), 9), 9)
    return union(mat(slab(hoop, 0, .52, .06), STONE), mat(score(c, lines, .08, .08), STONE), mat(ball((0, .55, .65), (.27, .27, .22)), STONE), mat(box((0, -2.1, .4), (.85, .22, .45), .06), STONE))

@piece('druid-stones', 'Standing stones', W)
def _():
    r = lambda x, y, z: .03 * np.sin(x * 9 + y * 4) * np.sin(y * 8)
    st = [box((x, -.4, .5), (.33, 1.15, .42), .12) for x in (-1.65, -.6, .6, 1.65)]
    return union(mat(bump(union(*st, move(box((0, 0, 0), (.85, .28, .45), .12), -1.12, .98, .55, turn=2), move(box((0, 0, 0), (.85, .28, .45), .12), 1.12, .95, .55, turn=-3)), r), STONE), mat(bump(ball((0, -1.6, .2), (2.4, .32, .4)), lambda x, y, z: .05 * np.sin(x * 9)), LEAF))

@piece('kabuto', "Samurai's helmet", W)
def _():
    bowl = mat(bump(both(ball((0, .45, .5), (1.05, 1.05, .8)), box((0, 1.4, 0), (3, 1.2, 3))), lambda x, y, z: -.05 * groove((np.arctan2(x, y - .2) * 3.5) % 1 - .5, .15)), DARK)
    neck = [mat(slab(sym([(0, .35 - k * .1), (1.1 + k * .22, .25 - k * .32), (1.35 + k * .24, -.12 - k * .36), (.72, -.1 - k * .3), (0, .1)]), 0, .8 - k * .18, .06), WAX) for k in range(3)]
    mask = mat(blend(.08, ball((0, -.55, .55), (.72, .8, .6)), rod((0, -.15, 1.05), (0, -.45, 1.2), .15, .2)), WAX); mask = cut(mask, slab(sym([(0, -.75), (.42, -.7), (.35, -1.0), (0, -1.05)]), .9, 3, .02), m=DARK)
    horns = mirror(mat(curve([(.12, .7, 1.15), (.8, 1.2, 1.0), (1.05, 1.75, .8), (1.35, 2.2, .6)], .24, .14, 6), BRASS))
    return union(*neck, mat(ball((0, -.1, .55), (.75, .5, .45)), DARK), mask, bowl, mat(curve([(-1.05, .3, .75), (0, .28, 1.4), (1.05, .3, .75)], .2, .2, 6), BRASS), horns, mat(ball((0, .68, 1.28), (.26, .26, .16)), BRASS), mirror(mat(ball((.32, -.02, 1.0), (.17, .1, .08)), BRASS)))

@piece('katana', 'Katana', W)
def _(): return move(katana(), turn=-38)
def katana(m=DARK):
    b = mat(wedge(stroke([(0, 0), (.06, 1.2), (.28, 2.5)], .25, .17, 8), .2, .04, .9, .48), STEEL); hilt = mat(rod((0, 0, .4), (-.08, -1.25, .4), .25), m)
    wrap = [mat(ball((-.02 - .05 * k, -.25 - k * .27, .62), (.13, .13, .08)), BRASS) for k in range(4)]
    return move(union(b, hilt, *wrap, mat(slab(oval(.52, .2), .05, .78, .06), BRASS), mat(ball((-.09, -1.3, .4), (.29, .18, .29)), BRASS)), 0, -.6)

@piece('katanas', 'Crossed katanas', W)
def _(): return union(move(katana(), 0, .1, .15, turn=-45), move(lambda x, y, z, f=katana(WAX): f(-x, y, z), 0, .1, 0, turn=45))

@piece('torii', 'Shrine gate', W)
def _():
    top = shape([(-2.15, 1.65), (-1.0, 1.4), (1.0, 1.4), (2.15, 1.65), (2.0, 1.15), (1.0, .98), (-1.0, .98), (-2.0, 1.15)])
    return union(mat(slab(top, 0, .75, .06), DARK), mat(box((0, .92, .32), (1.75, .16, .32), .04), WAX), mat(box((0, .1, .3), (1.6, .2, .3), .04), WAX), mirror(mat(rod((1.05, .9, .35), (1.3, -1.6, .35), .24, .3), WAX)), mat(box((0, .5, .45), (.22, .36, .12), .03), BRASS), mirror(mat(drum((1.3, -1.8, .35), (1.3, -1.4, .35), .42), STONE)))

@piece('oni-mask', 'Demon mask', W)
def _():
    face = blend(.12, ball((0, 0, .45), (1.15, 1.35, .7)), mirror(ball((.6, -.25, .8), (.38, .32, .35))), rod((0, .2, 1.05), (0, -.15, 1.2), .15, .26), mirror(rod((.2, .5, 1.08), (.8, .82, .8), .2, .15)))
    face = cut(mat(face, WAX), slab(sym([(0, -.55), (.5, -.5), (.75, -.72), (.45, -1.02), (0, -1.0)]), .7, 3, .03), m=DARK)
    teeth = [mat(rod((x, y0, 1.0), (x, y1, 1.08), .17, .08), BONE) for x, y0, y1 in ((-.5, -1.0, -.5), (.5, -1.0, -.5))] + [mat(box((x, -.62, .95), (.12, .12, .12), .04), BONE) for x in (-.25, 0, .25)]
    return union(face, *teeth, mirror(mat(curve([(.6, 1.0, .65), (.95, 1.45, .65), (.9, 2.1, .55)], .3, .1, 6), BONE)), mirror(mat(ball((.42, .28, 1.05), (.23, .14, .13)), BRASS)), mirror(mat(ball((.4, .27, 1.16), (.09, .09, .06)), DARK)))

@piece('shuriken', 'Throwing star', W)
def _(): return mat(wedge(without(fan(shape([(-.42, -.1), (-.55, .55), (.1, 1.9), (.42, .3), (.42, -.1)]), 4), circle(.3)), .2, .03, .75, .55), STEEL)

@piece('folding-fan', 'Folding fan', W)
def _():
    def f(x, y, z):
        a = np.arctan2(x, y + 1.3); r = np.hypot(x, y + 1.3); d = np.maximum(np.maximum(r - 2.7, .95 - r), (np.abs(a) - 1.15) * r)
        return np.maximum(d, (z - .42 - .08 * np.cos(a * 30)) * .6), np.where((r > 2.4) | (np.hypot(x, y - .55) < .52), WAX, PAPER)
    ribs = [mat(rod((0, -1.3, .3), (1.1 * math.sin(a), -1.3 + 1.1 * math.cos(a), .32), .19), LEATHER) for a in (-1.05, -.52, 0, .52, 1.05)]
    return union(f, *ribs, mat(ball((0, -1.3, .4), .27), BRASS))

@piece('yin-yang', 'Yin and yang', W)
def _():
    dark = lambda x, y: np.where((x > 0) & (np.hypot(x, y - .8) > .8) | (np.hypot(x, y + .8) < .8), -1.0, 1.0)
    dk = lambda x, y: np.where(np.hypot(x, y - .8) < .24, -1.0, np.where(np.hypot(x, y + .8) < .24, 1.0, dark(x, y)))
    seam = lambda x, y: np.minimum(np.where(x < 0, 9, np.abs(np.hypot(x, y - .8) - .8)), np.where(x > 0, 9, np.abs(np.hypot(x, y + .8) - .8)))
    return union(score(paint(mat(puff(circle(1.62), .4, .25, .5), BONE), dk, DARK), seam, .09, .1), mat(cut(slab(circle(1.75), 0, .5, .1), slab(circle(1.5), -1, 3, 0)), BRASS))

@piece('moai', 'Stone head', W)
def _():
    f = blend(.12, box((0, .15, .5), (.85, 1.55, .5), .3), box((0, .72, .95), (.82, .22, .28), .15), rod((0, .6, 1.1), (0, -.35, 1.3), .2, .34), box((0, -.85, .9), (.52, .1, .25), .08), box((0, -1.35, .85), (.55, .28, .3), .15), mirror(box((.98, .1, .45), (.14, .75, .3), .08)))
    f = cut(mat(bump(f, lambda x, y, z: .025 * np.sin(x * 7 + y * 3) * np.sin(y * 9)), STONE), mirror(ball((.45, .3, 1.1), (.27, .2, .25)))); return f

@piece('totem', 'Totem pole', W)
def _():
    def face(y, m, beak): return union(mat(drum((0, y - .62, .5), (0, y + .62, .5), .72, edge=.08), m), mirror(mat(ball((.3, y + .18, 1.12), (.25, .22, .15)), BONE)), mirror(mat(ball((.28, y + .18, 1.24), (.11, .11, .07)), DARK)), mat(rod((0, y, 1.15), (0, y - .15, 1.45), .2, .12), BRASS) if beak else mat(box((0, y - .3, 1.12), (.45, .13, .12), .05), BONE))
    return union(face(1.3, WAX, True), face(0, LEAF, False), face(-1.3, GEM, False), mat(mirror(blend(.04, *[rod((.4, 1.55 - .3 * k, .45), (1.9 - .25 * k, 1.75 - .36 * k, .4), .24, .19) for k in range(3)])), BRASS), mat(box((0, -2.05, .5), (.9, .18, .5), .05), LEATHER))

@piece('aztec-sun', 'Sun stone', W)
def _():
    base = mat(slab(circle(1.8), 0, .42, .06), STONE); outer = mat(slab(fan(shape([(-.24, -.1), (-.24, .1), (0, .38), (.24, .1), (.24, -.1)]), 12, 1.32), .2, .62, .05), STONE)
    r2 = mat(cut(slab(circle(1.18), 0, .72, .05), slab(circle(.92), .5, 3, .03)), STONE); f = mat(blend(.08, ball((0, 0, .55), (.72, .75, .4)), rod((0, .12, .9), (0, -.1, .98), .12, .17)), BRASS)
    f = cut(f, mirror(ball((.3, .18, .95), (.17, .11, .15))), slab(rect(.27, .1, .04, 0, -.35), .7, 3, 0), m=DARK); return union(base, outer, r2, f)

@piece('war-drum', 'War drum', W)
def _():
    sh = lambda x, y, z: ((np.hypot(x, z - .3) - (1.0 + .18 * (1 - y * y))) * .85, 0)
    b = both(sh, box((0, 0, .5), (3, .95, 3), .04)); rope = lambda x, y: np.abs(((x * 1.6 + .5) % 1) - .5) * 1.25 - np.abs(((y + .95) / 1.9)) * .62
    return union(paint(mat(b, WAX), lambda x, y: np.abs(rope(x, y)) - .1, PAPER, .07), *[mat(drum((0, y - .14, .3), (0, y + .14, .3), 1.15), BRASS) for y in (-1.0, 1.0)], mat(ball((0, 1.18, .32), (1.02, .16, .95)), BONE), *[move(mat(union(rod((0, -.95, 0), (0, .6, 0), .19), ball((0, .75, 0), .3)), LEATHER), .5 * s, 1.55, .85, turn=-62 * s) for s in (-1, 1)])

@piece('sphinx', 'Sphinx', W)
def _():
    from kit import PIECES
    b = blend(.1, box((.35, -.75, .5), (1.45, .5, .5), .25), box((-1.0, -1.1, .65), (1.0, .2, .3), .12), ball((1.35, -.65, .6), (.6, .62, .55)))
    return union(mat(b, BRASS), move(PIECES['pharaoh'][2](), -.85, .55, .3, size=.62), mat(box((0, -1.42, .35), (2.1, .17, .5), .05), STONE), mat(curve([(1.85, -.9, .5), (2.15, -.4, .45), (1.8, .1, .4)], .18, .16, 5), BRASS))
