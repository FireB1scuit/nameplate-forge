"""Flourishes, frames, blank badges and simple signs."""
from sdf import *
from kit import piece, wings_of
from grim import leaves, rivet
B, E = 'Badges and frames', 'Flourishes'
heart = either(circle(.78, .72, .5), circle(.78, -.72, .5), shape([(-1.32, .0), (0, -1.65), (1.32, .0), (.6, .75), (0, .55), (-.6, .75)]))
fleur = sym([(0, 1.9), (.42, 1.05), (.3, .2), (.5, -.05), (.75, .35), (.65, .85), (1.1, 1.05), (1.55, .6), (1.4, -.1), (.85, -.4), (.35, -.45), (.45, -.95), (.75, -1.35), (.3, -1.45), (0, -1.75)], 3)

@piece('fleur-de-lis', 'Fleur-de-lis', E)
def _(): return union(mat(puff(fleur, .3, .3, .35), BRASS), mat(box((0, -.42, .5), (.62, .17, .3), .1), BRASS))
@piece('fleur-shield', 'Lily shield', B)
def _():
    g = shield(); return union(mat(cut(slab(g, 0, .55, .1), slab(grow(g, -.34), .3, 3, .02)), BRASS), mat(slab(grow(g, -.28), 0, .36, .02, .1), GEM), move(mat(puff(fleur, .3, .25, .3), BRASS), 0, .12, .2, size=.56))
def shield(): return sym([(0, 1.75), (1.3, 1.6), (1.3, .3), (.95, -.75), (0, -1.75)])

def framed(g, w=.24, inner=PAPER, edge=BRASS, z=.55): return union(mat(cut(slab(g, 0, z, .1), slab(grow(g, -w), z - .22, 3, .02)), edge), mat(slab(grow(g, -w + .05), 0, z - .2, .02), inner))
@piece('shield-blank', 'Blank shield', B)
def _(): return framed(shield(), .36, WAX)
@piece('shield-round-blank', 'Blank round badge', B)
def _(): return union(framed(circle(1.7), .34, GEM), *[rivet(1.56 * math.sin(a), 1.56 * math.cos(a), .52, .12, STEEL) for a in np.radians(range(0, 360, 45))])
@piece('shield-swiss', 'Blank jousting shield', B)
def _(): return framed(sym([(0, 1.35), (.7, 1.5), (1.35, 1.75), (1.55, 1.05), (1.35, .1), (.95, -.95), (0, -1.75)], 3), .36, LEAF)
@piece('plaque-oval', 'Blank oval plaque', B)
def _(): return framed(oval(1.3, 1.75), .34, PAPER)
@piece('cartouche', 'Scrolled cartouche', B)
def _():
    g = oval(1.25, 1.0); return union(framed(g, .32, PAPER), *[mirror(mat(curve([(.35, s, .4), (1.2, s * 1.35, .42), (1.75, s * .85, .42), (1.45, s * .42, .42), (1.3, s * .75, .42)], .22, .18, 6), BRASS)) for s in (-1, 1)], *[mat(ball((0, s * 1.15, .45), (.35, .28, .32)), BRASS) for s in (-1, 1)])
@piece('ribbon', 'Ribbon banner', B)
def _():
    f = lambda x: .16 * np.cos(x * 1.1); mid = lambda x, y, z: slab(rect(1.6, .46, .03), .15, .62, .05)(x, y - f(x), z)
    end = mirror(mat(slab(shape([(1.25, .05), (2.4, -.12), (2.1, -.55), (2.4, -.98), (1.25, -.8)]), 0, .4, .05), WAX)); return union(end, mat(mid, WAX))
@piece('ribbon-award', 'Prize rosette', B)
def _():
    r = lambda x, y, z: .06 * np.cos(np.arctan2(x, y - .45) * 20)
    return union(mirror(mat(slab([(.05, 0), (.75, -.1), (1.05, -1.75), (.62, -1.5), (.3, -1.85)], 0, .38, .05), GEM)), mat(bump(slab(lambda x, y: np.hypot(x, y - .45) - 1.3 - .07 * np.cos(np.arctan2(x, y - .45) * 20), 0, .5, .1), r), GEM), mat(slab(circle(.85, 0, .45), 0, .72, .06), BRASS), mat(slab(circle(.64, 0, .45), 0, .8, .05), BONE))
