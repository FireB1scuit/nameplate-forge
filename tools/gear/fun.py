"""Hobbies, food, music, sport and things from round the house."""
from sdf import *
from kit import piece
from grim import rivet, star, tome
H = 'Hobbies and home'

@piece('paint-palette', 'Palette and brush', H)
def _():
    g = without(shape([(-1.7, .1), (-1.2, 1.15), (.2, 1.4), (1.5, .85), (1.8, -.2), (1.1, -.6), (.7, -.75), (.75, -1.25), (.0, -1.45), (-1.3, -1.0)], 4), circle(.27, .25, -.85))
    br = move(union(mat(rod((0, -2.0, 0), (0, .5, 0), .18, .22), DARK), mat(drum((0, .4, 0), (0, .95, 0), .24), STEEL), mat(blend(.05, ball((0, 1.2, 0), (.26, .42, .24)), rod((0, 1.3, 0), (0, 1.75, 0), .19, .08)), GEM)), .75, .15, .85, turn=-48)
    return union(mat(slab(g, 0, .5, .1), LEATHER), *[mat(ball((x, y, .5), (.29, .26, .2)), m) for x, y, m in ((-1.15, .25, WAX), (-.75, .8, BRASS), (-.95, -.45, GEM), (-.05, .92, LEAF))], br)

@piece('paint-brush', 'Paint brush', H)
def _(): return move(union(mat(blend(.05, rod((0, -2.3, .38), (0, -.4, .38), .17, .28), rod((0, -.4, .38), (0, .35, .38), .28, .22)), WAX), mat(bump(drum((0, .3, .38), (0, 1.05, .38), .26, .32), lambda x, y, z: .04 * np.cos(y * 26)), STEEL), mat(blend(.08, ball((0, 1.35, .4), (.36, .5, .32)), rod((0, 1.5, .4), (0, 2.2, .4), .26, .06)), LEATHER)), turn=-32)

@piece('paint-pots', 'Paint pots', H)
def _():
    pot = lambda x, y, z, m: union(mat(drum((x, y - .55, z), (x, y + .35, z), .55, edge=.08), m), mat(bump(drum((x, y + .32, z), (x, y + .75, z), .48, edge=.06), lambda X, Y, Z: .03 * np.sin((X - x) * 30)), DARK), mat(both(drum((x, y - .28, z), (x, y + .12, z), .58), box((x, y, 2), (.36, 2, 2))), PAPER))
    return union(pot(-.75, -.55, .5, WAX), pot(.75, -.55, .5, GEM), pot(0, .75, .5, LEAF))

@piece('hobby-knife', 'Hobby knife', H)
def _(): return move(union(mat(bump(drum((0, -2.1, .4), (0, .3, .4), .3), lambda x, y, z: .035 * np.sin(y * 22) * (y > -.6)), STEEL), mat(drum((0, .25, .4), (0, .75, .4), .32, .22), BRASS), mat(wedge([(-.24, .7), (-.24, 1.4), (.24, 2.1), (.24, .7)], .2, .05, .9, .55), STEEL)), turn=-30)

@piece('meeple', 'Meeple', H)
def _(): return mat(slab(sym([(0, 1.5), (.38, 1.35), (.48, .95), (.38, .62), (1.35, .3), (1.4, -.05), (.72, -.2), (1.15, -1.35), (.35, -1.35), (0, -.75)], 3), 0, .75, .15, .08), WAX)

@piece('playing-cards', 'Hand of cards', H)
def _():
    pip = {'h': either(circle(.27, .2, .12), circle(.27, -.2, .12), shape([(-.44, .03), (0, -.52), (.44, .03)])), 's': either(circle(.25, .2, -.08), circle(.25, -.2, -.08), shape([(-.42, .02), (0, .55), (.42, .02)]), shape([(0, 0), (.2, -.52), (-.2, -.52)])), 'd': shape([(0, .56), (.4, 0), (0, -.56), (-.4, 0)])}
    def card(t, z, k, m): return move(paint(mat(slab(rect(.85, 1.25, .16, 0, 1.0), 0, .32, .04), BONE), either(put(pip[k], 0, 1.05, 0, 1.0), put(pip[k], -.58, 1.95, 0, .36)), m, .08), 0, -1.3, z, turn=t)
    return union(card(26, .0, 's', DARK), card(0, .2, 'd', WAX), card(-26, .4, 'h', WAX))

