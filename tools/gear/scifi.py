"""Space, robots and far futures."""
from sdf import *
from kit import piece
from grim import rivet, cog, small_skull
R = 'Space and robots'

@piece('ray-gun', 'Ray gun', R)
def _():
    body = mat(blend(.06, ball((-.45, .55, .6), (1.0, .6, .6)), rod((.2, .55, .6), (1.5, .55, .6), .28, .2)), WAX)
    fins = [mat(drum((x, .55, .6), (x + .16, .55, .6), r), BRASS) for x, r in ((.45, .58), (.8, .48), (1.12, .39))]
    return union(body, *fins, mat(ball((1.75, .55, .6), .3), LEAF), mat(slab([(-1.0, .3), (-.35, .2), (-.55, -1.35), (-1.35, -1.35)], .1, .8, .15), DARK), mat(ring((-.15, -.12, .5), .3, .17), BRASS), mat(ball((-.55, .6, 1.05), (.35, .3, .2)), GEM), mat(wedge([(-1.35, .6), (-1.9, 1.45), (-.75, 1.0)], .35, .05, .8, .7), BRASS))

def blade(m, L=2.9):
    hilt = mat(bump(drum((0, -1.5, .45), (0, 0, .45), .3), lambda x, y, z: -.06 * groove((y + 1.4) % .3 - .15, .1) * (y < -.6)), STEEL)
    return union(hilt, mat(drum((0, -.12, .45), (0, .1, .45), .38), DARK), mat(drum((0, -1.62, .45), (0, -1.42, .45), .36), DARK), mat(box((.26, -.42, .5), (.13, .2, .15), .04), WAX), mat(rod((0, .1, .45), (0, L, .45), .24), m))

@piece('energy-sword', 'Energy sword', R)
def _(): return move(blade(GEM), -.4, -.55, 0, turn=-35)

@piece('energy-swords', 'Crossed energy swords', R)
def _(): return union(move(blade(GEM), -.55, -.55, .15, turn=-38), move(blade(WAX), .55, -.55, 0, turn=38))

@piece('energy-staff', 'Double energy staff', R)
def _():
    h = mat(bump(drum((0, -.75, .45), (0, .75, .45), .31), lambda x, y, z: -.06 * groove((y + .75) % .3 - .15, .1)), STEEL)
    return move(union(h, *[mat(drum((0, y - .1, .45), (0, y + .1, .45), .38), DARK) for y in (-.72, 0, .72)], mat(rod((0, .8, .45), (0, 2.6, .45), .24), WAX), mat(rod((0, -.8, .45), (0, -2.6, .45), .24), WAX)), turn=-40)

@piece('trooper-helmet', 'Trooper helmet', R)
def _():
    h = blend(.1, ball((0, .35, .5), (1.12, 1.15, .75)), box((0, -.6, .55), (.95, .62, .6), .3))
    h = cut(mat(h, BONE), mirror(slab(shape([(.12, .3), (.8, .5), (.92, .12), (.3, -.08)], 2), .6, 3, .03)), m=DARK)
    h = paint(h, either(*[rect(.055, .16, .02, x, -.85) for x in (-.4, -.2, 0, .2, .4)]), DARK, -.08, .04); h = paint(h, fold(rect(.42, .07, .03, .45, .82)), DARK, .04)
    return union(h, mirror(mat(drum((.72, -.72, .9), (.78, -.75, 1.25), .26), STEEL)), mat(wedge(sym([(0, -.2), (.2, -.35), (.32, -.62), (0, -.6)]), 1.0, .05, .8, 1.35), BONE), mirror(mat(ball((1.08, -.1, .5), (.17, .4, .3)), DARK)))

@piece('dark-helmet', 'Black masked helmet', R)
def _():
    dome = mat(ball((0, .55, .45), (1.15, 1.05, .8)), DARK); skirt = mat(slab(sym([(0, .7), (1.15, .6), (1.3, -.3), (1.75, -1.35), (.95, -1.55), (.8, -.6), (0, -.4)], 2), 0, .75, .15), DARK)
    face = blend(.06, slab(sym([(0, .35), (.72, .3), (.82, -.4), (.45, -1.25), (0, -1.35)]), .3, 1.0, .12), wedge(sym([(0, -.15), (.32, -.75), (.42, -1.15), (0, -1.2)]), .95, .05, .8, 1.4), mirror(rod((.12, .28, 1.12), (.75, .12, .95), .17)))
    face = cut(mat(face, STEEL), mirror(slab(shape([(.14, .1), (.62, .06), (.66, -.25), (.3, -.32)], 2), .8, 3, .02)), m=DARK); face = paint(face, either(*[rect(.05, .22, .02, x, -.88) for x in (-.2, 0, .2)]), DARK, -.08, .04)
    return union(skirt, dome, face, mat(rod((0, 1.45, .7), (0, .5, 1.28), .16), DARK))

