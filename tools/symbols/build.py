"""Step 2: turns the drawings from render.mjs into print-safe, single-shape symbols.

    python tools/symbols/build.py <work folder>

These end up a few millimetres wide on a resin print, so every shape is checked at
SIZE mm: lines thinner than LINE are thickened, gaps thinner than GAP are widened,
and slots packed too tightly to print are filled in. Needs numpy, opencv, scikit-image.
The shape cleaning is the same as Pauldron Forge's tools/chapters.
"""
import json, re, sys
from concurrent.futures import ProcessPoolExecutor
import cv2, numpy as np
from skimage.morphology import skeletonize

N, ART = 1024, 900
SIZE, LINE, GAP = 5.0, 0.21, 0.175
PX = ART / SIZE
R_LINE, R_GAP = LINE * PX / 2, GAP * PX / 2
WORK = sys.argv[1]
INDEX = json.load(open(WORK + '/index.json', encoding='utf8'))
disc = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(round(r)) + 1,) * 2)
inner = lambda m: cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 5)


def drawing(key):
    """A source drawing as one shape, cropped to its outline, with a cut wherever two colours touch."""
    im = cv2.imread(f'{WORK}/{INDEX[key]}', cv2.IMREAD_UNCHANGED).astype(np.float32)
    solid = im[..., 3] > 127
    c = im[..., :3]
    far = solid & (inner(solid) > 4)
    seam = np.zeros_like(solid)
    for ax in (0, 1):
        a, b = np.roll(c, 3, ax), np.roll(c, -3, ax)
        seam |= (np.abs(a - b).max(-1) > 60) & far
    if seam.any():  # keep each colour's own body, lose only the line between them
        solid &= ~cv2.dilate(seam.astype(np.uint8), disc(3)).astype(bool)
    ys, xs = np.where(solid)
    return solid[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.uint8)


def place(m, x=0, y=0, size=100, turn=0, mirror=False):
    if mirror: m = m[:, ::-1]
    k = ART * size / 100 / max(m.shape); a = np.radians(turn); c, s = np.cos(a) * k, np.sin(a) * k
    cx, cy = m.shape[1] / 2, m.shape[0] / 2
    T = np.float32([[c, -s, N / 2 + x / 100 * ART - c * cx + s * cy], [s, c, N / 2 - y / 100 * ART - s * cx - c * cy]])
    return cv2.warpAffine(m.copy() * 255, T, (N, N), flags=cv2.INTER_AREA if k < 1 else cv2.INTER_LINEAR) > 127


def refit(m):
    ys, xs = np.where(m); return place(m[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.uint8))


def widen(m, r):
    """Bring every part of m that is thinner than 2r up to that width. Pointed tips are left alone."""
    d = inner(m); sk = skeletonize(m) & (d < r) & (d > 0)
    n, lab, st, _ = cv2.connectedComponentsWithStats(sk.astype(np.uint8), connectivity=8)
    grow = np.zeros_like(m)
    for i in range(1, n):
        x, y, w, h, area = st[i]; on = lab[y:y + h, x:x + w] == i; low = d[y:y + h, x:x + w][on]
        # a tip narrows steadily to nothing; a real line keeps going at much the same width
        if area > 2.6 * r and np.percentile(low, 75) - np.percentile(low, 25) < 0.3 * r or area > 7 * r: grow[y:y + h, x:x + w] |= on
    return m | (cv2.distanceTransform((~grow).astype(np.uint8), cv2.DIST_L2, 5) < r) if grow.any() else m


def specks(m, r):
    """Drop loose bits too small to print."""
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=8)
    keep = np.r_[False, st[1:, 4] > (2.4 * r) ** 2]
    return keep[lab]


def thin(m, r):
    return m & ~cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, disc(r)).astype(bool)