def chess(top, r=.95): return mat(blend(.05, drum((0, -1.75, .6), (0, -1.35, .6), r, r * .95, edge=.1), drum((0, -1.4, .6), (0, -1.0, .6), r * .82, r * .6, edge=.08), top), BONE)
@piece('chess-knight', 'Chess knight', H)
def _():
    g = shape([(-.75, -1.05), (-.65, -.3), (-.05, .35), (-.55, .25), (-1.05, .05), (-1.3, .4), (-.85, 1.05), (-.35, 1.5), (-.15, 1.95), (.15, 1.5), (.75, 1.05), (.95, .1), (.8, -1.05)], 2)
    h = score(puff(g, .5, .5, .6), either(stroke([(.45, 1.2), (.68, .5), (.55, -.6)], 0, 0), bar((-1.15, .3), (-.85, .35), 0)), .1, .1)
    return union(chess(h), mat(ball((-.38, 1.0, 1.0), (.12, .12, .1)), DARK))
@piece('chess-queen', 'Chess queen', H)
def _(): return chess(union(drum((0, -1.1, .6), (0, .7, .6), .55, .36), drum((0, .6, .6), (0, .85, .6), .6, edge=.08), drum((0, .85, .6), (0, 1.55, .6), .38, .72, edge=.04), *[ball((x, 1.6, .8), (.2, .22, .3)) for x in (-.6, -.2, .2, .6)], ball((0, 1.88, .6), .27)))
@piece('chess-rook', 'Chess rook', H)
def _(): return chess(union(drum((0, -1.1, .6), (0, .7, .6), .65, .55), drum((0, .65, .6), (0, 1.15, .6), .8, edge=.06), *[box((x, 1.3, .65), (.2, .24, .6), .05) for x in (-.6, 0, .6)]))

@piece('game-pad', 'Game controller', H)
def _():
    g = shape([(-.7, .85), (.7, .85), (1.45, .8), (1.9, .1), (2.05, -.95), (1.6, -1.2), (.95, -.45), (-.95, -.45), (-1.6, -1.2), (-2.05, -.95), (-1.9, .1), (-1.45, .8)], 3); b = mat(puff(g, .5, .35, .5), DARK)
    return union(b, mat(slab(either(rect(.42, .15, .03, -1.05, .3), rect(.15, .42, .03, -1.05, .3)), .6, 1.05, .05), STEEL), *[mat(ball((1.05 + x, .3 + y, .85), (.18, .18, .17)), m) for x, y, m in ((0, .32, BRASS), (0, -.32, LEAF), (-.32, 0, GEM), (.32, 0, WAX))], mirror(mat(ball((.42, -.12, .9), (.28, .28, .2)), STEEL)))

@piece('beer-mug', 'Beer mug', H)
def _():
    b = mat(bump(drum((0, -1.4, .55), (0, .7, .55), .95, edge=.1), lambda x, y, z: -.07 * groove((x + .22) % .44 - .22, .12)), BRASS)
    foam = mat(blend(.08, *[ball((x, y, .6), (r, r * .8, .55)) for x, y, r in ((-.7, .85, .45), (0, 1.0, .55), (.7, .85, .45), (-.35, 1.25, .4), (.4, 1.25, .4), (-.75, .4, .22))]), BONE)
    return union(b, foam, mat(curve([(.85, .4, .5), (1.65, .35, .5), (1.65, -.95, .5), (.85, -1.0, .5)], .23, .23, 7), STEEL), mat(drum((0, -1.5, .55), (0, -1.25, .55), 1.02, edge=.06), STEEL))

@piece('ale-tankard', 'Wooden tankard', H)
def _():
    b = mat(bump(drum((0, -1.4, .55), (0, 1.0, .55), 1.0, .82, edge=.06), lambda x, y, z: -.06 * groove((x + .2) % .4 - .2, .08)), LEATHER)
    return union(b, *[mat(drum((0, y - .13, .55), (0, y + .13, .55), r), STEEL) for y, r in ((-1.1, 1.05), (.6, .93))], mat(curve([(.8, .6, .5), (1.6, .5, .5), (1.55, -.75, .5), (.9, -.9, .5)], .24, .24, 7), LEATHER), mat(blend(.08, *[ball((x, y, .6), (r, r * .75, .55)) for x, y, r in ((-.55, 1.1, .4), (0, 1.2, .5), (.55, 1.1, .4))]), BONE))

@piece('wine-glass', 'Wine and bottle', H)
def _():
    bot = union(mat(blend(.1, drum((-.75, -1.6, .55), (-.75, .35, .55), .55, edge=.1), drum((-.75, .3, .55), (-.75, .85, .55), .5, .22), drum((-.75, .8, .55), (-.75, 1.6, .55), .22)), LEAF), mat(both(drum((-.75, -.95, .55), (-.75, -.1, .55), .58), box((-.75, 0, 2), (.42, 3, 2))), PAPER), mat(drum((-.75, 1.3, .55), (-.75, 1.85, .55), .27), WAX))
    gl = lambda x, y, z: (both(ball((.9, .15, .55), (.62, .85, .55)), box((.9, -.4, 0), (3, .85, 3)))(x, y, z)[0], np.where(y < .12, WAX, BONE))
    return union(bot, gl, mat(union(rod((.9, -.6, .5), (.9, -1.45, .5), .19), drum((.9, -1.65, .5), (.9, -1.45, .5), .58, .35, edge=.05)), BONE))

