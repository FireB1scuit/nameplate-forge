"""Where every set of sculpts files its pieces, and parts that several of them share."""
from sdf import *
PIECES = {}
def piece(name, label, group):
    def add(fn): PIECES[name] = (label, group, fn); return fn
    return add

def wings_of(n, w, drop, m, up=0.0):
    """A pair of spread wings: overlapping feathers under a thick leading edge. `up` lifts the tips."""
    fs = []
    for i in range(n):
        y = .62 - i * drop; L = w * (1 - .15 * i)
        fs.append(rod((.25, y - .28, .3 + .02 * i), (.35 + L, y + .1 - i * .04 + up * (1 - i / n), .2 + .04 * (n - i)), .28, .19))
    return mat(mirror(blend(.03, *fs, rod((.2, .3, .4), (1.0, .86 + up * .4, .55), .3, .27), rod((1.0, .86 + up * .4, .55), (.35 + w, .84 + up, .48), .27, .18))), m)
