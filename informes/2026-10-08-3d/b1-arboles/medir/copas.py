# copas.py captura.png copas.json [dpr]: por cada copa, la fracción de su elipse cubierta (la regla
# de revision-base/medir/copa.py: sin la sombra gris) y la luz del follaje por cuadrante y anillo
# (la de cuadrantes.py). La luminancia es la media de los píxeles de follaje.
import json, sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
E = json.loads(open(sys.argv[2]).read())
if isinstance(E, str): E = json.loads(E)
s = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
W, H = im.size
for e in E:
    cx, cy, rx, ry = e['x'] * s, e['y'] * s, e['rx'] * s, e['ry'] * s
    bx, by = int(max(0, cx - rx - 20)), int(max(0, cy - ry - 20))
    bg = im.getpixel((min(W - 1, bx), min(H - 1, by)))
    n = c = 0; q = {}; ring = {}
    for y in range(int(max(0, cy - ry)), int(min(H, cy + ry))):
        for x in range(int(max(0, cx - rx)), int(min(W, cx + rx))):
            d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
            if d > 1: continue
            n += 1
            p = im.getpixel((x, y)); sat = max(p) - min(p)
            if not (sum(abs(p[i] - bg[i]) for i in range(3)) > 60 and (sat > 25 or sum(p) < sum(bg) * 0.5 or sum(p) > sum(bg) * 1.6)): continue
            c += 1
            L = 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]
            k = ('ar' if y < cy else 'ab') + ('-izq' if x < cx else '-der')
            q.setdefault(k, []).append(L)
            rg = 'centro' if d < 0.25 else 'medio' if d < 0.6 else 'borde'
            ring.setdefault(rg, []).append(L)
    m = lambda a: sum(a) / len(a) if a else 0
    ai, bd = m(q.get('ar-izq', [])), m(q.get('ab-der', []))
    print('%s (%4d,%4d) cubre %3.0f%%  luz ar-izq %5.1f ab-der %5.1f (×%.2f)  centro %5.1f borde %5.1f' % (
        e['r'], e['x'], e['y'], 100 * c / max(1, n), ai, bd, ai / max(1, bd), m(ring.get('centro', [])), m(ring.get('borde', []))))