def printable(m):
    m = specks(m, R_LINE * 0.7)
    pad = cv2.copyMakeBorder(m.astype(np.uint8), 40, 40, 40, 40, cv2.BORDER_CONSTANT).astype(bool)
    cutout = pad & ~widen(~pad, R_GAP)
    # where widened gaps leave slivers, the slots were too close together: close them up instead
    lost = thin(cutout, R_LINE * 0.8) & ~thin(pad, R_LINE * 0.8)
    lost = specks(lost, R_LINE * 0.6)
    if lost.any():
        near = cv2.dilate(lost.astype(np.uint8), disc(R_LINE * 1.3)).astype(bool)
        filled = cv2.morphologyEx(pad.astype(np.uint8), cv2.MORPH_CLOSE, disc(R_GAP)).astype(bool)
        cutout = np.where(near, filled, cutout)
    out = widen(cutout, R_LINE)
    # last, close any hairline the thickening made, and round off jagged leftovers
    out = cv2.morphologyEx(out.astype(np.uint8), cv2.MORPH_CLOSE, disc(R_GAP * 0.62))
    out = cv2.morphologyEx(out, cv2.MORPH_OPEN, disc(R_LINE * 0.3)).astype(bool)
    out = ~specks(~out, R_GAP * 0.9) & True
    out = specks(out, R_LINE * 0.8)[40:-40, 40:-40]
    return cv2.GaussianBlur(refit(out).astype(np.float32), (0, 0), 2.2) > 0.5


