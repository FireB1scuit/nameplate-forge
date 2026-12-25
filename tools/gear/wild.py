"""Animals and monsters, mostly heads seen from the front."""
from sdf import *
from kit import piece, wings_of
A, M = 'Animals', 'Monsters'

def eye(x, y, z, r=.15, m=DARK, turn=0, sq=.75): return mirror(mat(move(ball((0, 0, 0), (r, r * sq, r)), x, y, z, turn=turn), m))
def fluff(f, amt=.07, k=5.0): return bump(f, lambda x, y, z: amt * np.sin(k * x + 1.3 * np.sin(y * 3)) * np.sin(y * k * .8 + x * 1.7))
def strands(cx, cy, n, amt=.09):
    """Grooves running out from a point, for manes and feathers."""
    return lambda x, y, z: amt * np.cos(np.arctan2(x - cx, y - cy) * n) * step(.5, 1.1, np.hypot(x - cx, y - cy))

@piece('lion', 'Lion head', A)
def _():
    tuft = lambda R, w, L: fan(either(put(oval(w, L), 0, L * .55)), 12, R)
    mane = mat(bump(puff(soft(.12, circle(1.35), fan(oval(.34, .62), 14, 1.45), fan(oval(.3, .5), 14, 1.2, 12.8)), .28, .5, .7), strands(0, 0, 28, .06)), LEATHER)
    face = blend(.2, ball((0, .15, .6), (.95, 1.0, .6)), mirror(ball((.42, .42, 1.02), (.4, .24, .24))), rod((0, .5, 1.1), (0, -.3, 1.3), .24, .27), mirror(ball((.27, -.52, 1.12), (.38, .32, .36))), ball((0, -.92, .85), (.38, .26, .35)))
    ears = mirror(cut(ball((.92, 1.02, .75), (.34, .36, .28)), ball((.9, .98, 1.02), (.18, .2, .2)), k=.06))
    return union(mane, mat(union(face, ears), BRASS), eye(.4, .2, 1.12, .17, DARK, -14), mat(blend(.05, ball((0, -.22, 1.46), (.26, .15, .16)), rod((0, -.3, 1.42), (0, -.62, 1.4), .06)), DARK))

@piece('wolf', 'Wolf head', A)
def _():
    head = blend(.25, ball((0, .3, .55), (1.05, .85, .6)), mirror(ball((.75, -.15, .5), (.62, .7, .42))), rod((0, .1, .95), (0, -.95, 1.15), .42, .28), ball((0, -1.25, .7), (.36, .3, .42)))
    head = blend(.1, head, mirror(rod((.12, .45, 1.1), (.62, .62, .98), .16, .12)))
    ears = mirror(cut(wedge([(.35, .8), (.62, 2.05), (1.15, .55)], .3, .1, .9, .75), wedge([(.55, .95), (.66, 1.6), (.92, .8)], .48, 0, 0), m=DARK))
    ruff = mirror(union(*[rod((.95, .1 - i * .42, .4), (1.55 - i * .22, -.35 - i * .5, .3), .3, .1) for i in range(3)]))
    return union(mat(fluff(blend(.08, head, ruff), .035, 6), FUR), mat(ears, FUR), eye(.42, .22, 1.1, .17, BRASS, 28, .5), mat(ball((0, -.92, 1.38), (.23, .17, .16)), DARK), mirror(mat(rod((.2, -1.12, 1.05), (.22, -1.42, 1.05), .13, .06), BONE)))

@piece('wolf-howling', 'Howling wolf', A)
def _():
    g = shape([(-1.6, -2.1), (-1.25, -.7), (-.7, .35), (-.75, .95), (-.35, 1.0), (-.1, 1.45), (.25, 1.35), (1.0, 2.35), (1.35, 2.2), (1.15, 1.7), (1.4, 1.75), (1.0, 1.0), (.95, .3), (1.15, -.6), (1.0, -1.4), (1.5, -2.1), (.4, -1.8), (-.4, -2.3), (-.9, -1.8)])
    return union(mat(bump(puff(g, .35, .55, .6), lambda x, y, z: .05 * np.sin(x * 6 + 2 * np.sin(y * 2)) * step(.9, .3, y)), FUR), mat(ball((.42, 1.42, .78), (.15, .1, .12)), BRASS), mat(ball((1.2, 2.3, .55), (.17, .15, .18)), DARK))

@piece('bear', 'Bear head', A)
def _():
    head = blend(.25, ball((0, .1, .6), (1.4, 1.2, .72)), mirror(ball((.9, -.35, .5), (.6, .6, .5))), ball((0, -.5, 1.12), (.6, .52, .5)), rod((0, .3, 1.15), (0, -.2, 1.3), .3, .3))
    ears = mirror(cut(ball((1.08, 1.12, .5), (.46, .46, .36)), ball((1.05, 1.08, .85), (.24, .24, .2)), k=.08))
    mouth = lambda x, y, z: -.1 * groove(y + .92 - .18 * np.abs(x), .1) * (np.abs(x) < .45) - .08 * groove(x, .07) * (y < -.4) * (y > -.9)
    return union(mat(fluff(bump(union(head, ears), mouth), .03, 6), LEATHER), eye(.5, .28, 1.2, .16), mat(ball((0, -.22, 1.6), (.32, .22, .2)), DARK))

@piece('stag', 'Stag head', A)
def _():
    head = blend(.2, ball((0, -.35, .55), (.62, .72, .55)), rod((0, -.5, .75), (0, -1.65, .85), .42, .33), mirror(ball((.33, -.2, .85), (.22, .18, .2))))
    ears = mirror(ball((0, 0, 0), (.2, .5, .16))); ear = mirror(move(ball((0, 0, 0), (.22, .52, .18)), .95, -.02, .4, turn=-68))
    a = [((.3, .3), (.75, .95)), ((.75, .95), (1.55, 1.3)), ((1.55, 1.3), (1.75, 2.3)), ((.75, .95), (.62, 1.75)), ((1.2, 1.15), (1.18, 2.05)), ((1.55, 1.3), (2.2, 1.75))]
    horn = mirror(blend(.1, *[rod((*p, .5), (*q, .42), .24, .17) for p, q in a]))
    return union(mat(union(head, ear), LEATHER), mat(horn, BONE), eye(.42, -.42, .92, .14), mat(ball((0, -1.82, 1.0), (.27, .17, .2)), DARK))