@piece('coffee-cup', 'Cup of coffee', H)
def _():
    c = mat(both(ball((0, .3, .55), (1.15, 1.3, .7)), box((0, -.6, 0), (3, .9, 3)), k=.05), BONE)
    return union(c, mat(ball((0, .28, .55), (1.05, .2, .66)), LEATHER), mat(curve([(1.0, .05, .5), (1.6, .05, .5), (1.5, -.55, .5), (.85, -.65, .5)], .21, .21, 6), BONE), mat(ball((0, -1.05, .35), (1.7, .24, .5)), BONE), *[mat(curve([(x, .65, .5), (x + .2, 1.0, .5), (x - .1, 1.35, .45), (x + .1, 1.75, .4)], .2, .17, 5), STONE) for x in (-.5, .1, .7)])

@piece('pizza', 'Slice of pizza', H)
def _():
    s = mat(puff(sym([(0, -1.8), (1.3, 1.0), (0, 1.15)][::-1]), .35, .12, .3), BRASS)
    return union(s, mat(bump(curve([(-1.35, 1.0, .5), (0, 1.3, .55), (1.35, 1.0, .5)], .34, .34, 7), lambda x, y, z: .03 * np.sin(x * 9)), LEATHER), *[mat(ball((x, y, .45), (.29, .29, .16)), WAX) for x, y in ((-.5, .5), (.45, .45), (.0, -.35))], *[mat(ball((x, y, .5), (.13, .13, .12)), LEAF) for x, y in ((0, .65), (-.25, .05), (.15, -.95))])

@piece('burger', 'Burger', H)
def _():
    top = mat(both(ball((0, .25, .5), (1.45, 1.15, .8)), box((0, 1.3, 0), (3, 1.05, 3)), k=.06), BRASS)
    return union(top, *[mat(ball((x, y, 1.27 - .2 * abs(x) - .22 * (y - .5)), (.12, .15, .1)), BONE) for x, y in ((-.7, .75), (-.25, 1.0), (.25, .72), (.7, .8), (.2, 1.2))], mat(bump(box((0, .12, .55), (1.55, .16, .65), .14), lambda x, y, z: .06 * np.sin(x * 8)), LEAF), mat(box((0, -.2, .55), (1.45, .24, .65), .16), LEATHER), mat(slab(shape([(-1.45, .02), (1.45, .02), (.9, -.2), (.55, -.48), (.2, -.2), (-.9, -.2)]), .3, 1.27, .04), FIRE), mat(box((0, -.75, .5), (1.4, .33, .65), .2), BRASS))

@piece('cupcake', 'Cupcake', H)
def _():
    sw = lambda y, r: ball((0, y, .55), (r, r * .42, r * .62)); return union(mat(bump(drum((0, -1.4, .55), (0, -.25, .55), .72, 1.02, edge=.05), lambda x, y, z: -.07 * groove((x * (1.15 - y * .25) + .15) % .32 - .16, .12)), GEM), mat(blend(.05, sw(.0, 1.18), sw(.45, .95), sw(.88, .65)), BONE), mat(ball((0, 1.3, .6), .33), WAX), *[mat(ball((x, y, z), (.13, .13, .1)), m) for x, y, z, m in ((-.6, .1, 1.17, WAX), (.1, .08, 1.28, LEAF), (.7, .05, 1.1, BRASS), (-.3, .52, 1.1, BRASS), (.4, .55, 1.08, WAX))])

@piece('gift', 'Gift box', H)
def _():
    b = union(box((0, -.6, .6), (1.2, .85, .6), .06), box((0, .4, .65), (1.35, .27, .65), .06))
    return union(mat(b, WAX), mat(union(box((0, -.6, .65), (.22, .87, .64), .04), box((0, .4, .7), (.22, .29, .68), .04)), BRASS), mirror(mat(curve([(.05, .7, .7), (.75, 1.5, .7), (1.05, .95, .7), (.1, .72, .7)], .22, .22, 6), BRASS)), mat(ball((0, .78, .85), (.25, .23, .25)), BRASS))

@piece('santa-hat', 'Santa hat', H)
def _(): return union(mat(blend(.1, curve([(0, -.6, .35), (.05, .4, .4), (.65, 1.2, .45), (1.45, .75, .5)], .95, .25, 8)), WAX), mat(bump(box((0, -.95, .75), (1.5, .45, .75), .4), lambda x, y, z: .05 * np.sin(x * 9) * np.sin(y * 9)), BONE), mat(bump(ball((1.6, .45, .55), .42), lambda x, y, z: .04 * np.sin(x * 11) * np.sin(y * 11)), BONE))