@piece('visor-helmet', "Bounty hunter's helmet", R)
def _():
    h = mat(blend(.08, ball((0, .55, .5), (1.12, 1.0, .75)), box((0, -.45, .5), (1.1, .95, .7), .28)), STEEL)
    h = cut(h, slab(either(shape([(-.95, .35), (.95, .35), (.9, -.05), (.17, -.12), (-.17, -.12), (-.9, -.05)]), rect(.19, .75, .03, 0, -.65)), .8, 3, .03), m=DARK); h = score(h, lambda x, y: np.where(y < -.2, np.abs(np.abs(x) - .75), 9), .09, .07)
    return union(h, mat(rod((1.2, -.2, .5), (1.2, 1.75, .5), .19), DARK), mat(box((1.18, -.1, .5), (.19, .42, .3), .05), DARK), mat(drum((-1.08, .1, .5), (-1.3, .1, .5), .32), DARK), mat(ball((0, .9, 1.12), (.24, .24, .12)), WAX))

@piece('dome-droid', 'Dome-headed droid', R)
def _():
    b = mat(drum((0, -1.15, .5), (0, .55, .5), .95, edge=.08), BONE); b = paint(b, either(rect(.32, .16, .03, -.35, .15), rect(.17, .5, .03, .45, -.35), rect(.32, .12, .03, -.35, -.35)), GEM, .05); b = score(b, lambda x, y: y - .42, .07, .06)
    dome = mat(both(ball((0, .55, .5), (.95, .98, .8)), box((0, 1.6, 0), (3, 1.05, 3))), STEEL); dome = paint(dome, either(rect(.2, .12, .02, -.52, .85), rect(.2, .12, .02, .52, .85), rect(.75, .06, .02, 0, 1.28)), GEM, .05)
    leg = mirror(union(mat(slab(shape([(1.0, .45), (1.45, .4), (1.4, -1.1), (1.02, -1.1)]), .1, .75, .1), BONE), mat(slab([(.9, -1.1), (1.5, -1.1), (1.7, -1.6), (.75, -1.6)], .1, .85, .08), STEEL)))
    return union(b, dome, leg, mat(ball((.0, 1.0, 1.15), (.21, .21, .16)), DARK), mat(drum((0, -1.4, .5), (0, -1.1, .5), .5, .75), STEEL))

@piece('robot', 'Tin robot', R)
def _():
    head = cut(mat(box((0, 1.05, .5), (.72, .52, .5), .1), STEEL), slab(rect(.45, .09, .02, 0, .78), .9, 3, .01), m=DARK)
    body = mat(box((0, -.35, .55), (.95, .78, .55), .1), STEEL)
    body = paint(body, rect(.62, .42, .05, 0, -.25), GEM, .06)
    return union(head, body, *[mat(ball((x, 1.2, 1.0), (.2, .2, .12)), FIRE) for x in (-.33, .33)], mat(rod((0, 1.5, .5), (0, 1.95, .5), .19), BRASS), mat(ball((0, 2.05, .5), .25), WAX), mat(drum((0, .4, .5), (0, .6, .5), .4), DARK), mirror(mat(union(curve([(.95, .1, .5), (1.45, -.15, .5), (1.4, -.8, .5)], .23, .2, 5), cut(ball((1.4, -1.05, .5), .34), box((1.4, -1.4, .5), (.12, .3, 2)))), BRASS)), mirror(mat(drum((.48, -1.7, .5), (.48, -1.1, .5), .3), DARK)), mirror(mat(box((.52, -1.8, .55), (.42, .2, .5), .08), STEEL)), *[mat(ball((x, -.3, 1.18), (.14, .14, .09)), m) for x, m in ((-.35, WAX), (0, BRASS), (.35, LEAF))])