@piece('ram', 'Ram head', A)
def _():
    head = blend(.2, ball((0, .35, .6), (.72, .75, .6)), rod((0, .1, .8), (0, -1.35, .85), .52, .34))
    c = [(.35, .85, .75), (1.0, 1.35, .75), (1.75, 1.0, .65), (1.95, .2, .6), (1.55, -.5, .7), (1.0, -.45, .85), (.95, .05, .95)]
    horn = mirror(bump(curve(c, .44, .17, 8), lambda x, y, z: .05 * np.sin(np.arctan2(y - .35, x - 1.2) * 13)))
    return union(mat(fluff(head, .03, 7), BONE), mat(horn, BRASS), eye(.5, .25, 1.0, .15), mirror(mat(ball((.14, -1.45, 1.13), (.1, .08, .1)), DARK)))

@piece('bull', 'Bull head', A)
def _():
    head = blend(.2, ball((0, .35, .6), (.9, .75, .6)), rod((0, .1, .75), (0, -1.15, .85), .6, .5), mirror(ball((.45, .45, .95), (.3, .2, .22))))
    horn = mirror(curve([(.55, .85, .5), (1.35, .95, .5), (1.95, 1.4, .5), (1.95, 2.15, .4)], .34, .13, 6)); ear = mirror(move(ball((0, 0, 0), (.22, .48, .18)), 1.15, .35, .4, turn=-80))
    return union(mat(union(head, ear), LEATHER), mat(horn, BONE), eye(.52, .22, 1.08, .15, DARK, 18), mirror(mat(ball((.27, -1.18, 1.27), (.13, .1, .1)), DARK)), mat(cut(ring((0, -1.62, .95), .33, .14), box((0, -1.1, .9), (1, .22, 1))), BRASS))

@piece('boar', 'Boar head', A)
def _():
    head = blend(.25, ball((0, .3, .6), (1.1, .95, .65)), rod((0, .1, .85), (0, -.85, 1.05), .7, .52)); bristle = union(*[rod((x, .9, .55), (x * 1.5, 1.75 - abs(x) * .3, .45), .26, .1) for x in (-.6, -.2, .2, .6)])
    ear = mirror(wedge([(.7, .75), (1.5, 1.55), (1.35, .45)], .3, .1, .8, .6)); tusk = mirror(curve([(.6, -.95, .95), (.95, -.9, 1.05), (1.12, -.35, 1.05), (1.0, .05, .95)], .22, .09, 6))
    snout = mat(cut(drum((0, -.85, 1.1), (0, -1.05, 1.62), .48, edge=.1), mirror(ball((.18, -1.0, 1.66), (.1, .15, .14))), m=DARK), LEATHER)
    return union(mat(fluff(blend(.08, head, bristle), .04, 6), FUR), mat(ear, FUR), snout, mat(tusk, BONE), eye(.52, .3, 1.15, .14, DARK, 15))

@piece('horse', 'Horse head', A)
def _():
    g = shape([(-1.15, -1.9), (-1.05, -.6), (-.65, .55), (-.2, 1.25), (-.15, 1.95), (.2, 1.5), (.55, 1.15), (.95, .45), (1.6, -.45), (1.55, -.85), (1.15, -1.0), (.65, -.6), (.3, -.35), (.35, -.95), (.75, -1.9)], 3)
    mane = [mat(rod((-.35 - i * .22, 1.35 - i * .62, .75), (-1.05 - i * .16, .75 - i * .62, .5), .3, .13), LEATHER) for i in range(5)]
    b = mat(score(puff(g, .35, .6, .65), stroke([(.35, .75), (.2, .1), (.4, -.4)], .02), .12, .06), BONE)
    return union(b, *mane, mat(ball((.48, .72, .95), (.15, .13, .12)), DARK), mat(ball((1.38, -.6, .8), (.11, .1, .12)), DARK))

@piece('eagle-head', 'Eagle head', A)
def _():
    g = shape([(-1.35, -1.5), (-1.2, -.2), (-.75, .85), (0, 1.3), (.75, 1.1), (1.1, .55), (.8, -.1), (.55, -.6), (.75, -1.35), (.25, -1.1), (.05, -1.75), (-.35, -1.25), (-.75, -1.85)], 3)
    f = mat(bump(puff(g, .35, .55, .7), lambda x, y, z: .07 * np.maximum(0, np.sin((y + x * .5) * 7)) * step(.5, .0, y) + .04 * np.sin((x - y) * 8) * step(.6, .1, y)), BONE)
    beak = mat(score(puff(shape([(.7, 1.0), (1.35, 1.0), (1.95, .55), (2.0, -.25), (1.65, -.05), (1.35, .12), (.85, .1)], 3), .35, .5, .45), stroke([(.8, .3), (1.3, .35), (1.75, .15)], .02), .1, .07), BRASS)
    return union(f, beak, mat(ball((.55, .62, .92), (.2, .15, .14)), DARK), mat(rod((.2, .92, .9), (.95, .82, .95), .13, .1), BONE))

@piece('eagle-soaring', 'Soaring eagle', A)
def _():
    wing = wings_of(5, 2.6, .34, LEATHER)
    body = mat(blend(.1, ball((0, -.1, .55), (.45, .85, .4)), ball((0, .85, .65), (.32, .34, .32))), LEATHER); tail = mat(blend(.03, *[rod((k * .12, -.8, .4), (k * .38, -1.65, .3), .22, .2) for k in (-1, 0, 1)]), BONE)
    return union(move(wing, 0, .15), body, tail, mat(ball((0, .95, .72), (.3, .3, .3)), BONE), mat(curve([(0, .92, 1.0), (.05, .75, 1.15), (.02, .55, 1.05)], .16, .08, 4), BRASS))

@piece('owl', 'Owl', A)
def _():
    body = mat(bump(ball((0, -.35, .5), (1.15, 1.5, .7)), lambda x, y, z: .07 * np.maximum(0, np.sin(x * 7 + np.round(y * 2.6) * math.pi)) * np.maximum(0, np.sin(y * 8.2)) * step(.2, -.1, y)), LEATHER)
    head = mat(blend(.15, ball((0, .95, .6), (1.05, .75, .62)), mirror(rod((.6, 1.4, .7), (.95, 1.9, .6), .28, .1))), LEATHER)
    disc = mirror(mat(cut(ball((.44, .95, .95), (.5, .52, .35)), ball((.44, .95, 1.42), (.34, .36, .24))), BONE)); wing = mirror(mat(move(ball((0, 0, 0), (.42, 1.15, .4)), 1.0, -.4, .55, turn=8), FUR))
    return union(body, head, disc, wing, mirror(mat(ball((.44, .95, 1.12), (.24, .24, .16)), BRASS)), mirror(mat(ball((.44, .95, 1.25), (.12, .12, .1)), DARK)), mat(rod((0, .82, 1.3), (0, .5, 1.25), .17, .07), BRASS), mirror(mat(union(*[rod((.3 + k * .24, -1.65, .7), (.3 + k * .26, -2.0, .65), .15, .12) for k in (0, 1)]), BRASS)))

