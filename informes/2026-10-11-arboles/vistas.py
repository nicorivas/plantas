"""Dibuja cada árbol de frente, de costado y desde arriba a partir de plano.json.

  PLANO=<carpeta> npx vitest run test/zz-plano.test.ts
  python3 vistas.py <carpeta> [nombres…]   → <carpeta>/vistas.png
"""
import json, sys
from PIL import Image, ImageDraw, ImageFont
S = sys.argv[1]
d = json.load(open(f"{S}/plano.json"))
names = sys.argv[2:] or ["oak", "maple", "beech", "birch"]
cell = 300; pad = 14
img = Image.new("RGB", (pad + 3 * (cell + pad), pad + len(names) * (cell + pad + 18)), (30, 30, 46))
dr = ImageDraw.Draw(img)
try: font = ImageFont.truetype("/System/Library/Fonts/Helvetica.ttc", 13)
except Exception: font = None
col = (205, 214, 244); wallc = (243, 139, 168); trunkc = (250, 179, 135)
for r, n in enumerate(names):
    t = d[n]; x, y, z, P, R, T0 = t["x"], t["y"], t["z"], t["parent"], t["radius"], t["T0"]
    N = len(x)
    xs = x; ys = y; zs = z
    cx = (min(xs) + max(xs)) / 2; cy = (min(ys) + max(ys)) / 2
    span = max(max(xs) - min(xs), max(ys) - min(ys), max(zs) + 20) * 1.05
    s = cell / span
    oy = pad + r * (cell + pad + 18) + 18
    views = [("de frente (x, y)", lambda i: (x[i] - cx, y[i] - cy), None),
             ("de costado (z, y): pared a la izq.", lambda i: (z[i] - span / 2 + 10, y[i] - cy), "v"),
             ("desde arriba (x, z): pared abajo", lambda i: (x[i] - cx, -(z[i] - span / 2 + 10)), "h")]
    for c, (title, f, wall) in enumerate(views):
        ox = pad + c * (cell + pad)
        dr.rectangle([ox, oy, ox + cell, oy + cell], outline=(69, 71, 90))
        dr.text((ox + 4, oy - 16), f"{n} · {title}", fill=col, font=font)
        if wall == "v":
            X = ox + cell / 2 + (0 - span / 2 + 10) * s; dr.line([X, oy, X, oy + cell], fill=wallc, width=2)
        if wall == "h":
            Y = oy + cell / 2 - (0 - span / 2 + 10) * s; dr.line([ox, Y, ox + cell, Y], fill=wallc, width=2)
        order = sorted(range(N), key=lambda i: -R[i])
        for i in order:
            p = P[i]
            if p < 0: continue
            a = f(p); b = f(i)
            w = max(1, int(R[i] * s * 2))
            dr.line([ox + cell / 2 + a[0] * s, oy + cell / 2 + a[1] * s, ox + cell / 2 + b[0] * s, oy + cell / 2 + b[1] * s], fill=trunkc if i < T0 else col, width=w)
img.save(f"{S}/vistas.png")
print("ok", img.size)