@piece('robot-skull', 'Machine skull', R)
def _():
    from grim import skull
    k = skull(); m = lambda x, y, z: (k(x, y, z)[0], STEEL)
    m = score(m, either(bar((0, 1.6), (0, .5), 0), fold(bar((1.4, .7), (.6, .75), 0))), .1, .08)
    return union(m, mirror(mat(ball((.42, .02, .88), (.21, .2, .16)), WAX)), mirror(mat(drum((1.0, .1, .45), (1.3, .1, .45), .34), DARK)), mirror(mat(curve([(.85, -.35, .6), (.8, -.9, .7), (.45, -1.2, .8)], .17, .17, 5), DARK)))

@piece('mech', 'Walking war machine', R)
def _():
    cab = cut(mat(slab(sym([(0, 1.55), (.75, 1.45), (1.0, .8), (.8, .1), (0, -.05)]), .1, 1.05, .18), LEAF), slab(sym([(0, 1.2), (.55, 1.12), (.62, .82), (0, .75)]), .9, 3, .02), m=FIRE)
    gun = mirror(union(mat(box((1.45, .75, .5), (.36, .42, .42), .1), STEEL), mat(union(rod((1.32, .5, .75), (1.32, -.4, .8), .18), rod((1.62, .5, .75), (1.62, -.4, .8), .18)), DARK), mat(drum((.95, .75, .5), (1.2, .75, .5), .24), DARK)))
    leg = mirror(union(mat(rod((.45, -.1, .5), (.95, -.75, .6), .28, .25), STEEL), mat(rod((.95, -.75, .6), (.65, -1.5, .5), .25, .2), DARK), mat(ball((.95, -.75, .65), .32), LEAF), mat(slab([(.3, -1.5), (1.05, -1.5), (1.25, -1.85), (.12, -1.85)], 0, .8, .08), STEEL)))
    return union(cab, gun, leg, mat(box((0, -.12, .5), (.5, .2, .4), .08), DARK))

@piece('rocket', 'Rocket', R)
def _():
    b = lambda x, y, z: ((np.hypot(x, z - .5) - .72 * np.sqrt(np.clip(1 - ((y - .1) / 1.95) ** 2, .0004, 1))) * .75, np.where(y > 1.05, WAX, BONE))
    b = both(b, box((0, .6, .5), (3, 1.8, 3)))
    fin = mirror(mat(slab(shape([(.45, -.2), (1.25, -1.0), (1.3, -1.75), (.5, -1.15)], 2), .2, .7, .08), WAX))
    flame = union(mat(puff(sym([(0, -1.1), (.42, -1.2), (.35, -1.75), (0, -2.4)], 2), .3, .25, .3), FIRE), mat(puff(sym([(0, -1.1), (.22, -1.2), (0, -1.9)], 2), .55, .2, .2), BRASS))
    return move(union(b, fin, flame, mat(ring((0, .45, 1.12), .33, .16), STEEL), mat(ball((0, .45, 1.08), (.3, .3, .12)), GEM), mat(slab(rect(.13, .5, .05, 0, -.85), .6, 1.2, .05), WAX)), turn=-28)

@piece('flying-saucer', 'Flying saucer', R)
def _():
    d = mat(ball((0, .35, .45), (2.0, .55, .6)), STEEL); dome = mat(both(ball((0, .6, .5), (.85, .85, .55)), box((0, 1.6, 0), (3, 1.1, 3))), GEM)
    beam = mat(slab([(-.5, 0), (.5, 0), (1.25, -1.75), (-1.25, -1.75)], 0, .3, .04), BRASS)
    return union(beam, d, dome, *[mat(ball((x, .22 + .02 * x * x, 1.02 - .11 * x * x), (.17, .17, .12)), m) for x, m in ((-1.45, WAX), (-.75, FIRE), (0, WAX), (.75, FIRE), (1.45, WAX))])

@piece('planet', 'Ringed planet', R)
def _():
    p = mat(bump(ball((0, 0, .55), (1.12, 1.12, .75)), lambda x, y, z: .05 * np.sin((y + .25 * x) * 7)), FIRE)
    t = math.radians(20); f = lambda x, y: np.hypot(x * math.cos(t) + y * math.sin(t), (-x * math.sin(t) + y * math.cos(t)) / .32)
    rg = lambda x, y, z: (np.maximum(np.maximum(np.maximum(f(x, y) - 2.2, 1.45 - f(x, y)) * .4, (z - np.where(-x * math.sin(t) + y * math.cos(t) < 0, 1.42, .4)) * .5), -z), 0)
    return union(p, mat(rg, BONE), *[move(mat(wedge(spike(4, .42, .2), .2, .03, .8, .4), BRASS), x, y) for x, y in ((-1.4, 1.2), (1.35, -1.25))])