@piece('raven', 'Raven', A)
def _():
    g = shape([(-2.2, -1.35), (-1.0, -.2), (-.5, .6), (.05, 1.25), (.6, 1.35), (.95, 1.05), (1.9, .85), (1.0, .6), (.95, 0), (.55, -.75), (-.2, -1.0), (-1.1, -1.0)], 3)
    wing = bump(puff(shape([(-1.9, -1.15), (-.9, -.05), (-.2, .45), (.4, .1), (.2, -.55), (-.7, -.75)], 3), .75, .28, .35), lambda x, y, z: -.09 * groove((y - x * .62 - .05) % .36 - .18, .08))
    leg = [mat(union(rod((x, -.85, .3), (x + .05, -1.65, .3), .15), rod((x - .25, -1.72, .25), (x + .42, -1.72, .25), .15)), BRASS) for x in (0, .5)]
    return union(mat(puff(g, .35, .5, .5), DARK), mat(wing, DARK), *leg, mat(ball((.62, 1.0, .85), (.13, .12, .1)), WAX), mat(both(puff(shape([(.8, 1.2), (1.95, .85), (.85, .65)]), .4, .3, .3), box((3, 0, 0), (2.2, 5, 5))), STEEL))

@piece('bat', 'Bat', A)
def _():
    web = shape([(0, .55), (.5, .75), (1.0, 1.45), (2.7, 1.0), (2.35, .3), (2.3, -.45), (1.85, -.1), (1.45, -.75), (1.05, -.25), (.65, -.75), (0, -.6)])
    wing = mat(union(slab(fold(web), 0, .3, .06), mirror(union(rod((.3, .55, .38), (1.0, 1.35, .4), .2, .19), *[rod((1.0, 1.35, .4), (*q, .32), .17, .155) for q in ((2.6, .98), (2.2, -.35), (1.42, -.6))]))), DARK)
    return union(wing, mat(fluff(blend(.1, ball((0, .05, .5), (.42, .75, .42)), ball((0, .85, .6), (.42, .4, .4)), mirror(rod((.22, 1.1, .55), (.42, 1.62, .5), .22, .09))), .03, 8), FUR), eye(.17, .92, .95, .1, WAX), mirror(mat(rod((.1, .68, .95), (.11, .5, .92), .08, .05), BONE)))

@piece('rat', 'Rat', A)
def _():
    g = shape([(1.75, -.5), (1.35, .1), (.85, .45), (.25, .75), (-.55, .8), (-1.15, .35), (-1.25, -.4), (-.8, -.8), (.5, -.8), (1.2, -.75)], 3)
    return union(mat(fluff(puff(g, .35, .65, .7), .04, 7), FUR), mat(curve([(-1.05, -.45, .3), (-1.7, -.6, .28), (-1.95, .1, .28), (-1.5, .75, .28), (-1.85, 1.35, .28)], .2, .155, 6), BONE), mat(cut(ball((.62, .72, .8), (.36, .36, .25)), ball((.66, .72, 1.05), (.2, .2, .15))), BONE), mat(ball((1.12, .1, .88), (.13, .12, .12)), DARK), mat(ball((1.75, -.42, .5), (.15, .14, .15)), BONE), *[mat(rod((x, -.75, .4), (x + .35, -.98, .32), .19, .15), BONE) for x in (-.6, .55)])

@piece('cat', 'Sitting cat', A)
def _():
    g = soft(.15, oval(.95, 1.1, 0, -.85), oval(.62, .9, 0, .15), oval(.72, .6, 0, 1.15), fold(shape([(.12, 1.55), (.6, 2.25), (.72, 1.2)])))
    return union(mat(puff(g, .35, .6, .6), DARK), mat(curve([(.7, -1.6, .35), (1.5, -1.55, .35), (1.65, -.8, .35), (1.3, -.3, .35)], .25, .2, 6), DARK), eye(.27, 1.2, .95, .16, LEAF, 20, .8), mat(ball((0, .92, 1.0), (.1, .08, .08)), WAX), mirror(mat(ball((.32, -1.75, .7), (.3, .2, .28)), DARK)))

@piece('hare', 'Hare', A)
def _():
    g = soft(.15, oval(1.15, .85, -.35, -.75), oval(.65, .6, .75, .25), oval(.28, .42, -1.45, -.55))
    ears = [move(cut(ball((0, .75, .4), (.27, .85, .26)), ball((0, .75, .68), (.13, .6, .15))), .55, .55, 0, turn=t) for t in (22, -6)]
    return union(mat(puff(g, .35, .55, .6), BONE), mat(union(*ears), BONE), mat(ball((.95, .35, .85), (.14, .14, .12)), DARK), mat(ball((1.38, .12, .55), (.13, .11, .14)), WAX), mat(blend(.1, rod((.45, -1.35, .5), (1.05, -1.45, .4), .22, .2), rod((-.9, -1.4, .5), (-.1, -1.5, .4), .27, .2)), BONE))

@piece('frog', 'Frog', A)
def _():
    b = blend(.2, ball((0, -.1, .55), (1.15, .95, .7)), ball((0, .65, .7), (1.0, .55, .55)), mirror(ball((.6, 1.05, .8), (.36, .36, .36)))); b = bump(b, lambda x, y, z: -.09 * groove(y - .5 - .12 * x * x, .09) * (np.abs(x) < .8))
    leg = mirror(union(blend(.1, rod((.95, -.55, .45), (1.6, .05, .45), .36, .3), rod((1.6, .05, .4), (1.35, -.95, .35), .26, .2)), *[rod((1.35, -.95, .3), (1.35 + dx, -1.4 + abs(dx - .15) * .3, .25), .17, .16) for dx in (-.3, .15, .6)], rod((.5, -.75, .55), (.45, -1.3, .4), .22, .18), *[rod((.45, -1.25, .3), (.45 + dx, -1.55, .25), .15) for dx in (-.25, .25)]))
    return union(mat(union(b, leg), LEAF), mirror(mat(ball((.62, 1.1, 1.05), (.22, .22, .16)), BRASS)), mirror(mat(ball((.62, 1.1, 1.16), (.1, .15, .1)), DARK)))