@piece('scroll-frame', 'Blank parchment', B)
def _(): return union(mat(slab(rect(1.35, 1.1, .03), 0, .4, .04), PAPER), *[mat(rod((-1.55, y, .42), (1.55, y, .42), .34), PAPER) for y in (-1.25, 1.25)], *[mat(ball((x, y, .42), (.26, .26, .26)), LEATHER) for x in (-1.7, 1.7) for y in (-1.25, 1.25)])
@piece('laurel-frame', 'Laurel and blank disc', B)
def _(): return union(leaves(1.72, 7, 16, 155, BRASS, .9), mat(slab(circle(1.1), 0, .5, .1), GEM), mat(cut(slab(circle(1.2), 0, .6, .08), slab(circle(.98), -1, 3, 0)), BRASS))
@piece('hexagon', 'Blank hexagon', B)
def _(): return framed(lambda x, y: np.maximum(np.abs(x) * .866 + np.abs(y) * .5, np.abs(y)) - 1.45, .36, DARK, STEEL)
@piece('star-badge', 'Star badge', B)
def _(): return union(mat(wedge(spike(8, 1.8, 1.05), .25, .02, .5, .5), BRASS), mat(cut(slab(circle(1.0), 0, .75, .08), slab(circle(.66), .5, 3, .03)), BRASS), mat(slab(circle(.75), 0, .56, .02), WAX))

@piece('flourish', 'Curling flourish', E)
def _(): return mat(union(curve([(-2.2, -.35, .3), (-1.1, .35, .35), (.1, .1, .4), (1.1, -.45, .38), (1.85, .1, .36), (1.45, .75, .34), (.95, .45, .32), (1.25, .15, .3)], .19, .21, 6), curve([(-.4, .28, .35), (-.55, -.35, .35), (-1.15, -.55, .33), (-1.35, -.1, .3)], .2, .17, 5), ball((1.3, .3, .36), .27), ball((-1.3, -.12, .35), .25), *[ball((x, y, .35), (.27, .19, .2)) for x, y in ((-1.75, .22), (.35, .38))]), BRASS)
@piece('flourish-pair', 'Mirrored flourish', E)
def _(): return union(mirror(mat(curve([(.2, -.1, .38), (.9, .65, .36), (1.8, .45, .34), (1.95, -.3, .34), (1.35, -.55, .32), (1.2, -.05, .3), (1.5, .05, .3)], .24, .18, 7), BRASS)), mirror(mat(curve([(.15, -.2, .36), (.65, -.7, .33), (.95, -1.1, .3)], .22, .16, 4), BRASS)), mat(wedge([(0, .75), (.38, 0), (0, -.95), (-.38, 0)], .35, .05, .7, .7), WAX))
@piece('corner-scroll', 'Corner scroll', E)
def _():
    c = curve([(-1.5, 1.5, .36), (.0, 1.45, .36), (.95, 1.0, .36), (.95, .3, .34), (.35, .25, .32), (.35, .7, .3)], .24, .18, 7); swap = lambda f: lambda x, y, z: f(-y, -x, z)
    return union(mat(union(c, swap(c)), BRASS), mat(ball((-1.45, 1.45, .4), (.42, .42, .38)), BRASS), mat(puff(put(sym([(0, 1.2), (.32, .55), (0, -.1)], 3), -1.0, 1.0, 225 - 360), .35, .2, .25), BRASS), mat(ball((.38, .55, .36), .24), BRASS), mat(ball((-.55, -.38, .36), .24), BRASS))
@piece('vine', 'Leafy vine', E)
def _():
    f = lambda x: .38 * math.sin(x * 2.1); st = curve([(x, f(x), .3) for x in np.linspace(-2.4, 2.4, 13)], .19, .19, 3)
    lf = lambda x, s: move(mat(score(puff(sym([(0, 1.0), (.33, .45), (0, -.1)], 3), .3, .22, .3), lambda a, b: a, .1, .08), LEAF), x, f(x), .05, turn=-25 if s > 0 else 205)
    return union(mat(st, LEATHER), *[lf(x, s) for x, s in ((-1.9, 1), (-1.15, -1), (-.4, 1), (.4, -1), (1.1, 1), (1.85, -1))])
@piece('branch', 'Laurel branch', E)
def _():
    f = lambda t: (-2.1 + 4.2 * t, -.45 + .75 * math.sin(t * 2.2)); st = curve([(*f(t), .28) for t in np.linspace(0, 1, 7)], .19, .16, 4); leaf = lambda t, s: move(mat(bump(ball((0, .45, .32), (.25, .55, .2)), lambda x, y, z: -.05 * groove(x, .08)), LEAF), *f(t), 0, turn=-90 + 18 * (1 - 2 * t) + s * 42)
    return union(mat(st, LEAF), *[leaf(t, s) for t in (.12, .3, .48, .66, .84) for s in (-1, 1)], leaf(.97, 0))