@piece('snowman', 'Snowman', H)
def _():
    return union(mat(union(ball((0, -1.05, .5), (1.05, .95, .75)), ball((0, .45, .5), (.75, .7, .65))), BONE), mirror(mat(ball((.26, .62, 1.05), (.12, .13, .1)), DARK)), mat(rod((0, .4, 1.1), (.35, .3, 1.4), .19, .08), FIRE), *[mat(ball((0, y, 1.23), (.13, .13, .1)), DARK) for y in (-.75, -1.2)], mat(union(drum((0, 1.0, .5), (0, 1.16, .5), .85, edge=.05), drum((0, 1.1, .5), (0, 1.9, .5), .55, .58, edge=.05)), DARK), mat(union(ball((0, -.18, .6), (.78, .19, .7)), rod((.35, -.25, 1.1), (.5, -.95, 1.1), .2)), WAX), mirror(mat(rod((.8, -.6, .5), (1.75, .1, .45), .19, .17), LEATHER)))

@piece('top-hat', 'Top hat', H)
def _(): return union(mat(blend(.06, drum((0, -.75, .55), (0, 1.35, .55), .85, 1.0, edge=.08), ball((0, -.8, .5), (1.7, .27, .7))), DARK), mat(drum((0, -.6, .55), (0, -.12, .55), .94), WAX))

@piece('cowboy-hat', 'Cowboy hat', H)
def _():
    crown = bump(blend(.1, slab(shape([(-1.0, -.6), (-.85, .85), (-.4, 1.05), (0, .85), (.4, 1.05), (.85, .85), (1.0, -.6)], 3), .1, .95, .25, .15)), lambda x, y, z: -.1 * groove(x, .25) * (y > .2))
    return union(mat(crown, LEATHER), mat(puff(shape([(-2.15, .35), (-1.6, -.35), (0, -.75), (1.6, -.35), (2.15, .35), (1.9, -.55), (0, -1.15), (-1.9, -.55)], 4), .45, .55, .4), LEATHER), mat(curve([(-1.0, -.35, .8), (0, -.52, 1.12), (1.0, -.35, .8)], .2, .2, 6), BRASS))

@piece('sheriff-star', "Sheriff's star", H)
def _(): return union(mat(wedge(spike(5, 1.6, .78), .3, .03, .5, .62), BRASS), *[mat(ball((1.65 * math.sin(a), 1.65 * math.cos(a), .35), .25), BRASS) for a in np.radians(range(0, 360, 72))], mat(ball((0, 0, .5), (.5, .5, .28)), STEEL))

@piece('horseshoe', 'Horseshoe', H)
def _():
    c = stroke([(-.85, -1.45), (-1.25, -.3), (-.95, .9), (0, 1.35), (.95, .9), (1.25, -.3), (.85, -1.45)], .36, .36)
    return union(cut(mat(slab(c, 0, .55, .1), STEEL), *[ball((s * x, y, .6), (.12, .12, .3)) for s in (-1, 1) for x, y in ((1.02, -1.0), (1.23, -.35), (1.17, .3), (.85, .88))], m=DARK))

@piece('heart', 'Heart', H)
def _():
    from marks import heart
    return mat(puff(heart, .35, .65, .9), WAX)

@piece('heart-flaming', 'Burning heart', H)
def _():
    from marks import heart
    f = lambda x, h, t: put(sym([(0, h), (.34, h * .45), (.26, 0), (0, -.15)], 3), x, .95, t)
    return union(mat(puff(either(f(-.45, 1.0, 14), f(0, 1.35, 0), f(.45, 1.0, -14)), .4, .3, .3), FIRE), move(mat(puff(heart, .4, .6, .9), WAX), 0, -.45, 0, size=.92), mat(bump(curve([(-1.25, -.05, .75), (0, -.55, 1.15), (1.25, -.05, .75)], .19, .19, 7), lambda x, y, z: .05 * np.sin(x * 14)), LEAF))

@piece('guitar', 'Electric guitar', H)
def _():
    g = shape([(-.35, .2), (-.75, .65), (-.95, .15), (-.75, -.35), (-1.05, -1.0), (-.6, -1.7), (.3, -1.75), (.95, -1.2), (.7, -.4), (.95, .5), (.6, .7), (.35, .2)], 3)
    return move(union(mat(puff(g, .4, .2, .3), WAX), mat(slab(rect(.21, 1.5, .05, 0, 1.25), .3, .78, .05), LEATHER), mat(slab([(-.24, 2.65), (.24, 2.65), (.34, 3.3), (-.1, 3.4), (-.34, 3.1)], .25, .68, .05), DARK), *[mat(box((0, y, .68), (.38, .12, .1), .03), DARK) for y in (-.25, -.7)], mat(box((0, -1.2, .68), (.4, .13, .12), .03), STEEL), mat(ball((.5, -1.15, .65), (.15, .15, .12)), BRASS), *[mat(ball((.42, y, .45), .18), STEEL) for y in (2.75, 3.1)]), .5, -.8, 0, turn=-32, size=.88)