@piece('alien', 'Alien head', R)
def _():
    h = mat(puff(sym([(0, 1.7), (.85, 1.45), (1.3, .6), (.95, -.5), (.4, -1.35), (0, -1.5)], 4), .4, .65, .9), LEAF)
    return union(cut(h, slab(rect(.2, .04, .02, 0, -1.0), .75, 3, 0), m=DARK), mirror(mat(move(ball((0, 0, 0), (.52, .3, .2)), .52, .1, .98, turn=35), DARK)), mirror(mat(ball((.65, .28, 1.13), (.11, .1, .07)), BONE)), mirror(mat(ball((.12, -.55, 1.02), (.07, .07, .05)), DARK)))

@piece('astronaut', 'Astronaut helmet', R)
def _():
    h = mat(ball((0, .2, .5), (1.35, 1.35, .85)), BONE); v = mat(ball((0, .2, .95), (1.0, .82, .55)), DARK); r = mat(cut(slab(oval(1.15, .97, 0, .2), .5, 1.18, .08), slab(oval(.92, .74, 0, .2), 0, 3, .02)), BRASS)
    v = paint(v, stroke([(-.65, .35), (-.5, .62), (-.15, .75)], .1, .08, 5), BONE, .03)
    return union(h, r, v, mirror(mat(drum((1.2, .2, .5), (1.55, .2, .5), .42), STEEL)), mat(both(drum((0, -1.5, .5), (0, -.95, .5), 1.2, 1.0, edge=.08), box((0, 0, 1), (3, 3, 3))), STEEL), mat(rod((1.45, .5, .5), (1.45, 1.6, .5), .19), DARK), mat(ball((0, -1.25, 1.55), (.2, .15, .12)), WAX))

@piece('gas-mask', 'Gas mask', R)
def _():
    f = blend(.12, ball((0, .3, .45), (1.1, 1.2, .7)), ball((0, -.6, .7), (.72, .6, .6)))
    lens = mirror(union(mat(ring((.48, .42, 1.05), .4, .19), STEEL), mat(ball((.48, .42, .95), (.36, .36, .2)), LEAF)))
    can = lambda x, y, z=1.0: union(mat(drum((x, y, .5), (x, y, 1.45 * z), .5, edge=.08), STEEL), mat(cut(drum((x, y, 1.3 * z), (x, y, 1.55 * z), .38), *[box((x + k * .2, y, 1.6 * z), (.05, .26, .2)) for k in (-1, 0, 1)], m=DARK), STEEL))
    return union(mat(f, DARK), lens, can(0, -.85, 1.05), *[mat(rod((s * .8, .9, .55), (s * 1.25, 1.35, .3), .2), LEATHER) for s in (-1, 1)], *[mat(rod((s * .95, -.1, .5), (s * 1.4, -.3, .3), .2), LEATHER) for s in (-1, 1)])

@piece('space-fighter', 'Space fighter', R)
def _():
    hull = mat(slab(sym([(0, 2.2), (.18, 2.1), (.42, .3), (.5, -1.5), (0, -1.6)]), .1, .8, .15, .15), BONE)
    w = [mat(slab(shape([(.3, -.2), (2.0, y), (2.0, y - .42), (.3, -1.2)]), z, z + .35, .06), BONE) for y, z in ((-.65, .05), (-1.45, .2))]
    gun = [mat(rod((1.95, y - .6, z), (1.95, y + 1.35, z), .19), DARK) for y, z in ((-.65, .28), (-1.45, .42))]
    eng = mat(drum((.62, -1.75, .5), (.62, -.55, .5), .36, .3), STEEL)
    return union(hull, mirror(union(*w, *gun, eng, mat(drum((.62, -2.0, .5), (.62, -1.7, .5), .25), FIRE), mat(slab([(.75, -.42), (1.15, -.55), (1.15, -1.35), (.75, -1.35)], .2, .62, .03), WAX))), mat(ball((0, .0, .85), (.24, .55, .3)), DARK), mat(slab(sym([(0, 1.7), (.2, 1.55), (.26, 1.0), (0, 1.0)]), .5, 1.0, .06), WAX))

