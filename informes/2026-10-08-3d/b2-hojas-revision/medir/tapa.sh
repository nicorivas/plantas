#!/bin/bash
# tapa.sh URL out_prefix [espera] [scrollY]: deja solo el lienzo sobre magenta y cuenta píxeles de planta dentro de los sólidos
S=b2-hojas-revision; D=$(cd $(dirname $2) && pwd); P=$D/$(basename $2)
agent-browser --session $S open "$1" >/dev/null; sleep ${3:-9}
agent-browser --session $S eval "window.scrollTo(0,${4:-0})" >/dev/null; sleep 1
agent-browser --session $S eval "(()=>{const g=window.garden||window.jardin;const st=document.createElement('style');st.textContent='body *:not(canvas){visibility:hidden!important} html,body{background:#ff00ff!important}';document.head.appendChild(st);g.stop?.();return 1})()" >/dev/null
sleep 0.5
agent-browser --session $S eval "JSON.stringify((window.garden||window.jardin).world.solids.filter(s=>s.glyph>=-1&&!(s.back>0)).map(s=>[s.x-scrollX,s.y-scrollY,s.w,s.h]))" > $P.json
agent-browser --session $S screenshot $P.png >/dev/null
agent-browser --session $S open about:blank >/dev/null
python3 - "$P" <<'PY'
import sys,json; from PIL import Image; import numpy as np
p=sys.argv[1]; R=json.loads(json.loads(open(p+'.json').read())); a=np.array(Image.open(p+'.png').convert('RGB')).astype(int)
H,W=a.shape[:2]; mag=np.array([255,0,255]); off=np.abs(a-mag).sum(2)>90
tot=0; bad=[]
for x,y,w,h in R:
    x0,y0,x1,y1=int(x)+2,int(y)+2,int(x+w)-2,int(y+h)-2
    x0,y0=max(0,x0),max(0,y0); x1,y1=min(W,x1),min(H,y1)
    if x1<=x0 or y1<=y0: continue
    c=off[y0:y1,x0:x1].sum(); tot+=c
    if c: ys,xs=np.where(off[y0:y1,x0:x1]); bad.append((int(x),int(y),int(w),int(h),int(c),int(xs.min()+x0),int(ys.min()+y0)))
print('solidos',len(R),'px de planta dentro',tot, bad[:8])
PY
