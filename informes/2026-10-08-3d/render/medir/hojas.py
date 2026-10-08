# Cuánto cubren las hojas en un recuadro de una captura, y su color medio: un píxel es hoja si
# tiene más verde que rojo (por 12) y algo de verde. Sirve para comparar el 2D con el 3D.
#   python3 hojas.py captura.png x0,y0,x1,y1
import sys
from PIL import Image
import numpy as np
box=tuple(int(v) for v in sys.argv[2].split(",")) if len(sys.argv)>2 else (150,470,600,860)
a=np.asarray(Image.open(sys.argv[1]).convert("RGB").crop(box)).astype(int)
r,g,b=a[...,0],a[...,1],a[...,2]
leaf=(g>r+12)&(g>60)
print(sys.argv[1].split("/")[-1], round(leaf.mean(),4), a[leaf].mean(0).round(1) if leaf.any() else None)
