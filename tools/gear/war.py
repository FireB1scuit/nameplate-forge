"""Machines and gear of the last two centuries of war."""
from sdf import *
from kit import piece, wings_of
from grim import rivet, shell, star, cog, small_skull
M = 'War and machines'

@piece('steel-helmet', 'Steel helmet', M)
def _():
    h = mat(blend(.06, both(ball((0, .1, .5), (1.4, 1.35, .85)), box((0, 1.2, 0), (3, 1.3, 3))), both(ball((0, -.05, .5), (1.75, .42, .85)), box((0, .1, 0), (3, .4, 3)))), LEAF)
    h = paint(h, put(shape(spike(5, .52, .22)), 0, .55), BONE, .07)
    return union(h, mirror(mat(curve([(1.15, -.15, .8), (.95, -.95, .75), (.0, -1.35, .8)], .19, .19, 6), LEATHER)))

@piece('tank', 'Tank', M)
def _():
    tr = mat(cut(slab(shape([(-1.9, -.45), (-1.5, -1.15), (1.4, -1.15), (1.95, -.45), (1.6, -.05), (-1.65, -.05)], 2), 0, .85, .1), *[drum((x, -.62, .7), (x, -.62, 2), .27) for x in (-1.2, -.4, .4, 1.2)]), DARK)
    return union(tr, *[mat(drum((x, -.62, .3), (x, -.62, .88), .21), STEEL) for x in (-1.2, -.4, .4, 1.2)], mat(slab([(-1.75, -.05), (-1.55, .4), (1.3, .4), (1.85, -.05)], 0, .7, .08), LEAF), mat(slab(shape([(-1.0, .35), (-.85, 1.05), (.45, 1.05), (.75, .35)], 0), .1, .95, .15), LEAF), mat(rod((.5, .72, .6), (2.3, .95, .6), .19), LEAF), mat(drum((2.15, .93, .6), (2.45, .97, .6), .28), DARK), move(mat(wedge(spike(5, .3, .13), 0, .05, .8, .25), BONE), -.25, .68, .88), mat(box((-.35, 1.15, .5), (.3, .14, .3), .05), LEAF))

@piece('first-tank', 'Landship', M)
def _():
    g = shape([(-2.0, -.35), (-1.2, -1.0), (1.35, -1.0), (2.1, .55), (1.75, .95), (.6, .75), (-1.6, .15)], 0); rim = inside(g, lambda x, y: -grow(g, -.28)(x, y))
    b = bump(paint(mat(slab(g, 0, .75, .06), LEATHER), rim, DARK, .1), lambda x, y, z: .05 * np.sin((x + y) * 13) * (rim(x, y) < 0))
    return union(b, mat(box((.15, -.05, .85), (.5, .4, .35), .1), LEATHER), mat(rod((.3, -.05, 1.0), (1.45, -.05, 1.05), .19), STEEL), *[rivet(x, y, .75, .11, STEEL) for x, y in ((-1.2, -.35), (-.75, -.5), (1.1, .25), (1.35, .45), (-.6, .05))])

@piece('field-gun', 'Field gun', M)
def _():
    return union(mat(rod((-.6, .15, .8), (2.2, 1.0, .8), .24, .19), STEEL), mat(drum((2.0, .94, .8), (2.35, 1.05, .8), .3), DARK), mat(slab([(.1, -.5), (.55, .95), (.95, 1.05), (.65, -.6)], .2, 1.0, .06), LEAF), mat(rod((-.4, -.2, .5), (-2.2, -1.3, .4), .25, .2), LEAF), mat(ring((0, -.5, .85), .72, .21), LEATHER), mat(union(*[rod((-.62 * math.cos(a), -.5 - .62 * math.sin(a), .8), (.62 * math.cos(a), -.5 + .62 * math.sin(a), .8), .17) for a in (.3, 1.35, 2.4)]), LEATHER), mat(ball((0, -.5, 1.0), .26), STEEL))