@piece('turtle', 'Turtle', A)
def _():
    sh = ball((0, 0, .35), (1.35, 1.55, .85)); hexes = lambda x, y, z: -.1 * sum(groove(np.abs(q) - .55, .1) for q in (x, x * .5 + y * .866, x * .5 - y * .866)).clip(0, 1) * (np.hypot(x, y) < 1.25)
    limb = lambda x, y, t, s=1: move(ball((0, .4, .3), (.34, .62, .26)), x, y, 0, turn=t, size=s)
    return union(mat(bump(sh, hexes), LEAF), mat(cut(slab(oval(1.55, 1.75), 0, .42, .1), slab(oval(1.25, 1.4), -1, 2, 0)), LEATHER), mat(union(mirror(limb(1.0, .85, -48, 1.15)), mirror(limb(.95, -1.05, -135, .9)), ball((0, 2.0, .4), (.42, .5, .36))), BRASS), eye(.2, 2.15, .7, .1))

@piece('fish', 'Fish', A)
def _():
    body = bump(puff(shape([(2.0, 0), (1.3, .75), (0, 1.0), (-1.1, .45), (-1.45, .1), (-1.45, -.1), (-1.1, -.45), (0, -.95), (1.3, -.7)], 4), .3, .55, .8), lambda x, y, z: .07 * np.sin(x * 7 + np.round(y * 3) * math.pi).clip(0) * step(.9, .6, x) * step(-1.3, -.9, x))
    fin = lambda p: mat(score(wedge(p, .25, .05, .5, .4), lambda x, y: (x * .8 + y * .3) % .34 - .17, .08, .06), BRASS)
    return union(mat(body, GEM), fin([(-1.25, .1), (-2.3, 1.05), (-2.05, 0), (-2.3, -1.05), (-1.25, -.1)]), fin([(.7, .8), (.1, 1.55), (-.75, 1.2), (-.7, .6)]), fin([(.4, -.8), (-.35, -1.4), (-.6, -.6)]), mat(ball((1.35, .2, .75), (.2, .2, .16)), BONE), mat(ball((1.4, .2, .88), (.11, .11, .09)), DARK), mat(rod((.78, .5, .82), (.78, -.45, .82), .09), GEM))

@piece('shark', 'Shark', A)
def _():
    g = shape([(2.6, .15), (1.7, .55), (.6, .75), (.15, 1.6), (-.35, 1.5), (-.35, .65), (-1.6, .3), (-2.35, 1.15), (-2.6, 1.05), (-2.15, .1), (-2.45, -.6), (-2.1, -.55), (-1.55, -.05), (-.2, -.45), (-.45, -1.25), (.0, -1.2), (.75, -.55), (1.7, -.4), (2.15, -.2)], 2)
    b = mat(puff(g, .3, .55, .55), STEEL)
    b = score(b, either(*[bar((x, .32), (x - .06, -.12), 0) for x in (.72, 1.0, 1.28)]), .13, .12)
    b = cut(b, wedge([(2.3, -.05), (1.3, -.05), (1.75, -.42)], 9, 0), m=WAX)
    return union(b, mat(wedge(either(*[shape([(x - .13, 0), (x + .13, 0), (x, -.24)]) for x in (1.55, 1.82, 2.08)]), .5, .1, .4), BONE), mat(ball((1.75, .28, .75), (.12, .12, .1)), DARK))

@piece('crab', 'Crab', A)
def _():
    b = mat(bump(ball((0, 0, .5), (1.3, .9, .6)), lambda x, y, z: .05 * np.cos(x * 6) * np.cos(y * 6)), WAX)
    claw = mirror(cut(blend(.08, rod((1.05, .45, .5), (1.6, 1.05, .5), .24, .26), move(ball((0, .35, .5), (.52, .72, .42)), 1.5, 1.05, 0, turn=18)), move(wedge([(-.12, .75), (.05, .25), (.22, .9), (.05, 1.3)], 9, 0), 1.42, 1.05, 0, turn=18)))
    legs = mirror(union(*[curve([(1.0, -.1 - k * .22, .4), (1.65, .1 - k * .38, .4), (1.95 - k * .15, -.5 - k * .4, .25)], .19, .155, 4) for k in range(3)]))
    return union(b, mat(claw, WAX), mat(legs, WAX), mirror(mat(rod((.32, .7, .6), (.36, 1.12, .7), .16, .17), WAX)), mirror(mat(ball((.36, 1.15, .82), (.14, .14, .12)), DARK)))

@piece('octopus', 'Octopus', A)
def _():
    head = blend(.15, ball((0, 1.0, .65), (.95, 1.1, .7)), ball((0, .15, .6), (.8, .5, .55)))
    arms = [curve([(.25, -.05, .45), (.9, -.55, .45), (1.6, -.2, .42), (1.85, .45, .35), (1.45, .75, .3)], .3, .15, 6), curve([(.25, -.2, .45), (.75, -1.0, .45), (1.55, -1.1, .42), (1.95, -.6, .35)], .3, .15, 6), curve([(.12, -.25, .5), (.3, -1.15, .5), (.85, -1.75, .45), (1.4, -1.65, .35)], .28, .15, 6)]
    return union(mat(union(blend(.12, head, mirror(blend(.05, *arms)))), WAX), mirror(mat(ball((.42, .35, 1.08), (.2, .22, .14)), BONE)), mirror(mat(ball((.42, .32, 1.2), (.11, .13, .08)), DARK)), *[mirror(mat(ball((x, y, z), (.1, .1, .08)), BONE)) for x, y, z in ((1.0, -.52, .76), (1.45, -.3, .74), (.9, -1.02, .76), (1.35, -1.12, .72))])

@piece('bee', 'Bee', A)
def _():
    body = lambda x, y, z: (ball((0, -.75, .55), (.72, 1.1, .6))(x, y, z)[0], np.where(np.sin((y + .1) * 7.5) > 0, BRASS, DARK))
    wing = mirror(mat(score(union(move(ball((0, .8, .35), (.5, .95, .2)), .25, .2, 0, turn=-62), move(ball((0, .6, .28), (.38, .7, .18)), .25, -.05, 0, turn=-105)), lambda x, y: (np.abs(x) - y * 1.3 + .1) % .5 - .25, .08, .05), PAPER))
    return union(wing, body, mat(fluff(ball((0, .45, .6), (.62, .55, .55)), .05, 7), BRASS), mat(ball((0, 1.12, .6), (.45, .38, .42)), DARK), mirror(mat(curve([(.18, 1.4, .6), (.35, 1.85, .55), (.7, 2.05, .5)], .155, .155, 4), DARK)), mat(rod((0, -1.8, .4), (0, -2.05, .35), .15, .06), DARK))

