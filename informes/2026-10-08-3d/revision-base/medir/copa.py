# elipse.py img cx cy rx ry : fracción de la elipse de la copa cubierta (hojas o ramas), sin la sombra
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB'); cx, cy, rx, ry = map(float, sys.argv[2:6])
bg = im.getpixel((int(cx - rx) - 30, int(cy - ry) - 30))
n = c = 0
for y in range(int(cy - ry), int(cy + ry)):
    for x in range(int(cx - rx), int(cx + rx)):
        if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1: continue
        n += 1
        p = im.getpixel((x, y))
        # la sombra es el fondo oscurecido: gris; lo de la planta tiene color o es mucho más oscuro
        sat = max(p) - min(p)
        if sum(abs(p[i] - bg[i]) for i in range(3)) > 60 and (sat > 25 or sum(p) < sum(bg) * 0.5 or sum(p) > sum(bg) * 1.6): c += 1
print('%s copa cubierta %.0f%%' % (sys.argv[1], 100 * c / n))
