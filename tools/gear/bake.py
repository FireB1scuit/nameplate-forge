"""python bake.py [names]: turns the sculpts in pieces.py into what the app loads.
Without names it makes every one, which takes about eight minutes on 12 cores; with names, only those.

src/assets/gear/<name>.bin  height map: gzip of three 256 x 256 planes (height high byte, height low nibble << 4 | material, coverage),
                            each stored as differences from the pixel to the left. The piece spans 200 pixels.
src/assets/gear.webp        library pictures, 12 to a row, 144 pixels each, in the order of gear.json
src/art/gear.json           names, groups and sizes
"""
import gzip, json, os, sys, cv2, numpy as np
from concurrent.futures import ProcessPoolExecutor
cv2.setNumThreads(1)
import pieces
from sdf import cast, printable
from look import fill, shade
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src'); N, ART, UP, PIC = 256, 200, 2, 144

def finish(H, hit, M, px):
    H, on = printable(H, hit, px); M = fill(M, M > 0)
    H = np.where(on, np.minimum(H, cv2.GaussianBlur(fill(H, on), (0, 0), .035 / px) + .015), 0); return fill(H, on), on, M

def save(name, H, on, M):
    """Shrink to the stored size and write."""
    small = lambda a: cv2.resize(a.astype(np.float32), (N, N), interpolation=cv2.INTER_AREA)
    h, a = small(H), small(on); m = M[UP // 2::UP, UP // 2::UP]; tall = float(h[a > .5].max())
    v = np.clip(np.round(h / tall * 4095), 0, 4095).astype(np.int32)
    # nothing beyond a few pixels outside is ever read, so leave it empty
    far = cv2.distanceTransform((a < .5).astype(np.uint8), cv2.DIST_L2, 5) > 6; v[far] = 0; m = np.where(far, 0, m)
    planes = np.stack([v >> 4, (v & 15) << 4 | m, np.round(a * 255).astype(np.int32)]).astype(np.uint8)
    d = np.diff(planes, axis=2, prepend=np.zeros((3, N, 1), np.uint8))
    with open(f'{ROOT}/assets/gear/{name}.bin', 'wb') as f: f.write(gzip.compress(d.astype(np.uint8).tobytes(), 9, mtime=0))
    return round(tall, 3), sorted({int(k) for k in np.unique(m[a > .5]) if k})

def picture(m):
    """The library picture, drawn from the stored file."""
    with open(f'{ROOT}/assets/gear/{m["name"]}.bin', 'rb') as f: d = np.frombuffer(gzip.decompress(f.read()), np.uint8).reshape(3, N, N)
    hi, lo, a = np.cumsum(d, axis=2, dtype=np.uint8).astype(np.int32); on = a > 127; M = (lo & 15).astype(np.uint8)
    H = fill((hi << 4 | lo >> 4).astype(np.float32) / 4095 * m['tall'], on); im = shade(H, fill(M, on & (M > 0)), on, m['size'] / ART).astype(np.float32); im[..., 3] = a; im[..., :3] *= im[..., 3:] / 255
    im = cv2.resize(im, (PIC, PIC), interpolation=cv2.INTER_AREA); im[..., :3] /= np.maximum(im[..., 3:] / 255, 1e-3); return np.clip(im, 0, 255).astype(np.uint8)

def one(name):
    f = pieces.PIECES[name][2]()
    H, M, hit = cast(f, 6, 240); ys, xs = np.nonzero(hit); q = 12 / 240; x0, x1, y0, y1 = xs.min() * q - 6, (xs.max() + 1) * q - 6, 6 - (ys.max() + 1) * q, 6 - ys.min() * q
    cx, cy, size = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0)
    r = size / 2 * N / ART; H, M, hit = cast(lambda x, y, z: f(x + cx, y + cy, z), r, N * UP); px = 2 * r / N / UP
    raw = H; H, on, M = finish(H, hit, M, px); lost = (hit & (raw - H > .1)).sum() / hit.sum() * 100; tall, mats = save(name, H, on, M)
    if lost > 8: print(f'{name}: {lost:.0f}% was too thin to print and has been cut back', flush=True)
    label, group = pieces.PIECES[name][:2]
    return dict(name=name, label=label, group=group, size=round(size, 2), w=round((x1 - x0) / size, 3), h=round((y1 - y0) / size, 3), tall=tall, mats=mats)

if __name__ == '__main__':
    os.makedirs(f'{ROOT}/assets/gear', exist_ok=True)
    order = ['Skulls', 'Seals and scrolls', 'Blades', 'Swords and sorcery', 'Magic and treasure', 'Monsters', 'Animals', 'Nature and sky', 'Space and robots', 'Ancient worlds', 'Ships and the sea', 'War and machines',
             'Ammunition', 'Books and relics', 'Honours', 'Badges and frames', 'Flourishes', 'Trophies', 'Kit', 'Hobbies and home']
    names = sorted(pieces.PIECES, key=lambda n: order.index(pieces.PIECES[n][1])); again = sys.argv[1:]; old = {}
    if again: # the rest keep their files, but not their labels and shelves, which may have changed
        with open(f'{ROOT}/art/gear.json') as f: old = {m['name']: m for m in json.load(f) if m['name'] in pieces.PIECES and m['name'] not in again}
        for n, m in old.items(): m['label'], m['group'] = pieces.PIECES[n][:2]
    with ProcessPoolExecutor(max(2, os.cpu_count() * 3 // 4)) as ex:
        new = {m['name']: m for m in ex.map(one, [n for n in names if n not in old])}; done = [old.get(n) or new[n] for n in names]; ims = list(ex.map(picture, done, chunksize=16))
    for f in os.listdir(f'{ROOT}/assets/gear'):
        if f[:-4] not in pieces.PIECES: os.remove(f'{ROOT}/assets/gear/{f}')
    while len(ims) % 12: ims.append(np.zeros_like(ims[0]))
    sheet = np.vstack([np.hstack(ims[k:k + 12]) for k in range(0, len(ims), 12)]); cv2.imwrite(f'{ROOT}/assets/gear.webp', sheet[..., [2, 1, 0, 3]], [cv2.IMWRITE_WEBP_QUALITY, 82])
    with open(f'{ROOT}/art/gear.json', 'w', newline='\n') as f: f.write('[\n' + ',\n'.join(json.dumps(m) for m in done) + '\n]\n')
    print(len(new), 'made,', len(done), 'in all')