@piece('butterfly', 'Butterfly', A)
def _():
    up, low = shape([(.1, .2), (.7, 1.45), (1.7, 1.75), (2.15, 1.15), (1.75, .3), (.9, 0)], 4), shape([(.1, .05), (1.0, -.05), (1.7, -.45), (1.6, -1.25), (.95, -1.5), (.4, -.8)], 4)
    w = lambda g, m: union(mat(slab(fold(g), 0, .3, .06), DARK), mat(slab(fold(grow(g, .2)), .1, .42, .05), m))
    return union(w(up, GEM), w(low, GEM), *[mirror(mat(ball((x, y, .4), (r, r, .12)), BRASS)) for x, y, r in ((1.55, 1.2, .24), (1.1, .75, .18), (1.15, -.85, .24))], mat(blend(.05, ball((0, -.35, .5), (.22, .95, .3)), ball((0, .7, .5), (.24, .26, .28))), DARK), mirror(mat(curve([(.08, .85, .45), (.3, 1.45, .4), (.6, 1.8, .4)], .155, .155, 4), DARK)))

@piece('scarab', 'Scarab beetle', A)
def _():
    b = mat(bump(ball((0, -.45, .45), (1.1, 1.25, .75)), lambda x, y, z: -.12 * groove(x, .1) - .05 * groove((np.abs(x) - .1) % .36 - .18, .08)), GEM); th = mat(ball((0, .75, .5), (.95, .5, .6)), GEM); hd = mat(blend(.1, ball((0, 1.3, .45), (.5, .35, .42)), mirror(rod((.2, 1.45, .4), (.42, 1.8, .35), .18, .12))), BRASS)
    legs = mirror(union(*[curve([(.75, y, .3), (1.5, y + a, .32), (1.75, y + a + b_, .22)], .19, .155, 4) for y, a, b_ in ((.75, .35, .55), (-.2, .05, -.4), (-1.0, -.3, -.65))]))
    return union(b, th, hd, mat(legs, BRASS), mat(box((0, .3, .98), (.9, .1, .12), .05), BRASS))

@piece('paw', 'Paw print', A)
def _():
    pad = puff(soft(.2, oval(.72, .55, 0, -.75), fold(circle(.42, .5, -1.0))), .35, .5, .5); toes = fold(either(put(oval(.34, .5), .42, .75, -6), put(oval(.32, .46), 1.12, .1, -24)))
    return mat(union(pad, puff(toes, .35, .4, .35)), DARK)

@piece('claw-marks', 'Claw marks', A)
def _(): return mat(wedge(either(*[stroke([(x + .75, 1.75 - abs(x) * .25), (x + .2, .2), (x - .55, -1.75 + abs(x) * .25)], .32, .14, 5) for x in (-1.3, -.44, .44, 1.3)]), .3, .02, .7, .6), WAX)

@piece('antlers', 'Antlers', A)
def _():
    a = [((.2, -1.5), (.6, -.5)), ((.6, -.5), (1.55, .3)), ((1.55, .3), (1.85, 1.6)), ((.6, -.5), (.45, .7)), ((1.1, -.1), (1.05, 1.25)), ((1.6, .5), (2.3, .95)), ((.35, -1.1), (.95, -1.3))]
    return union(mat(mirror(blend(.1, *[rod((*p, .42), (*q, .36), .27, .19) for p, q in a])), BONE), mat(ball((0, -1.55, .4), (.55, .42, .42)), LEATHER))

@piece('snake', 'Coiled snake', A)
def _():
    c = [(1.0, -1.45, .4), (-.2, -1.65, .4), (-1.45, -1.15, .4), (-.9, -.45, .5), (.7, -.6, .5), (1.35, 0, .5), (.45, .5, .55), (-.75, .35, .6), (-1.0, 1.1, .65), (-.25, 1.6, .75)]
    b = bump(curve(c, .24, .4, 8), lambda x, y, z: .05 * np.sin(x * 9) * np.sin(y * 9))
    return union(mat(b, LEAF), mat(blend(.1, ball((.2, 1.62, .85), (.62, .42, .36)), ball((.55, 1.6, .85), (.38, .28, .28))), LEAF), mat(ball((.45, 1.85, 1.1), (.13, .12, .1)), BRASS), mat(union(rod((.9, 1.52, .75), (1.4, 1.42, .6), .155), rod((1.4, 1.42, .6), (1.72, 1.62, .5), .155), rod((1.4, 1.42, .6), (1.7, 1.18, .5), .155)), WAX))

@piece('spider', 'Spider', A)
def _():
    legs = mirror(union(*[curve([(.25, .35 - k * .2, .5), (1.15 + .1 * (k in (1, 2)), 1.25 - k * .72, .75), (1.75 - .1 * abs(k - 1.5), 1.75 - k * 1.2, .22)], .19, .155, 5) for k in range(4)]))
    return union(mat(legs, DARK), mat(ball((0, -.75, .7), (.75, .95, .65)), DARK), mat(ball((0, .4, .6), (.5, .5, .45)), DARK), mat(wedge([(-.3, -.35), (.3, -.35), (.08, -.75), (.3, -1.15), (-.3, -1.15), (-.08, -.75)], 1.28, .06, .3), WAX), *[mirror(mat(ball((x, .68, .95), (.1, .1, .08)), WAX)) for x in (.12, .3)])

@piece('scorpion', 'Scorpion', A)
def _():
    body = [ball((0, .35 - k * .38, .5), (.62 - k * .07, .32, .45)) for k in range(4)]; tail = [ball((x, y, z), r) for x, y, z, r in ((.0, -1.15, .5, .33), (.35, -1.6, .55, .3), (.95, -1.7, .6, .28), (1.45, -1.3, .65, .27), (1.55, -.7, .7, .28))]
    claw = mirror(cut(union(curve([(.45, .55, .4), (1.05, .75, .42), (1.15, 1.3, .42)], .2, .2, 4), ball((1.05, 1.75, .42), (.42, .6, .36))), wedge([(.92, 2.5), (1.02, 1.7), (1.2, 2.5)], 9, 0)))
    legs = mirror(union(*[curve([(.5, .2 - k * .36, .35), (1.15, .3 - k * .45, .42), (1.35, -.2 - k * .5, .22)], .17, .155, 4) for k in range(3)]))
    return union(mat(blend(.04, *body), DARK), mat(blend(.03, *tail), DARK), mat(claw, DARK), mat(legs, DARK), mat(rod((1.5, -.45, .8), (1.15, -.1, .8), .2, .06), WAX), eye(.18, .72, .75, .09, WAX))