@piece('orb-fighter', 'Twin-panel fighter', R)
def _():
    pan = mat(score(slab(shape([(1.15, .75), (1.35, 1.75), (1.85, 1.75), (2.05, .75), (2.05, -.75), (1.85, -1.75), (1.35, -1.75), (1.15, -.75)]), 0, .6, .08), either(bar((1.6, 2), (1.6, -2), 0), bar((1.1, 0), (2.1, 0), 0), bar((1.1, 1.0), (2.1, 1.0), 0), bar((1.1, -1.0), (2.1, -1.0), 0)), .1, .09), DARK)
    win = union(mat(slab(circle(.42), .5, 1.25, .05), WAX), *[move(mat(box((0, 0, 1.2), (.44, .075, .1), .03), STEEL), turn=t) for t in (0, 60, 120)])
    return union(mirror(pan), mat(rod((-1.4, 0, .4), (1.4, 0, .4), .3), STEEL), mat(ball((0, 0, .55), (.82, .82, .68)), STEEL), win, mat(ring((0, 0, 1.12), .52, .16), STEEL))

@piece('star-cruiser', 'Star cruiser', R)
def _():
    h = mat(score(wedge(shape([(2.4, 0), (-1.8, 1.05), (-1.8, -1.05)]), .15, .05, .55, .75), either(*[bar((x, -2), (x, 2), 0) for x in (-1.2, -.5, .2)], fold(bar((-9, 0), (9, 0), 0))), .08, .07), STEEL)
    return move(union(h, mat(slab([(-1.6, .5), (-.4, .35), (.4, 0), (-.4, -.35), (-1.6, -.5)], .5, 1.0, .06), STEEL), mat(box((-1.25, 0, 1.15), (.24, .5, .2), .05), DARK), *[mat(ball((-1.85, y, .4), (.35, .26, .28)), GEM) for y in (-.6, 0, .6)]), turn=22)

@piece('satellite', 'Satellite', R)
def _():
    pan = mat(score(slab(rect(.75, .55, .04, 1.55, 0), .1, .45, .04), either(bar((.8, 0), (2.4, 0), 0), bar((1.3, -1), (1.3, 1), 0), bar((1.8, -1), (1.8, 1), 0)), .09, .08), GEM)
    return move(union(mirror(pan), mat(rod((-1, 0, .3), (1, 0, .3), .2), STEEL), mat(box((0, -.1, .5), (.5, .72, .5), .1), BRASS), mat(cut(ball((0, 1.05, .55), (.8, .5, .5)), ball((0, 1.4, .8), (.7, .45, .5))), BONE), mat(rod((0, .95, .7), (0, 1.75, .75), .19), STEEL), mat(ball((0, 1.8, .75), .24), WAX), mat(ball((0, -.15, 1.0), (.26, .26, .12)), DARK)), turn=24)

@piece('atom', 'Atom', R)
def _():
    def orb(t):
        c, s = math.cos(math.radians(t)), math.sin(math.radians(t)); g = without(oval(1.95, .78), oval(1.6, .46)); return slab(lambda x, y: g(x * c + y * s, -x * s + y * c), 0, .42, .08)
    return union(mat(union(orb(0), orb(60), orb(120)), STEEL), mat(ball((0, 0, .45), (.46, .46, .4)), WAX), *[mat(ball((1.78 * math.cos(a), 1.78 * math.sin(a), .4), .26), GEM) for a in np.radians([0, 120, 240])])

@piece('radiation', 'Radiation sign', R)
def _():
    bl = lambda x, y: np.maximum(np.maximum(np.hypot(x, y) - 1.42, .52 - np.hypot(x, y)), (np.abs((np.degrees(np.arctan2(x, y)) + 60 + 180) % 120 - 60) - 30) * np.pi / 180 * np.hypot(x, y))
    b = mat(slab(circle(1.75), 0, .42, .08), BRASS); return paint(b, either(bl, circle(.32)), DARK, .22, .05)

@piece('biohazard', 'Biohazard sign', R)
def _():
    c = lambda t, r, R: circle(r, R * math.sin(math.radians(t)), R * math.cos(math.radians(t)))
    horns = either(*[without(c(t, .98, .82), c(t, .74, 1.08)) for t in (0, 120, 240)]); g = without(either(horns, without(circle(1.18), circle(.88))), circle(.2), *[put(rect(.075, .3, 0, 0, .3), 0, 0, t) for t in (60, 180, 300)])
    return paint(mat(slab(circle(2.05), 0, .4, .08), FIRE), put(g, 0, -.12), DARK, .24, .05)