@piece('jet', 'Jet fighter', M)
def _():
    b = mat(slab(sym([(0, 2.3), (.24, 1.5), (.32, .7), (.42, -1.6), (0, -1.75)], 0), .05, .75, .18, .15), STEEL)
    w = mirror(union(mat(slab(shape([(.3, .75), (1.9, -.75), (1.9, -1.15), (.3, -.95)]), .05, .45, .06), STEEL), mat(slab(shape([(.3, -1.2), (1.05, -1.75), (1.05, -2.1), (.3, -1.85)]), .05, .45, .06), STEEL)))
    return move(union(b, w, mat(ball((0, 1.0, .8), (.2, .5, .25)), GEM), mirror(mat(drum((.2, -2.05, .4), (.2, -1.5, .4), .24), DARK)), mat(slab(rect(.09, .5, .03, 0, -1.2), .5, 1.15, .04), STEEL), mirror(mat(ball((1.2, -.45, .42), (.2, .2, .08)), WAX))), turn=-30)

@piece('biplane', 'Propeller plane', M)
def _():
    b = mat(slab(sym([(0, 1.35), (.38, 1.2), (.4, .4), (.17, -1.7), (0, -1.75)], 0), .05, .85, .18, .1), WAX)
    return move(union(b, mat(slab(rect(2.0, .42, .25, 0, .5), .1, .6, .07), WAX), mat(slab(rect(.8, .24, .15, 0, -1.55), .1, .5, .06), WAX), mat(slab(rect(1.25, .13, .1, 0, 1.6), .3, .62, .05), LEATHER), mat(ball((0, 1.55, .5), (.28, .32, .3)), STEEL), mat(ball((0, .15, .85), (.21, .3, .2)), DARK), mirror(union(mat(slab(circle(.32, 1.35, .5), .3, .72, .04), BONE), mat(slab(circle(.16, 1.35, .5), .3, .8, .03), GEM)))), turn=-24)

@piece('propeller', 'Propeller', M)
def _():
    bl = shape([(-.12, .1), (-.4, .9), (-.38, 1.7), (0, 2.2), (.25, 1.8), (.22, .8), (.14, .1)], 3)
    return union(mat(puff(fan(bl, 3), .25, .25, .3), LEATHER), mat(ball((0, 0, .4), (.48, .48, .5)), BRASS), *[mat(slab(put(rect(.26, .11, .03), 1.72 * math.sin(a), 1.72 * math.cos(a), -math.degrees(a)), .2, .62, .04), BRASS) for a in np.radians([0, 120, 240])])

@piece('pilot-wings', "Pilot's wings", M)
def _(): return union(move(wings_of(4, 2.0, .34, BRASS), 0, 0), mat(slab(sym([(0, .85), (.62, .75), (.62, -.1), (0, -.85)], 0), .1, .8, .12), WAX), move(mat(wedge(spike(5, .42, .17), 0, .05, .8, .25), BONE), 0, .15, .74))

@piece('bomb', 'Falling bomb', M)
def _():
    b = both(ball((0, -.25, .55), (.75, 1.6, .7)), box((0, -1, 0), (3, 2.0, 3)))
    return move(union(mat(b, LEAF), mat(drum((0, .7, .55), (0, 1.3, .55), .5, .28), LEAF), mirror(mat(slab([(.1, .9), (.75, 1.35), (.75, 2.0), (.1, 1.7)], .3, .75, .04), STEEL)), mat(slab(rect(.1, .5, .03, 0, 1.45), .3, 1.15, .04), STEEL), mat(both(bump(ball((0, -.25, .55), (.75, 1.6, .7)), lambda x, y, z: .06), box((0, -.35, 0), (3, .13, 3))), BRASS), mat(ball((0, -1.8, .55), (.2, .24, .2)), BRASS)), turn=-22)

@piece('round-bomb', 'Round bomb', M)
def _():
    return union(mat(ball((-.2, -.45, .65), (1.25, 1.25, .8)), DARK), mat(drum((.42, .45, .7), (.68, .85, .7), .4), STEEL), mat(curve([(.62, .8, .7), (.85, 1.3, .65), (1.35, 1.35, .6)], .2, .18, 5), PAPER), move(mat(wedge(spike(8, .62, .28), .25, .05, .8, .65), FIRE), 1.5, 1.4), mat(ball((1.5, 1.4, .6), (.24, .24, .2)), BRASS), mat(move(ball((0, 0, 0), (.16, .36, .08)), -.75, .0, 1.32, turn=-38), BONE))