# ---------------------------------------------------------------- monsters
@piece('dragon', 'Dragon head', M)
def _():
    g = shape([(-1.4, -1.9), (-1.2, -.6), (-1.0, .4), (-.35, .95), (.35, .85), (1.0, .55), (1.85, .55), (2.15, .15), (1.9, -.1), (1.15, -.15), (.75, -.3), (1.35, -.55), (1.75, -.5), (1.6, -.85), (.75, -1.0), (.2, -.85), (.05, -1.4), (.25, -1.9)], 2)
    b = bump(puff(g, .4, .6, .6), lambda x, y, z: .06 * np.sin(x * 7) * np.sin(y * 7) * step(.5, -.2, x))
    horns = [curve([(-.35, .75, .7), (-1.1, 1.35, .65), (-1.95, 1.45, .45)], .3, .12, 6), curve([(-.75, .35, .5), (-1.4, .65, .45), (-2.1, .5, .35)], .24, .12, 6)]
    spines = [rod((-1.15 - .08 * k, -.1 - k * .5, .4), (-1.75 - .05 * k, .0 - k * .5, .3), .22, .1) for k in range(4)]
    return union(mat(b, LEAF), mat(union(*horns, *spines), BONE), mat(move(ball((0, 0, 0), (.2, .12, .12)), .35, .42, 1.0, turn=-18), BRASS), mat(rod((.05, .62, .95), (.7, .55, .98), .13, .1), LEAF), mat(ball((1.82, .38, .85), (.1, .08, .1)), DARK), *[mat(rod((x, -.12, .75), (x + .03, -.38, .75), .1, .05), BONE) for x in (1.05, 1.35, 1.65, 1.9)], mat(rod((1.45, -.5, .75), (1.47, -.28, .75), .1, .05), BONE))

@piece('dragon-front', 'Dragon face', M)
def _():
    head = blend(.18, ball((0, .35, .55), (.95, .85, .6)), rod((0, .15, .85), (0, -1.05, 1.1), .5, .42), mirror(rod((.2, .5, 1.05), (.78, .8, .9), .2, .14)), mirror(ball((.7, -.1, .55), (.42, .55, .4))))
    head = bump(head, lambda x, y, z: .05 * np.maximum(0, np.sin((y + np.abs(x) * .6) * 8)) * step(.5, .1, np.abs(x)))
    horn = mirror(curve([(.6, .95, .6), (1.0, 1.65, .55), (1.05, 2.4, .4)], .32, .1, 6)); fr = mirror(union(*[rod((.95, .3 - k * .42, .4), (1.85 - .2 * k, .55 - k * .6, .25), .27, .1) for k in range(3)]))
    return union(mat(union(head, fr), WAX), mat(horn, BONE), eye(.42, .4, 1.05, .19, BRASS, 28, .5), mirror(mat(ball((.2, -1.05, 1.48), (.1, .13, .1)), DARK)), mirror(mat(rod((.3, -1.35, .95), (.32, -1.72, .95), .15, .05), BONE)))

@piece('dragon-claw', 'Dragon claw and orb', M)
def _():
    toes = [union(mat(bump(curve([(.75 * s, -.9, .5), (1.2 * s, 0, .75), (.95 * s, .8, .95)], .36, .26, 6), lambda x, y, z: .05 * np.sin(y * 9)), LEAF), mat(curve([(.95 * s, .8, .95), (.72 * s, 1.15, 1.0), (.4 * s, 1.25, 1.05)], .24, .07, 4), BONE)) for s in (-1, 1)]
    mid = union(*[union(mat(bump(curve([(.3 * k, -1.0, .8), (.55 * k, -.5, 1.35), (.42 * k, -.05, 1.6)], .3, .22, 6), lambda x, y, z: .05 * np.sin(y * 9)), LEAF), mat(curve([(.42 * k, -.05, 1.6), (.34 * k, .2, 1.62), (.22 * k, .42, 1.55)], .2, .07, 4), BONE)) for k in (-1, 1)])
    return union(mat(ball((0, .3, .65), .98), GEM), *toes, mid, mat(bump(rod((0, -1.0, .5), (0, -2.0, .5), .62, .5), lambda x, y, z: .05 * np.sin(y * 9)), LEAF))

@piece('dragon-wings', 'Dragon wings', M)
def _():
    web = shape([(.15, -.4), (.35, .55), (1.0, 1.75), (2.75, 1.25), (2.3, .6), (2.45, -.25), (1.75, .1), (1.6, -.85), (1.05, -.35), (.65, -1.2)])
    return mat(union(slab(fold(web), 0, .3, .06), mirror(union(rod((.25, -.3, .4), (1.0, 1.7, .45), .26, .22), rod((1.0, 1.7, .45), (1.2, 2.25, .4), .2, .08), *[curve([(1.0, 1.7, .42), ((1 + q[0]) / 2 + .1, (1.7 + q[1]) / 2 + .15, .45), (*q, .32)], .19, .155, 4) for q in ((2.7, 1.2), (2.38, -.2), (1.58, -.78))]))), WAX)

@piece('kraken', 'Kraken arms', M)
def _():
    t = [([(0, -1.9, .5), (.35, -.7, .6), (-.35, .4, .6), (.25, 1.4, .55), (-.15, 1.95, .5), (-.45, 1.6, .5)], .5), ([(-.9, -1.9, .4), (-1.5, -.8, .45), (-1.0, .2, .45), (-1.6, .95, .4), (-2.0, .6, .4)], .4), ([(.9, -1.9, .4), (1.5, -.9, .45), (1.05, 0, .45), (1.6, .85, .4), (2.05, .5, .4)], .4)]
    arms = [mat(curve(p, r, .16, 7), GEM) for p, r in t]; cups = [mat(ball((x, y, z), (.13, .13, .1)), BONE) for x, y, z in ((.12, -1.2, 1.05), (.25, -.65, 1.08), (.02, -.1, 1.02), (-.25, .35, .98), (-.1, .85, .9), (-1.3, -1.0, .82), (-1.3, -.5, .8), (1.3, -1.1, .82), (1.28, -.55, .8))]
    return union(*arms, *cups)

@piece('serpents', 'Twin serpents and staff', M)
def _():
    k = lambda s, z: mat(bump(curve([(s * .1, -1.7, z), (s * -.55, -1.2, z), (0, -.65, z + .1), (s * .7, -.1, z), (0, .5, z + .1), (s * -.75, .95, z), (s * -.95, 1.45, z)], .16, .24, 7), lambda x, y, z: .02 * np.sin(y * 14)), LEAF)
    head = lambda s: mat(ball((s * -.75, 1.6, .62), (.36, .22, .24)), LEAF)
    return union(mat(rod((0, -2.2, .4), (0, 1.75, .4), .2), BRASS), k(1, .45), k(-1, .6), head(1), head(-1), move(wings_of(3, 1.25, .28, BRASS), 0, 1.6, 0, size=.8), mat(ball((0, 2.1, .45), .32), BRASS))