@piece('music-note', 'Music notes', H)
def _(): return union(mat(slab(either(put(oval(.52, .38), -.95, -1.15, 20), put(oval(.52, .38), .85, -.85, 20), rect(.15, 1.15, .02, -.58, .0), rect(.15, 1.15, .02, 1.22, .3), shape([(-.73, 1.25), (1.37, 1.6), (1.37, .95), (-.73, .6)])), 0, .6, .1), DARK))

@piece('headphones', 'Headphones', H)
def _(): return union(mat(curve([(-1.3, -.3, .45), (-1.2, .95, .45), (0, 1.6, .45), (1.2, .95, .45), (1.3, -.3, .45)], .25, .25, 8), DARK), mirror(union(mat(box((1.3, -.7, .55), (.42, .72, .5), .25), WAX), mat(box((.95, -.7, .5), (.27, .6, .42), .2), DARK))))

@piece('camera', 'Camera', H)
def _():
    b = mat(slab(either(rect(1.65, 1.0, .2), rect(.6, .35, .1, 0, 1.0)), 0, .8, .1), DARK)
    return union(b, mat(slab(rect(1.67, .22, .08, 0, .72), 0, .86, .06), STEEL), mat(cut(drum((0, -.1, .6), (0, -.1, 1.3), .78, edge=.06), drum((0, -.1, 1.15), (0, -.1, 2), .56)), STEEL), mat(ball((0, -.1, .95), (.55, .55, .28)), GEM), mat(ball((-.18, .08, 1.18), (.12, .12, .07)), BONE), mat(drum((-1.15, .9, .4), (-1.15, 1.25, .4), .24), WAX), mat(box((1.15, .72, .85), (.25, .13, .08), .03), BONE))

@piece('pocket-watch', 'Pocket watch', H)
def _():
    d = mat(slab(circle(1.2, 0, -.35), 0, .62, .05), BONE); d = paint(d, either(*[put(rect(.05, .12), .98 * math.sin(a), -.35 + .98 * math.cos(a), -math.degrees(a)) for a in np.radians(range(0, 360, 30))], bar((0, -.35), (0, .32), .09), bar((0, -.35), (.45, -.62), .1)), DARK, .07)
    return union(d, mat(ring((0, -.35, .4), 1.32, .27), BRASS), mat(drum((0, 1.05, .4), (0, 1.4, .4), .24), BRASS), mat(ring((0, 1.7, .4), .38, .18), BRASS), *[mat(ring((.62 + .42 * k, 1.75 + .1 * (k % 2), .35), .25, .155), BRASS) for k in range(3)])

@piece('alarm-clock', 'Alarm clock', H)
def _():
    d = mat(slab(circle(1.0, 0, -.2), 0, .75, .05), BONE); d = paint(d, either(*[circle(.1, .78 * math.sin(a), -.2 + .78 * math.cos(a)) for a in np.radians(range(0, 360, 90))], bar((0, -.2), (0, .35), .09), bar((0, -.2), (.4, -.02), .1)), DARK, .07)
    return union(d, mat(ring((0, -.2, .5), 1.15, .28), WAX), mirror(mat(move(both(ball((0, 0, .5), (.58, .5, .5)), box((0, .5, 0), (3, .5, 3))), .8, 1.05, turn=-35), BRASS)), mat(rod((0, 1.0, .5), (0, 1.5, .5), .2), STEEL), mirror(mat(rod((.75, -1.15, .5), (1.05, -1.6, .45), .23, .19), DARK)))

@piece('padlock', 'Padlock', H)
def _(): return union(mat(curve([(-.7, .1, .5), (-.72, 1.0, .5), (0, 1.6, .5), (.72, 1.0, .5), (.7, .1, .5)], .25, .25, 8), STEEL), paint(mat(box((0, -.65, .6), (1.15, .9, .6), .18), BRASS), either(circle(.26, 0, -.5), shape([(-.12, -.6), (.12, -.6), (.2, -1.15), (-.2, -1.15)])), DARK, -.1), *[rivet(x, y, 1.2, .13, STEEL) for x in (-.88, .88) for y in (-1.27, -.03)])