@piece('power-cell', 'Power cell', R)
def _():
    core = mat(bump(drum((0, -.95, .55), (0, .95, .55), .62), lambda x, y, z: .05 * np.sin(y * 9 + np.sin(x * 5))), GEM)
    return union(core, *[mat(drum((0, s * .9, .55), (0, s * 1.45, .55), .85, .7 if s > 0 else .85, edge=.08), STEEL) for s in (-1, 1)], *[mat(rod((x, -1.0, .75), (x, 1.0, .75), .19), DARK) for x in (-.72, .72)], mat(drum((0, 1.4, .55), (0, 1.75, .55), .36), BRASS), mat(rod((0, -1, 1.25), (0, 1, 1.25), .16), DARK))

@piece('circuit', 'Circuit chip', R)
def _():
    pins = [mat(rod((x, s * .9, .3), (x, s * 1.6, .3), .19), BRASS) for x in (-.72, 0, .72) for s in (-1, 1)] + [mat(rod((s * .9, y, .3), (s * 1.6, y, .3), .19), BRASS) for y in (-.72, 0, .72) for s in (-1, 1)]
    chip = mat(box((0, 0, .4), (1.12, 1.12, .4), .1), DARK); chip = paint(chip, either(without(rect(.62, .62, .05), rect(.4, .4, .03)), circle(.2)), LEAF, .08)
    return union(*pins, chip)

@piece('pixel-invader', 'Pixel invader', R)
def _():
    art = ['..#.....#..', '...#...#...', '..#######..', '.##.###.##.', '###########', '#.#######.#', '#.#.....#.#', '...##.##...']
    g = either(*[rect(.2, .2, .02, (i - 5) * .38, (3.5 - j) * .38) for j, r in enumerate(art) for i, c in enumerate(r) if c == '#']); return mat(slab(g, 0, .6, .04), LEAF)

@piece('cog-wrench', 'Cog and spanner', R)
def _():
    wr = either(bar((-1.25, -1.25), (1.25, 1.25), .24), put(without(circle(.62), rect(.24, .6, 0, 0, .55)), 1.4, 1.4, -45), without(circle(.52, -1.4, -1.4), circle(.24, -1.4, -1.4)))
    return union(cog(1.6, 10, .6, .42, BRASS), mat(slab(wr, .1, .85, .1), STEEL))

@piece('cyber-eye', 'Bionic eye', R)
def _():
    return union(cog(1.75, 14, 1.2, .4, STEEL), mat(cut(slab(circle(1.35), 0, .75, .1), slab(circle(1.0), .3, 3, .05)), DARK), mat(ball((0, 0, .45), (1.0, 1.0, .6)), WAX), mat(ring((0, 0, .95), .55, .16), DARK), mat(ball((0, 0, 1.0), (.27, .27, .18)), BRASS), *[mat(drum((1.18 * math.sin(a), 1.18 * math.cos(a), .6), (1.18 * math.sin(a), 1.18 * math.cos(a), .9), .17), BRASS) for a in np.radians(range(30, 390, 60))])

@piece('space-helmet', 'Armoured space helmet', R)
def _():
    h = mat(blend(.08, ball((0, .5, .45), (1.0, 1.05, .8)), box((0, -.35, .45), (.92, .7, .62), .25)), GEM)
    g = wedge(sym([(0, .0), (.4, -.15), (.52, -.95), (.3, -1.25), (0, -1.25)]), .95, .1, .7, 1.45); g = cut(mat(g, STEEL), *[slab(rect(.055, .3, .02, x, -.78), 1.1, 3, 0) for x in (-.2, 0, .2)], m=DARK)
    eye = mirror(mat(ball((.45, .2, 1.1), (.27, .16, .14)), WAX)); brow = mirror(mat(rod((.12, .36, 1.22), (.78, .5, .95), .17), GEM))
    return union(h, g, eye, brow, mirror(mat(drum((.88, -.3, .5), (1.15, -.3, .5), .36), STEEL)), mirror(mat(curve([(.95, -.55, .6), (.8, -.95, .85), (.4, -1.05, 1.05)], .19, .18, 5), DARK)), mat(slab(rect(.15, .52, .05, 0, 1.05), .6, 1.4, .08), WAX))