@piece('demon', 'Demon face', M)
def _():
    face = blend(.2, ball((0, .2, .55), (1.0, 1.05, .65)), mirror(rod((.12, .42, 1.12), (.82, .75, .9), .22, .15)), rod((0, .35, 1.1), (0, -.2, 1.3), .17, .24), mirror(ball((.62, -.25, .85), (.32, .28, .28))), rod((0, -.95, .75), (0, -1.45, .65), .36, .12))
    face = cut(face, slab(oval(.55, .2, 0, -.68), .9, 3, .05), m=DARK); horn = mirror(curve([(.6, .95, .65), (1.35, 1.25, .6), (1.65, 1.95, .5), (1.3, 2.5, .4)], .36, .11, 6)); ear = mirror(wedge([(.85, .5), (1.75, .95), (1.0, -.1)], .3, .1, .8, .6))
    return union(mat(union(face, ear), WAX), mat(horn, DARK), eye(.4, .3, 1.12, .19, FIRE, 24, .5), *[mat(rod((x, -.55, 1.05), (x, -.8, 1.05), .12, .05), BONE) for x in (-.33, -.1, .1, .33)])

@piece('gargoyle', 'Gargoyle', M)
def _():
    face = blend(.2, ball((0, .55, .7), (.75, .7, .55)), mirror(rod((.1, .72, 1.18), (.62, .9, 1.0), .18, .13)), ball((0, .1, 1.05), (.45, .35, .36)), mirror(rod((.45, 1.05, .7), (.75, 1.8, .55), .22, .09)), mirror(wedge([(.6, .8), (1.35, 1.2), (.8, .3)], .45, .1, .7, .7)))
    body = blend(.2, ball((0, -.75, .55), (.85, .9, .6)), mirror(rod((.7, -.35, .6), (.75, -1.5, .85), .3, .27)), mirror(ball((.9, -1.35, .5), (.45, .5, .45)))); wing = move(mirror(bump(slab([(.2, .2), (1.2, 1.5), (2.2, 1.35), (1.95, .2), (1.5, -.1), (1.35, -.9), (.9, -.6)], 0, .35, .06), lambda x, y, z: .1 * groove((np.arctan2(y - 1.4, x - 1.15) * 3.2) % 1 - .5, .16))), 0, -.3)
    return union(mat(union(face, body, wing), STONE), mat(union(box((0, -1.95, .55), (1.45, .24, .55), .06)), STONE), eye(.3, .55, 1.17, .12, DARK, 22, .6), mirror(mat(union(*[rod((.62 + k * .22, -1.55, 1.0), (.62 + k * .22, -1.82, 1.02), .13) for k in (0, 1)]), STONE)))

@piece('orc', 'Orc face', M)
def _():
    face = blend(.2, ball((0, .45, .55), (1.0, .95, .65)), ball((0, -.5, .7), (1.05, .62, .6)), mirror(rod((.08, .5, 1.12), (.8, .72, .9), .24, .16)), ball((0, .05, 1.2), (.32, .24, .24)), mirror(ball((.75, .0, .75), (.35, .3, .3))))
    face = bump(face, lambda x, y, z: -.14 * groove(y + .55 - .12 * x * x, .1) * (np.abs(x) < .78)); ear = mirror(wedge([(.85, .75), (2.0, 1.15), (1.35, .1), (.9, -.1)], .3, .12, .8, .62))
    return union(mat(union(face, ear), LEAF), eye(.4, .28, 1.14, .15, WAX, 18, .6), mirror(mat(rod((.5, -.62, 1.12), (.62, -.02, 1.22), .19, .06), BONE)), mat(union(rod((-.1, 1.3, .7), (0, 1.9, .6), .25, .2), rod((0, 1.85, .6), (.45, 2.1, .5), .2, .1)), DARK), mat(drum((-.06, 1.35, .65), (-.02, 1.58, .65), .3), BRASS))

@piece('goblin', 'Goblin face', M)
def _():
    face = blend(.15, ball((0, .3, .55), (.85, .8, .6)), rod((0, -.2, .7), (0, -.95, .7), .5, .2), rod((0, .35, 1.05), (0, -.35, 1.5), .17, .22), mirror(ball((.5, -.1, .85), (.28, .24, .26))))
    face = bump(face, lambda x, y, z: -.13 * groove(y + .55 - .35 * x * x, .1) * (np.abs(x) < .5)); ear = mirror(cut(wedge([(.6, .65), (2.35, 1.3), (1.55, .25), (.7, -.15)], .32, .1, .8, .62), wedge([(.95, .5), (1.95, 1.0), (1.4, .35)], .5, 0, 0)))
    return union(mat(union(face, ear), LEAF), eye(.36, .38, 1.05, .2, BRASS, 14), eye(.36, .38, 1.2, .1), *[mat(rod((x, -.5, 1.02), (x * 1.05, -.74, 1.0), .1, .05), BONE) for x in (-.26, 0, .26)])

@piece('minotaur', 'Minotaur', M)
def _():
    head = blend(.2, ball((0, .3, .6), (1.0, .8, .65)), rod((0, .05, .8), (0, -.85, 1.05), .62, .55), mirror(rod((.12, .5, 1.12), (.75, .72, .95), .22, .15)))
    horn = mirror(curve([(.65, .75, .55), (1.6, .75, .55), (2.2, 1.35, .5), (1.9, 2.1, .4)], .4, .12, 7)); tuft = union(*[rod((x, 1.0, .6), (x * .6, .35 - abs(x) * .1, 1.2), .24, .12) for x in (-.4, 0, .4)])
    beard = union(*[rod((x, -1.2, .75), (x * .8, -1.95 + abs(x) * .4, .6), .27, .1) for x in (-.4, 0, .4)])
    return union(mat(head, LEATHER), mat(union(tuft, beard), DARK), mat(horn, BONE), eye(.45, .22, 1.18, .16, FIRE, 22, .6), mirror(mat(ball((.26, -.85, 1.55), (.13, .1, .1)), DARK)), mat(cut(ring((0, -1.25, 1.25), .32, .14), box((0, -.85, 1.2), (1, .22, 1))), BRASS))