@piece('bell', 'Bell', H)
def _(): return union(mat(blend(.08, ball((0, .75, .55), (.75, .75, .6)), drum((0, -.7, .55), (0, .8, .55), 1.0, .72), drum((0, -.95, .55), (0, -.65, .55), 1.4, 1.1, edge=.1)), BRASS), mat(ball((0, -1.1, .6), .38), LEATHER), mat(ring((0, 1.7, .5), .28, .18), BRASS), mat(both(drum((0, -.42, .55), (0, -.2, .55), 1.07), box((0, 0, 1), (3, 3, 3))), WAX))

@piece('trophy', 'Trophy cup', H)
def _():
    cup = both(ball((0, 1.05, .6), (1.0, 1.4, .7)), box((0, .3, 0), (3, .95, 3)), k=.04)
    c = mat(blend(.06, cup, drum((0, 1.05, .6), (0, 1.3, .6), 1.08, edge=.08), rod((0, -.4, .6), (0, -.9, .6), .24)), BRASS); c = paint(c, put(shape(spike(5, .42, .18)), 0, .55), BONE, .07)
    return union(c, mirror(mat(curve([(.9, 1.05, .5), (1.6, 1.0, .5), (1.4, .25, .5), (.62, -.02, .5)], .21, .19, 7), BRASS)), mat(union(box((0, -1.0, .6), (.65, .16, .5), .05), box((0, -1.4, .6), (.95, .3, .6), .06)), LEATHER), mat(box((0, -1.4, 1.2), (.5, .15, .06), .03), BRASS))

@piece('football', 'Football', H)
def _():
    b = mat(ball((0, 0, .5), (1.5, 1.5, .95)), BONE); pent = lambda x, y, r, t: put(shape(spike(5, r, r * .809)), x, y, t)
    g = either(pent(0, 0, .52, 0), *[put(shape([(-.42, -.1), (-.26, .5), (.26, .5), (.42, -.1), (0, -.34)]), 1.12 * math.sin(a), 1.12 * math.cos(a), -math.degrees(a)) for a in np.radians(range(36, 396, 72))])
    seams = either(*[bar((.5 * math.sin(a), .5 * math.cos(a)), (.98 * math.sin(a), .98 * math.cos(a)), 0) for a in np.radians(range(0, 360, 72))]); return score(paint(b, g, DARK, .03), seams, .09, .07)

@piece('basketball', 'Basketball', H)
def _(): return score(mat(ball((0, 0, .5), (1.5, 1.5, .95)), FIRE), either(bar((-2, 0), (2, 0), 0), bar((0, -2), (0, 2), 0), fold(lambda x, y: np.abs(np.hypot(x - 2.0, y) - 1.25))), .13, .12)

@piece('boxing-gloves', 'Boxing glove', H)
def _(): return move(union(mat(blend(.12, ball((-.1, .55, .6), (1.05, 1.0, .75)), ball((0, -.2, .55), (.85, .7, .65))), WAX), mat(blend(.05, curve([(.65, -.3, .9), (.95, .3, 1.0), (.65, .8, 1.1)], .33, .29, 5)), WAX), mat(drum((0, -1.5, .55), (0, -.7, .55), .8, .7, edge=.12), BONE), mat(drum((0, -1.1, .55), (0, -.92, .55), .8), DARK)), turn=16)

@piece('light-bulb', 'Light bulb', H)
def _(): return union(mat(blend(.3, ball((0, .55, .6), (1.1, 1.1, .75)), drum((0, -.75, .6), (0, 0, .6), .5, .62)), BRASS), mat(bump(drum((0, -1.45, .6), (0, -.7, .6), .5, edge=.08), lambda x, y, z: .06 * np.sin((y + x * .1) * 22)), STEEL), mat(ball((0, -1.5, .6), (.27, .22, .27)), DARK), mat(curve([(-.35, -.2, 1.1), (-.4, .55, 1.4), (-.13, .3, 1.42), (.13, .6, 1.42), (.4, .55, 1.4), (.35, -.2, 1.1)], .17, .17, 5), FIRE))

@piece('books', 'Stack of books', H)
def _():
    def bk(y, w, dx, m, h=.33): return union(mat(cut(box((dx, y, .6), (w, h, .6), .06), box((dx + .3, y, .85), (w, h - .13, .6), .02)), m), mat(box((dx + .12, y, .55), (w - .2, h - .12, .55), .02), PAPER))
    return union(bk(-1.1, 1.65, 0, WAX), bk(-.42, 1.45, -.1, GEM), bk(.25, 1.55, .1, LEAF), move(bk(0, 1.3, 0, LEATHER, .3), -.05, .92, 0, turn=8))

