#!/bin/bash
# delante.sh nombre url [tema]  -> cuántos píxeles de planta caen dentro de cada sólido (vista actual)
S=b4-volumenes-revision; R=/private/tmp/claude-501/-Users-nico-Life/550c8f5d-242d-4a39-b330-fb6bbc1e5627/scratchpad/rev4
n=$1; url=$2; m=${3:-dark}
agent-browser --session $S set media $m >/dev/null
agent-browser --session $S open "$url" >/dev/null
sleep ${ESPERA:-7}
[ -n "$SCROLL" ] && { agent-browser --session $S eval "window.scrollTo(0,$SCROLL)" >/dev/null; sleep 1.5; }
agent-browser --session $S eval "(()=>{const g=window.jardin||window.garden;return JSON.stringify(g.world.solids.filter(s=>s.glyph!==-2).map(s=>[s.x-scrollX,s.y-scrollY,s.w,s.h,s.back||0]))})()" > $R/cap/$n-solidos.json
agent-browser --session $S screenshot $R/cap/$n-A.png >/dev/null
agent-browser --session $S eval "document.querySelectorAll('canvas').forEach(c=>c.style.visibility='hidden')" >/dev/null
sleep 0.3
agent-browser --session $S screenshot $R/cap/$n-B.png >/dev/null
agent-browser --session $S open about:blank >/dev/null
python3 - "$R/cap/$n" <<'PY'
import sys, json
from PIL import Image, ImageChops
p = sys.argv[1]
S = json.loads(json.loads(open(p+'-solidos.json').read()))
A = Image.open(p+'-A.png').convert('RGB'); B = Image.open(p+'-B.png').convert('RGB')
sc = A.width / 1440
D = ImageChops.difference(A, B).convert('L')
tot = 0; worst = []
for (x, y, w, h, back) in S:
    if back > 0: continue
    x0, y0, x1, y1 = int((x+1)*sc), int((y+1)*sc), int((x+w-1)*sc), int((y+h-1)*sc)
    x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(A.width, x1), min(A.height, y1)
    if x1 <= x0 or y1 <= y0: continue
    c = D.crop((x0, y0, x1, y1)); n = sum(1 for v in c.getdata() if v > 40)
    if n: worst.append((n, [round(x), round(y), round(w), round(h)])); tot += n
worst.sort(reverse=True)
print('px sobre sólidos:', tot, worst[:6])
PY