@piece('dynamite', 'Dynamite', M)
def _():
    st = [mat(drum((x, -1.3, z), (x, .85, z), .36, edge=.06), WAX) for x, z in ((-.72, .4), (.72, .4), (0, .55), (-.36, .85), (.36, .85))]
    fuse = mat(curve([(0, .8, .6), (.05, 1.3, .6), (.55, 1.5, .55), (.85, 1.95, .5)], .19, .18, 5), PAPER)
    return union(*st, *[mat(box((0, y, .65), (1.12, .16, .62), .1), DARK) for y in (-.75, .3)], fuse, move(mat(wedge(spike(6, .5, .24), .2, .05, .8, .6), FIRE), .95, 2.05))

@piece('rifle', 'Rifle', M)
def _(): return move(rifle(), turn=32)
def rifle():
    stock = shape([(-2.5, -.75), (-2.4, .0), (-1.2, .25), (1.2, .22), (1.2, -.06), (-.6, -.12), (-1.0, -.4), (-1.6, -.5)], 0)
    return union(mat(slab(stock, 0, .65, .12, .08), LEATHER), mat(rod((-.9, .3, .4), (2.6, .3, .4), .21), STEEL), mat(ring((-.6, -.28, .32), .24, .16), STEEL), mat(rod((-.75, .32, .6), (-.95, -.02, .85), .18), STEEL), mat(ball((-.95, -.05, .85), .22), STEEL), mat(drum((1.0, .15, .35), (1.2, .15, .35), .35), BRASS), mat(box((2.4, .52, .4), (.12, .14, .15), .03), STEEL))

@piece('rifles', 'Crossed rifles', M)
def _(): return union(move(rifle(), 0, 0, .25, turn=40, size=.9), move(lambda x, y, z, f=rifle(): f(-x, y, z), 0, 0, 0, turn=-40, size=.9))

@piece('assault-rifle', 'Assault rifle', M)
def _():
    g = [slab(shape([(-2.4, .3), (-1.0, .38), (-1.0, -.05), (-1.6, -.18), (-2.4, -.62)]), 0, .55, .1), slab(rect(.95, .34, .06, -.1, .2), 0, .75, .08), slab(shape([(-.75, -.05), (-.35, -.05), (-.55, -.95), (-.98, -.95)]), .05, .6, .08)]
    return move(union(mat(g[0], DARK), mat(g[1], DARK), mat(g[2], LEATHER), mat(slab(shape([(.0, .0), (.5, .0), (.85, -1.0), (.38, -1.15)], 0), .05, .6, .07), STEEL), mat(slab(rect(.55, .27, .1, 1.35, .2), 0, .62, .08), LEATHER), mat(rod((1.8, .22, .38), (2.7, .22, .38), .2), STEEL), mat(drum((2.55, .22, .38), (2.85, .22, .38), .27), DARK), mat(box((2.0, .55, .38), (.12, .24, .14), .03), DARK), mat(box((-.25, .72, .4), (.48, .17, .24), .06), DARK)), turn=24)

@piece('revolver', 'Revolver', M)
def _():
    return move(union(mat(slab(rect(1.1, .24, .05, 1.0, .55), .1, .8, .08), STEEL), mat(rod((.0, .22, .4), (1.6, .22, .4), .2), STEEL), mat(slab(shape([(-1.05, .85), (.2, .85), (.2, -.12), (-.9, -.12)], 0), .1, .7, .08), STEEL), mat(bump(drum((-.55, .35, .5), (.2, .35, .5), .52, edge=.06), lambda x, y, z: -.09 * groove((y - .35) % .4 - .2, .13)), STEEL), mat(score(slab(shape([(-1.05, .75), (-.7, -.1), (-1.0, -1.45), (-1.75, -1.35), (-1.5, -.1)], 2), 0, .7, .14, .08), lambda x, y: (x * .7 + y) % .3 - .15, .06, .04), LEATHER), mat(ring((-.35, -.4, .4), .33, .16), STEEL), mat(rod((-1.0, .85, .4), (-1.35, 1.15, .4), .21), STEEL), mat(box((1.95, .85, .45), (.1, .13, .14), .03), STEEL)), turn=14)