@piece('cyclops', 'Cyclops', M)
def _():
    face = blend(.2, ball((0, .3, .55), (1.15, 1.2, .65)), ball((0, -.75, .7), (.85, .55, .55)), rod((-.75, 1.05, .95), (.75, 1.05, .95), .25), ball((0, -.35, 1.15), (.28, .2, .22)))
    face = cut(bump(face, lambda x, y, z: -.13 * groove(y + .85 + .1 * x * x, .1) * (np.abs(x) < .6)), ball((0, .4, 1.35), (.62, .48, .3)))
    return union(mat(union(face, mirror(ball((1.2, .1, .5), (.28, .38, .28)))), GEM), mat(ball((0, .4, .95), (.55, .42, .36)), BONE), mat(ball((0, .4, 1.2), (.24, .24, .16)), LEAF), mat(ball((0, .4, 1.32), (.12, .12, .1)), DARK), *[mat(rod((x, -.95, 1.12), (x, -.62, 1.15), .13, .05), BONE) for x in (-.42, .42)], mat(rod((0, 1.4, .6), (0, 2.1, .45), .3, .1), BONE))

@piece('eye-beast', 'Many-eyed horror', M)
def _():
    stalks = [union(mat(curve([(math.sin(a) * 1.0, .1 + math.cos(a) * 1.0, .5), (math.sin(a) * 1.5 + .1 * s, .1 + math.cos(a) * 1.5, .5), (math.sin(a) * 1.85, .1 + math.cos(a) * 1.85, .55)], .19, .17, 4), WAX), mat(ball((math.sin(a) * 1.95, .1 + math.cos(a) * 1.95, .6), .29), BONE), mat(ball((math.sin(a) * 1.98, .1 + math.cos(a) * 1.98, .85), .13), DARK)) for a, s in ((-1.25, 1), (-.75, -1), (-.25, 1), (.25, -1), (.75, 1), (1.25, -1))]
    body = cut(ball((0, -.1, .55), (1.25, 1.2, .8)), slab(shape([(-.85, -.6), (0, -.72), (.85, -.6), (.55, -1.0), (0, -1.1), (-.55, -1.0)], 3), .9, 3, .04), m=DARK)
    return union(mat(body, WAX), *stalks, mat(ball((0, .2, 1.05), (.55, .5, .38)), BONE), mat(ball((0, .2, 1.32), (.26, .28, .16)), GEM), mat(ball((0, .2, 1.45), (.1, .2, .08)), DARK), *[mat(rod((x, -.66, 1.05), (x, -.9, 1.05), .11, .05), BONE) for x in (-.5, -.17, .17, .5)])

@piece('phoenix', 'Phoenix', M)
def _():
    wing = wings_of(5, 2.0, .3, FIRE, up=.75); tail = mat(blend(.04, *[curve([(0, -.6, .4), (k * .35, -1.35, .4), (k * .75, -2.1 + abs(k) * .35, .3)], .26, .14, 5) for k in (-1, 0, 1)]), FIRE)
    return union(move(wing, 0, -.1), tail, mat(blend(.1, ball((0, -.1, .6), (.42, .72, .42)), curve([(0, .35, .65), (.1, .85, .7), (-.02, 1.3, .7)], .28, .24, 4)), BRASS), mat(ball((-.05, 1.45, .7), (.3, .28, .28)), BRASS), mat(rod((-.25, 1.42, .75), (-.7, 1.3, .65), .17, .06), DARK), *[mat(rod((.05, 1.6, .65), (.15 + k * .22, 2.1 - k * .12, .5), .16, .12), WAX) for k in range(3)])

@piece('unicorn', 'Unicorn head', M)
def _():
    from kit import PIECES
    return union(move(PIECES['horse'][2](), 0, -.35), mat(bump(rod((.35, .95, .7), (1.25, 2.25, .5), .22, .05), lambda x, y, z: .03 * np.sin((y + x * .3) * 14)), BRASS))

@piece('ghost', 'Ghost', M)
def _():
    g = shape([(-1.05, -1.7), (-1.2, .3), (-.75, 1.45), (0, 1.8), (.75, 1.45), (1.2, .3), (1.05, -1.7), (.7, -1.3), (.35, -1.75), (0, -1.3), (-.35, -1.75), (-.7, -1.3)], 3)
    return union(cut(mat(bump(puff(g, .4, .6, .7), lambda x, y, z: .06 * np.sin(x * 6) * step(.2, -.9, y)), PAPER), mirror(ball((.4, .75, 1.05), (.2, .3, .25))), ball((0, .1, 1.05), (.22, .28, .25)), m=DARK), mirror(mat(rod((1.05, .2, .6), (1.5, .55, .55), .27, .2), PAPER)))

@piece('zombie-hand', 'Hand from the grave', M)
def _():
    f = [curve([(-.5, .1, .6), (-.75, .85, .62), (-.65, 1.45, .6)], .24, .19, 4), curve([(-.15, .25, .65), (-.2, 1.2, .72), (-.05, 1.9, .65)], .25, .19, 4), curve([(.22, .2, .65), (.35, 1.1, .72), (.5, 1.75, .62)], .25, .19, 4), curve([(.5, .0, .6), (.85, .65, .62), (1.05, 1.2, .55)], .24, .18, 4), curve([(-.5, -.35, .6), (-1.05, .0, .7), (-1.3, .45, .65)], .24, .19, 4)]
    hand = blend(.1, box((0, -.15, .55), (.6, .5, .32), .22), rod((0, -.5, .55), (0, -1.5, .5), .42, .4), *f)
    soil = mat(fluff(ball((0, -1.7, .3), (1.6, .55, .6)), .09, 7), LEATHER)
    return union(mat(hand, LEAF), soil, *[mat(ball(p, r), STONE) for p, r in (((-1.05, -1.45, .6), .24), ((.95, -1.5, .62), .27), ((.4, -1.85, .75), .2))])

@piece('jester', 'Jester skull', M)
def _():
    from grim import skull
    pts = [[(-.6, .9, .6), (-1.35, 1.5, .55), (-2.0, .95, .45)], [(.6, .9, .6), (1.35, 1.5, .55), (2.0, .95, .45)], [(0, 1.1, .8), (.05, 1.9, .65), (.0, 2.45, .5)]]
    cap = union(*[mat(blend(.1, curve(p, .55, .18, 6)), m) for p, m in zip(pts, (WAX, GEM, BRASS))]); band = mat(curve([(-1.0, .55, .85), (0, .7, 1.25), (1.0, .55, .85)], .24, .24, 6), DARK)
    return union(move(skull(), 0, -.35, 0, size=.82), cap, band, *[mat(ball((*p[-1][:2], p[-1][2] + .1), .3), BRASS) for p in pts])