def trace(m):
    cs, _ = cv2.findContours(cv2.resize(cv2.GaussianBlur(m.astype(np.uint8) * 255, (0, 0), 1.5), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC).__gt__(127).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    d = ''
    for c in cs:
        q = np.round(cv2.approxPolyDP(c, 1.7, True)[:, 0] / 2).astype(int)
        if len(q) < 3: continue
        d += f'M{q[0][0]} {q[0][1]}l' + ' '.join(f'{a} {b}' for a, b in np.diff(q, axis=0)) + 'z'
    return d.replace(' -', '-')


def one(job):
    group, name, key = job
    try:
        m = printable(refit(drawing(key)))
        return dict(group=group, name=name, path=trace(m), thin=round(float(thin(m, R_LINE * 0.8).sum() / m.sum()), 3))
    except Exception as e: return dict(group=group, name=name, error=f'{type(e).__name__}: {e}')


SMALL = ('of', 'the', 'and', 'without', 'that')
FIX = {'Death Korps of Krieg': 'Death Korps of Krieg', 'Tau Sept': "T'au Sept", 'Covernant Cybernetica': 'Covenant Cybernetica', 'C_tan': "C'tan", 'Kabal of the Blaned Lotus': 'Kabal of the Baneful Lotus',
       'Machanicum Artisan': 'Mechanicum Artisan', 'Machanicum Genetor': 'Mechanicum Genetor', 'Machanicum Logis': 'Mechanicum Logis', 'Machanicum Magos': 'Mechanicum Magos', 'Borkan Sept': "Bork'an Sept",
       'Dalyth Sept': "Dal'yth Sept", 'Viorla Sept': "Vior'la Sept", 'Dyanoi Sept': "D'yanoi Sept", 'Elsyeir Sept': "Elsy'eir Sept", 'Ndras Sept': "N'dras Sept", 'Tolku Sept': "T'olku Sept", 'Taun Sept': "Tau'n Sept",
       'Craftworld Biel Tan': 'Craftworld Biel-Tan', 'Craftworld Saim Hann': 'Craftworld Saim-Hann', 'Craftworld Il Kaithe': 'Craftworld Il-Kaithe', 'Orks': 'Orks', 'Tyranids': 'Tyranids', 'Navis Nobilite': 'Navis Nobilite',
       'Masque of the Reapers Mirth': "Masque of the Reaper's Mirth", 'Agathon Lord Marshals Own': "Agathon Lord Marshal's Own", 'Officio Prefectus': 'Officio Prefectus (Commissars)'}
# the same badge again, inverted copies, and drawings too fine to survive at this size
SKIP = re.compile(r'-dark(-\d)?$|preheresy|hive-?mind|adeptus-custodes-the-emissaries-imperatus-2$|general/(unit_attributes|weapon|user)')
ORDER = ['Adepta Sororitas', 'Adeptus Custodes', 'Adeptus Mechanicus', 'Astra Militarum', 'Solar Auxilia', 'Knights and Titans', 'Agents of the Imperium', 'Chaos', 'Aeldari', 'Harlequins', 'Drukhari',
         'Necrons', 'Necron glyphs', 'Orks', "T'au Empire", 'Tyranids and Genestealer Cults', 'Votann and other xenos', 'Arms and battlefield roles', 'Star Wars']


def group_of(d, f):
    if d.startswith('sw'): return 'Star Wars'
    if 'battle_sisters' in d or f in ('adepta-sororitas', 'sisters-of-battle', 'adeptus-ministorum'): return 'Adepta Sororitas'
    if re.search('knight|questor|titan|legio-mortis', f): return 'Knights and Titans'
    if 'adeptus_custodes' in d or 'sisters_of_silence' in d or f in ('adeptus-custodes', 'talons-of-the-emperor', 'sisters-of-silence'): return 'Adeptus Custodes'
    if 'mechanicum' in d or f.startswith('adeptus-mechanicus'): return 'Adeptus Mechanicus'
    if 'solar_aux' in d or f == 'imperialis-auxilia': return 'Solar Auxilia'
    if 'astra_militarum' in d or f in ('astra-militarum', 'militarum-auxilia', 'officio-prefectus', 'imperial-navy', 'imperial-navy-2', 'imperial-fleet', 'aeronautica-imperialis', 'planetary-governor'): return 'Astra Militarum'
    if d.startswith('chaos'): return 'Chaos'
    if d.startswith('human_imperium'): return 'Agents of the Imperium'
    if 'eldar' in d: return 'Aeldari'
    if 'harlequins' in d: return 'Harlequins'
    if 'durhkari' in d: return 'Drukhari'
    if 'necrons' in d: return 'Necron glyphs' if 'glyphs' in f else 'Necrons'
    if 'orks' in d: return 'Orks'
    if 'tau_empire' in d: return "T'au Empire"
    if 'genestealer' in d or f == 'tyranids': return 'Tyranids and Genestealer Cults'
    if d.startswith('xenos'): return 'Votann and other xenos'
    return 'Arms and battlefield roles'


def jobs():
    title = lambda f: ' '.join(w if w in SMALL and i else w[:1].upper() + w[1:] for i, w in enumerate(f.split('-')))
    had = {n.lower() for l in json.load(open('src/art/chapters.json', encoding='utf8')).values() for n, _ in l}
    seen = {}
    for k in sorted(INDEX):
        d, f = k.rsplit('/', 1)
        if SKIP.search(k): continue
        g, n = group_of(d, f), title(re.sub(r'-(battlefield-role|genestealer-cult)$', '', re.sub(r'-0?\d$', '', f)))
        n = FIX.get(n, n)
        if g == 'Star Wars': n = {'Empire': 'Galactic Empire', 'Rebel': 'Rebel Alliance', 'Sith': 'Sith', 'First Order Alt': 'First Order 2', 'Wolf Pack Battalion': 'Wolf Pack battalion'}.get(n, n)
        if n.lower() in had: n += ' (badge)'
        seen[n] = seen.get(n, 0) + 1
        yield g, n if seen[n] == 1 else f'{n} {seen[n]}', k


if __name__ == '__main__':
    with ProcessPoolExecutor(10) as ex: out = list(ex.map(one, jobs(), chunksize=4))
    for o in out:
        if 'error' in o: print('ERROR', o)
    out = [o for o in out if 'error' not in o]
    names = [o['name'] for o in out]
    assert len(set(names)) == len(names), {n for n in names if names.count(n) > 1}
    groups = {g: sorted(([o['name'], o['path']] for o in out if o['group'] == g), key=lambda p: [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', p[0])]) for g in ORDER}
    print('thinnest:', sorted(((o['thin'], o['name']) for o in out), reverse=True)[:12])
    json.dump(groups, open('src/art/factions.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
    print({g: len(v) for g, v in groups.items()}, sum(len(v) for v in groups.values()))