@piece('ammo-box', 'Ammunition box', M)
def _():
    b = mat(box((0, -.45, .65), (1.5, .85, .65), .08), LEAF); b = paint(b, put(shape(spike(5, .5, .2)), 0, -.5), BONE, .06)
    r = [union(mat(drum((x, .3, .6), (x, .85, .6), .22), BRASS), mat(rod((x, .85, .6), (x, 1.15, .6), .22, .06), WAX)) for x in (-1.1, -.55, 0, .55, 1.1)]
    return union(b, *r, mat(box((0, .38, .4), (1.55, .16, .4), .05), DARK), mirror(mat(box((1.05, .25, 1.0), (.17, .3, .38), .05), STEEL)))

@piece('shell-crossed', 'Shells and skull', M)
def _(): return union(move(shell(3.4, .5, .5), .9, -.95, 0, turn=40), move(shell(3.4, .5, .5), -.9, -.95, 0, turn=-40), small_skull(0, .1, .35, .62))

@piece('machine-gun', 'Machine gun', M)
def _():
    j = mat(bump(drum((-.1, .55, .7), (1.7, .55, .7), .38), lambda x, y, z: -.07 * groove((x) % .34 - .17, .1)), LEAF)
    legs = [mat(rod((-.3, .3, .6), (x, -1.45, z), .22, .19), DARK) for x, z in ((-1.7, .35), (1.0, .35), (-.35, .55))]
    return union(*legs, j, mat(box((-.75, .55, .65), (.75, .35, .5), .1), LEAF), mat(rod((1.6, .55, .7), (2.3, .55, .7), .2), STEEL), mat(rod((-1.4, .75, .6), (-1.9, .95, .6), .2), LEATHER), mat(rod((-1.4, .35, .6), (-1.9, .2, .6), .2), LEATHER), *[mat(rod((-.62 + .28 * k, .02 - .09 * k, .95), (-.62 + .28 * k, -.42 - .09 * k, .95), .17), BRASS) for k in range(4)], mat(box((-.4, .98, .65), (.22, .15, .2), .04), DARK))

@piece('binoculars', 'Binoculars', M)
def _():
    s = mirror(union(mat(drum((.62, -1.2, .55), (.52, .55, .55), .62, .45, edge=.08), DARK), mat(drum((.63, -1.35, .55), (.62, -1.05, .55), .7), STEEL), mat(drum((.5, .5, .55), (.48, 1.1, .55), .34), STEEL), mat(drum((.48, 1.0, .55), (.48, 1.25, .55), .42), DARK)))
    return union(s, mat(rod((0, -.6, .55), (0, .65, .55), .21), STEEL), mirror(mat(curve([(.95, .4, .4), (1.6, .9, .35), (1.3, 1.7, .3), (0, 1.95, .3)], .19, .19, 6), LEATHER)))

@piece('parachute', 'Parachute', M)
def _():
    c = lambda x, y, z: ((np.maximum(np.hypot(x / 1.7, (y - .3) / 1.5) - 1, -(y - .35 - .16 * np.abs(np.sin(x * 3.7 / 1.0)))) * 1.0) * .8, 0)
    dome = lambda x, y, z: (np.maximum(c(x, y, z)[0], (z - .35 - .55 * np.sqrt(np.clip(1 - np.hypot(x / 1.75, (y - .3) / 1.55) ** 2, 0, 1)) + .08 * groove((np.arctan2(x, y + 1.2) * 5) % 1 - .5, .12)) * .6), np.where(np.floor(np.arctan2(x, y + 1.2) * 5) % 2 == 0, BONE, FIRE))
    return union(dome, *[mat(rod((x, .5, .3), (x * .1, -1.2, .35), .19), PAPER) for x in (-1.5, -.5, .5, 1.5)], mat(box((0, -1.45, .45), (.42, .36, .42), .06), LEATHER), mat(union(box((0, -1.45, .5), (.45, .1, .42), .02), box((0, -1.45, .5), (.1, .4, .42), .02)), STEEL))

