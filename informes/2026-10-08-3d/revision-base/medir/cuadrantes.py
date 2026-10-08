# luz.py img x0 y0 x1 y1 : píxeles de follaje (verde > rojo+8 o distinto del fondo) por cuadrante y anillo
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
x0,y0,x1,y1 = map(int, sys.argv[2:6])
bg = im.getpixel((x0+2, y0+2))
cx, cy = (x0+x1)/2, (y0+y1)/2; rx, ry = (x1-x0)/2, (y1-y0)/2
q = {}; ring = {}; tot=0; n=0
for y in range(y0, y1):
    for x in range(x0, x1):
        p = im.getpixel((x, y))
        if sum(abs(p[i]-bg[i]) for i in range(3)) < 40: continue
        g = p[1] > p[0] + 4  # follaje verde
        if not g: continue
        L = 0.2126*p[0]+0.7152*p[1]+0.0722*p[2]
        k = ('arriba' if y < cy else 'abajo') + '-' + ('izq' if x < cx else 'der')
        q.setdefault(k, []).append(L)
        d = ((x-cx)/rx)**2 + ((y-cy)/ry)**2
        r = 'centro' if d < 0.25 else 'medio' if d < 0.6 else 'borde'
        ring.setdefault(r, []).append(L)
        n += 1
area = (x1-x0)*(y1-y0)
print(sys.argv[1], 'cubre %.1f%%' % (100*n/area))
for k in sorted(q): print('  %-12s %5.1f  (%d)' % (k, sum(q[k])/len(q[k]), len(q[k])))
for k in ['centro','medio','borde']:
    if k in ring: print('  %-12s %5.1f  (%d)' % (k, sum(ring[k])/len(ring[k]), len(ring[k])))
