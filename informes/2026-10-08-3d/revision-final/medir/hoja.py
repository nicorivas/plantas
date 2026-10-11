# hoja.py salida escala celda celda ; celda …: hoja de contacto. Celda = "archivo[:x0,y0,x1,y1][@rótulo]", «;» empieza otra fila.
import sys
from PIL import Image, ImageDraw
out, esc = sys.argv[1], float(sys.argv[2])
filas, f = [], []
for a in sys.argv[3:]:
    if a == ';': filas.append(f); f = []; continue
    f.append(a)
if f: filas.append(f)
def carga(c):
    lab = None
    if '@' in c: c, lab = c.split('@', 1)
    box = None
    if ':' in c: c, b = c.split(':'); box = tuple(int(v) for v in b.split(','))
    im = Image.open(c).convert('RGB')
    if box: im = im.crop(box)
    im = im.resize((int(im.width * esc), int(im.height * esc)), Image.LANCZOS)
    if lab:
        d = ImageDraw.Draw(im); d.rectangle((0, 0, 8 + 7 * len(lab), 16), fill=(0, 0, 0)); d.text((4, 2), lab, fill=(255, 255, 255))
    return im
ims = [[carga(c) for c in f] for f in filas]
W = max(sum(i.width for i in r) + 4 * (len(r) - 1) for r in ims); H = sum(max(i.height for i in r) for r in ims) + 4 * (len(ims) - 1)
S = Image.new('RGB', (W, H), (128, 128, 128)); y = 0
for r in ims:
    x = 0
    for i in r: S.paste(i, (x, y)); x += i.width + 4
    y += max(i.height for i in r) + 4
S.save(out, quality=82)
print(out, S.size)