@piece('rubber-duck', 'Rubber duck', H)
def _(): return union(mat(blend(.12, ball((.25, -.65, .55), (1.4, .85, .75)), ball((-.55, .55, .65), (.75, .72, .65)), rod((1.2, -.4, .5), (1.75, .2, .45), .4, .15)), BRASS), mat(blend(.04, ball((.45, -.5, 1.1), (.65, .4, .28)), rod((.8, -.4, 1.1), (1.2, -.1, 1.0), .25, .15)), BRASS), mat(blend(.04, ball((-1.35, .45, .75), (.42, .16, .32)), ball((-1.3, .32, .72), (.32, .14, .28))), FIRE), mat(ball((-.8, .75, 1.2), (.14, .16, .1)), DARK))

@piece('teddy-bear', 'Teddy bear', H)
def _():
    f = lambda x, y, z: .025 * np.sin(x * 14) * np.sin(y * 14)
    return union(mat(bump(blend(.06, ball((0, -.7, .55), (.9, .95, .65)), ball((0, .75, .6), (.85, .75, .65)), mirror(ball((.68, 1.35, .5), (.32, .32, .3))), mirror(ball((1.0, -.35, .7), (.35, .52, .4))), mirror(ball((.75, -1.45, .8), (.48, .42, .5)))), f), LEATHER), mat(ball((0, .5, 1.12), (.38, .3, .25)), PAPER), mat(ball((0, .62, 1.35), (.14, .11, .1)), DARK), mirror(mat(ball((.32, .92, 1.15), (.11, .11, .09)), DARK)), mirror(mat(ball((.76, -1.45, 1.26), (.26, .24, .08)), PAPER)), mirror(mat(wedge([(0, -.02), (.5, .24), (.5, -.3)], 1.1, .05, .6, 1.35), WAX)), mat(ball((0, -.03, 1.28), (.15, .15, .12)), WAX))

@piece('house', 'House', H)
def _(): return union(mat(box((0, -.6, .45), (1.25, .9, .45), .04), PAPER), mat(slab([(-1.75, .15), (0, 1.55), (1.75, .15), (1.55, -.1), (-1.55, -.1)], 0, 1.0, .06), WAX), mat(box((.95, 1.05, .45), (.22, .5, .3), .04), STONE), mat(box((0, -.95, .92), (.3, .55, .07), .03), LEATHER), mat(ball((.17, -.95, 1.0), (.07, .07, .05)), BRASS), mirror(mat(box((.8, -.55, .92), (.25, .27, .06), .03), GEM)), mat(box((0, -1.55, .5), (1.6, .13, .5), .04), LEAF))

@piece('spanner-hammer', 'Hammer and spanner', H)
def _():
    sp = either(bar((0, -1.6), (0, 1.1), .24), without(circle(.62, 0, 1.55), rect(.25, .6, 0, 0, 2.0)), without(circle(.46, 0, -1.7), circle(.2, 0, -1.7)))
    ham = union(mat(rod((0, -2.1, .4), (0, 1.3, .4), .26, .22), LEATHER), mat(blend(.03, box((0, 1.45, .45), (.62, .32, .42), .08), drum((-.55, 1.45, .45), (-1.05, 1.45, .45), .42, edge=.06), rod((.5, 1.45, .45), (1.25, 1.2, .4), .33, .16)), STEEL))
    return union(move(mat(slab(sp, 0, .5, .1), STEEL), 0, 0, 0, turn=40), move(ham, 0, 0, .3, turn=-40))

@piece('car', 'Classic car', H)
def _():
    b = slab(shape([(-2.0, -.45), (-1.95, .1), (-1.15, .3), (-.65, .95), (.55, .95), (1.1, .3), (1.85, .15), (2.0, -.45)], 2), 0, .9, .2, .06)
    win = either(shape([(-.85, .32), (-.5, .78), (-.12, .78), (-.12, .32)]), shape([(.1, .32), (.1, .78), (.45, .78), (.8, .32)])); w = lambda x: union(mat(drum((x, -.5, .2), (x, -.5, 1.05), .46, edge=.08), DARK), mat(drum((x, -.5, .3), (x, -.5, 1.12), .24, edge=.05), STEEL))
    return union(paint(mat(b, GEM), win, BONE, -.05), w(-1.15), w(1.15), mat(box((0, -.42, .55), (.6, .09, .4), .04), STEEL), mat(ball((1.85, -.02, .6), (.18, .18, .25)), BRASS))