@piece('wings-pair', 'Pair of wings', E)
def _(): return union(wings_of(5, 2.1, .32, BONE, .35), mat(ball((0, .15, .45), (.32, .62, .4)), BRASS))
@piece('wing-left', 'Left wing', E)
def _(): return onewing(-1)
@piece('wing-right', 'Right wing', E)
def _(): return onewing(1)
def onewing(s):
    w = wings_of(5, 2.2, .34, BONE, .45); return lambda x, y, z: both(lambda a, b, c: w(np.maximum(a, 0), b, c), lambda a, b, c: (-a - .1, 0))(x * s + 1.2, y, z)
@piece('compass-rose', 'Compass rose', E)
def _():
    def half(R, r, z):
        def f(x, y, Z):
            w = math.pi / 2; a = np.arctan2(x, y); k = np.round(a / w) * w; X, Y = x * np.cos(k) - y * np.sin(k), x * np.sin(k) + y * np.cos(k)
            d = (np.abs(X) * R + Y * r - R * r) / math.hypot(R, r); return np.maximum(d, (Z - z - .3 * np.minimum(1, np.maximum(-d, 0) / .3)) * .6), np.where(X > 0, WAX, BONE)
        return f
    return union(mat(cut(slab(circle(1.35), 0, .4, .06), slab(circle(1.05), -1, 3, 0)), BRASS), move(half(1.5, .42, .3), turn=45), half(2.15, .5, .48), mat(ball((0, 0, .75), (.26, .26, .2)), BRASS))
@piece('celtic-knot', 'Celtic knot', E)
def _():
    def f(x, y, z):
        d = np.full(np.shape(x), 9.0); T = np.linspace(0, 2 * math.pi, 181)
        for a, b in zip(T[:-1], T[1:]):
            p = lambda t: (.62 * (math.sin(t) + 2 * math.sin(2 * t)), .62 * (math.cos(t) - 2 * math.cos(2 * t)) + .25, .5 - .2 * math.sin(3 * t)); d = np.minimum(d, rod(p(a), p(b), .24)(x, y, z)[0])
        return d, 0
    return mat(f, LEAF)
@piece('endless-knot', 'Woven knot', E)
def _():
    g = lambda x, y, z: (np.minimum(*[_strand(x, y, z, s) for s in (0, 1)]), 0); return mat(g, BRASS)
def _strand(x, y, z, s):
    d = np.full(np.shape(x), 9.0); n = 64
    pts = [((1.62 * math.cos(t), .78 * math.sin(t)) if s else (.78 * math.cos(t), 1.62 * math.sin(t))) for t in np.linspace(0, 2 * math.pi, n + 1)]
    for k in range(n):
        t = 2 * math.pi * k / n; h = .42 + (.17 if s else -.17) * math.sin(2 * t); d = np.minimum(d, rod((*pts[k], h), (*pts[k + 1], h), .25)(x, y, z)[0])
    return d
@piece('triskele', 'Triple spiral', E)
def _():
    sp = [[(math.sin(a) * .95 + r * math.cos(t - a), math.cos(a) * .95 + r * math.sin(t - a), .36) for r, t in [(.78 - .085 * k, k * .75 - 1.2) for k in range(9)]] for a in np.radians([0, 120, 240])]
    return union(*[mat(curve(p, .2, .18, 3), STONE) for p in sp], *[mat(curve([(0, 0, .4), p[0]], .22, .2, 2), STONE) for p in sp], mat(ball((0, 0, .4), .32), STONE))
@piece('infinity', 'Infinity sign', E)
def _():
    p = [(1.8 * math.cos(t) / (1 + math.sin(t) ** 2), 2.1 * math.sin(t) * math.cos(t) / (1 + math.sin(t) ** 2), .4 + .12 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 33)]; return mat(curve(p, .27, .27, 2), STEEL)