@piece('piston', 'Crossed pistons', M)
def _():
    p = lambda: union(mat(bump(drum((0, .75, .5), (0, 1.75, .5), .58, edge=.06), lambda x, y, z: -.07 * groove((y - 1.35) % .24 - .12, .07) * (y > 1.2)), STEEL), mat(slab(either(shape([(-.2, .8), (-.28, -1.2), (.28, -1.2), (.2, .8)]), circle(.52, 0, -1.5)), .1, .7, .1), STEEL), mat(slab(circle(.24, 0, -1.5), .3, .85, .04), DARK), mat(ball((0, 1.0, 1.0), (.2, .2, .12)), DARK))
    return union(move(p(), .1, .05, .25, turn=38), move(p(), -.1, .05, 0, turn=-38))

@piece('spark-plug', 'Spark plug', M)
def _():
    return move(union(mat(bump(drum((0, .1, .5), (0, 1.5, .5), .42, .32), lambda x, y, z: .05 * np.cos(y * 18)), BONE), mat(drum((0, 1.45, .5), (0, 1.95, .5), .26), STEEL), mat(both(drum((0, -.4, .5), (0, .15, .5), .72), lambda x, y, z: (np.maximum(np.abs(x) - .68, z - 1.05), 0)), STEEL), mat(bump(drum((0, -1.4, .5), (0, -.4, .5), .46), lambda x, y, z: .05 * np.sin(y * 20)), STEEL), mat(rod((0, -1.35, .5), (0, -1.75, .5), .2), BRASS), mat(curve([(.36, -1.35, .5), (.42, -1.9, .5), (.0, -2.05, .5)], .19, .19, 5), STEEL)), 0, 0, turn=-25)

@piece('wings-star', 'Winged wheel', M)
def _():
    return union(move(wings_of(4, 1.95, .34, STEEL), 0, .1), mat(cut(slab(circle(1.0), 0, .8, .15), slab(circle(.6), .5, 3, .04)), DARK), mat(slab(circle(.62), 0, .62, .03), STEEL), mat(union(*[slab(put(rect(.09, .58), 0, 0, t), .3, .85, .04) for t in (0, 60, 120)]), STEEL), mat(ball((0, 0, .8), (.2, .2, .15)), BRASS))

@piece('steam-engine', 'Steam locomotive', M)
def _():
    wh = lambda x, r: union(mat(ring((x, -1.25 + r, .75), r - .17, .19), DARK), mat(union(*[rod((x - (r - .2) * math.cos(a), -1.25 + r - (r - .2) * math.sin(a), .7), (x + (r - .2) * math.cos(a), -1.25 + r + (r - .2) * math.sin(a), .7), .16) for a in (0, 1.05, 2.1)]), WAX), mat(ball((x, -1.25 + r, .85), .2), BRASS))
    return union(mat(drum((-.7, .15, .6), (1.6, .15, .6), .55, edge=.06), LEAF), *[mat(drum((x, .15, .6), (x + .14, .15, .6), .6), BRASS) for x in (-.2, .55, 1.4)], mat(slab([(-1.95, -.55), (-1.95, 1.2), (-.65, 1.2), (-.65, -.55)], 0, 1.0, .06), LEAF), mat(box((-1.3, 1.3, .55), (.85, .14, .6), .05), DARK), mat(box((-1.3, .65, 1.02), (.36, .27, .06), .03), DARK), mat(drum((1.15, .6, .6), (1.15, 1.35, .6), .22, .34), DARK), mat(ball((.2, .75, .6), (.27, .27, .27)), BRASS), mat(box((-.1, -.5, .5), (1.9, .14, .5), .04), WAX), wh(-1.25, .55), wh(-.1, .55), wh(1.05, .42), mat(slab([(1.7, -.45), (2.3, -1.2), (1.6, -1.2)], .2, .8, .06), DARK))