@piece('motorbike', 'Motorbike', H)
def _():
    w = lambda x: union(mat(ring((x, -.75, .45), .62, .23), DARK), mat(ball((x, -.75, .45), .27), STEEL), mat(union(*[rod((x - .5 * math.cos(a), -.75 - .5 * math.sin(a), .4), (x + .5 * math.cos(a), -.75 + .5 * math.sin(a), .4), .155) for a in (.3, 1.35, 2.4)]), STEEL))
    return union(w(-1.35), w(1.35), mat(union(rod((1.35, -.75, .65), (.8, .75, .65), .19), rod((-1.35, -.75, .6), (-.25, -.45, .6), .19)), STEEL), mat(blend(.06, box((-.05, -.45, .6), (.5, .38, .36), .1)), DARK), mat(blend(.08, ball((.3, .32, .65), (.72, .36, .42))), WAX), mat(blend(.08, ball((-.7, .15, .6), (.65, .2, .36)), rod((-1.1, .2, .55), (-1.55, .4, .5), .22, .17)), LEATHER), mat(curve([(.8, .75, .65), (.65, 1.1, .65), (.15, 1.15, .65)], .19, .18, 4), STEEL), mat(ball((1.05, .6, .7), .27), BRASS), mat(rod((-.1, -.75, .85), (-1.6, -.62, .85), .2), STEEL))

@piece('fish-hook', 'Fishing fly', H)
def _(): return union(mat(curve([(-1.4, .95, .4), (.4, .85, .4), (1.35, .2, .4), (.9, -.85, .4), (.0, -.8, .4), (-.15, -.2, .4)], .22, .19, 8), STEEL), mat(wedge([(-.38, -.45), (-.1, .25), (.15, -.42)], .2, .05, .8, .6), STEEL), mat(ring((-1.65, .97, .4), .24, .17), STEEL), mat(bump(rod((-.95, .93, .42), (.35, .85, .42), .3, .24), lambda x, y, z: .05 * np.sin(x * 20)), WAX), *[mat(rod((-.95, 1.0, .45), (x, y, .42), .22, .1), m) for x, y, m in ((.2, 1.85, GEM), (.75, 1.5, BRASS), (-.35, 2.0, BRASS))])

@piece('campfire', 'Campfire', H)
def _():
    from kit import PIECES
    lg = lambda s: union(mat(rod((-1.45 * s, -1.45, .5), (1.45 * s, -.85, .5), .3), LEATHER), mat(ball((-1.5 * s, -1.46, .5), (.17, .27, .27)), PAPER))
    return union(move(PIECES['flame'][2](), 0, .45, .1, size=.95), lg(1), lg(-1), *[mat(ball((x, -1.65, .4), (.3, .22, .35)), STONE) for x in (-1.0, -.35, .35, 1.0)])

@piece('tent', 'Tent and pine', H)
def _():
    from kit import PIECES
    return union(move(PIECES['pine'][2](), 1.35, .35, 0, size=.75), mat(slab([(-2.0, -1.2), (-.5, 1.2), (1.0, -1.2)], 0, .85, .06), FIRE), mat(slab([(-1.0, -1.2), (-.5, .55), (.0, -1.2)], .5, .95, .03), DARK), mirror_at(-.5, mat(rod((-.42, 1.05, .6), (-.7, 1.65, .5), .19), LEATHER)), mat(box((0, -1.32, .35), (2.2, .14, .45), .05), LEAF))
def mirror_at(c, f): return lambda x, y, z: f(c - np.abs(x - c), y, z)

@piece('masks', 'Comedy and tragedy', H)
def _():
    def mask(m, up):
        g = sym([(0, 1.1), (.7, 1.05), (.95, .5), (.7, -.6), (0, -1.2)], 3); f = mat(puff(g, .4, .4, .6), m)
        mouth = stroke([(-.45, -.35), (0, -.35 - .32 * up), (.45, -.35)], .13, .13, 6); e = fold(put(oval(.25, .13), .38, .3, 18 * up))
        return cut(f, slab(either(mouth, e), .3, 3, .02), m=DARK)
    return union(move(mask(BONE, 1), -.65, .3, .3, turn=14), move(mask(BRASS, -1), .75, -.3, 0, turn=-14), *[mat(curve([(x, y, .3), (x + .35 * s, y - .6, .3), (x + .05 * s, y - 1.2, .3)], .2, .16, 5), WAX) for x, y, s in ((-1.55, .0, -1), (1.6, -.1, 1))])

@piece('thread', 'Thread and needle', H)
def _():
    sp = union(*[mat(drum((-.45, y, .6), (-.45, y + .28, .6), .95, edge=.06), LEATHER) for y in (-1.45, .85)], mat(bump(drum((-.45, -1.2, .6), (-.45, .9, .6), .7), lambda x, y, z: .05 * np.cos(y * 22)), WAX))
    return union(sp, move(mat(cut(rod((0, -1.7, .4), (0, 1.5, .4), .16, .24), box((0, 1.2, .6), (.09, .25, .5))), STEEL), 1.15, .1, .1, turn=-14), mat(curve([(.2, -.9, .75), (.75, -1.35, .5), (1.2, -.4, .5), (1.4, 1.1, .5)], .17, .16, 6), WAX))