@piece('star-five', 'Five-pointed star', E)
def _(): return mat(wedge(spike(5, 1.75, .7), .25, .02, .55, .9), BRASS)
@piece('star-four', 'Guiding star', E)
def _(): return union(mat(wedge(spike(4, 1.95, .48), .3, .02, .7, .8), BRASS), mat(wedge(spike(4, 1.1, .35, 45), .25, .02, .7, .5), BRASS))
@piece('star-eight', 'Eight-pointed star', E)
def _(): return union(mat(wedge(spike(8, 1.8, .85), .25, .02, .55, .75), STEEL), mat(ball((0, 0, .6), (.38, .38, .32)), GEM))
@piece('sunburst', 'Sunburst', E)
def _(): return union(mat(wedge(either(shape(spike(12, 1.85, .75)), shape(spike(12, 1.35, .75, 15))), .22, .02, .5, .5), BRASS), mat(ball((0, 0, .4), (.72, .72, .42)), FIRE))
@piece('maltese-cross', 'Eight-pointed cross', E)
def _(): return mat(wedge(fan(shape([(-.08, 0), (-.85, 1.75), (0, 1.35), (.85, 1.75), (.08, 0)]), 4), .28, .02, .6, .65), BONE)
@piece('ornate-cross', 'Ornate cross', E)
def _():
    arm = either(bar((0, 0), (0, 1.2), .24), circle(.28, .28, 1.3), circle(.28, -.28, 1.3), circle(.3, 0, 1.6)); g = either(arm, put(arm, 0, 0, 90), put(arm, 0, 0, -90), bar((0, 0), (0, -2.1), .24), circle(.28, .28, -2.2), circle(.28, -.28, -2.2), circle(.3, 0, -2.5))
    return move(union(mat(puff(g, .3, .22, .25), BRASS), mat(ball((0, 0, .5), (.36, .36, .28)), WAX)), 0, .45, size=.9)
@piece('heart-winged', 'Winged heart', E)
def _(): return union(move(wings_of(4, 1.9, .32, BONE, .2), 0, .2), move(mat(puff(heart, .75, .55, .9), WAX), 0, .05, size=.72))
@piece('crossed-keys', 'Crossed keys', E)
def _():
    from kit import PIECES
    k = PIECES['key-ornate'][2](); return union(move(k, 0, 0, .2, turn=-42), move(lambda x, y, z: (k(-x, y, z)[0], np.where(k(-x, y, z)[1] == BRASS, STEEL, k(-x, y, z)[1])), 0, 0, 0, turn=42))

def cut_gem(g, m, table=.95): return mat(wedge(g, .35, .03, .95, table), m)
@piece('gem-round', 'Round gem', E)
def _():
    n = lambda k, r, o=0: shape([(r * math.sin(a), r * math.cos(a)) for a in np.radians(np.arange(0, 360, 360 / k) + o)]); return union(cut_gem(n(8, 1.35, 22.5), GEM), mat(cut(slab(circle(1.55), 0, .5, .1), slab(circle(1.2), -1, 3, 0)), BRASS), *[move(mat(ball((0, 1.4, .5), (.2, .24, .24)), BRASS), turn=t) for t in range(45, 405, 90)])
@piece('gem-square', 'Square gem', E)
def _():
    g = lambda x, y: np.maximum(np.maximum(np.abs(x) - 1.1, np.abs(y) - 1.35), (np.abs(x) + np.abs(y) - 1.95) * .7071); return union(cut_gem(g, LEAF), mat(cut(slab(grow(g, .2), 0, .5, .08), slab(grow(g, -.1), -1, 3, 0)), BRASS))
@piece('gem-diamond', 'Cut diamond', E)
def _():
    g = shape([(-1.0, 1.0), (1.0, 1.0), (1.75, .25), (0, -1.6), (-1.75, .25)])
    def f(x, y, z):
        top = .55 + .35 * np.where(y > .25, (1.0 - y) / .75, 1) * 1.0 - .16 * np.abs(((np.abs(x) * 1.15 + np.maximum(0, .25 - y) * .3) % .9) - .45) - .28 * np.maximum(0, .25 - y) / 1.85
        return np.maximum(g(x, y), (z - top) * .7), 0
    return score(mat(f, GEM), either(bar((-1.75, .25), (1.75, .25), 0), bar((-.55, .25), (0, -1.6), 0), bar((.55, .25), (0, -1.6), 0), bar((-.55, .25), (0, 1.0), 0), bar((.55, .25), (0, 1.0), 0)), .09, .07)
@piece('gem-tear', 'Teardrop gem', E)
def _():
    g = sym([(0, 1.75), (.55, .6), (1.05, -.45), (.7, -1.25), (0, -1.5)], 3); return union(mat(puff(g, .35, .55, .8), WAX), mat(cut(slab(grow(g, .22), 0, .5, .1), slab(grow(g, -.08), -1, 3, 0)), BRASS), mat(ball((0, 2.05, .35), .26), BRASS))
@piece('arrowhead', 'Arrowhead', E)
def _(): return mat(bump(wedge(sym([(0, 1.9), (.75, .1), (.85, -.95), (.35, -.95), (.42, -1.5), (0, -1.35)], 0), .2, .05, .5, .65), lambda x, y, z: .04 * np.sin(y * 7 + np.abs(x) * 6) * np.sin(x * 8)), STONE)
