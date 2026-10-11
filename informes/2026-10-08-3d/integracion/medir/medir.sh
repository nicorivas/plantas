#!/bin/bash
# medir.sh nombre url tema(dark|light) [scroll] [ancho]: captura en $S/nombre.png, mide 4 s (CPU,
# GPU, penetración cada 4 cuadros, con muestra-scroll.js de la revisión de la base) y deja
# about:blank. Ancho por omisión 1440 (alto 900; a 390, alto 844). Necesita la sesión
# «integracion» abierta con GPU (ver encargo.md).
S=${S:-$(pwd)}
M="$(dirname "$0")/../../revision-base/medir/muestra-scroll.js"
AB="agent-browser --session integracion"
W=${5:-1440}; H=900; [ "$W" -lt 800 ] && H=844
$AB set viewport $W $H >/dev/null
$AB set media $3 >/dev/null
$AB open "$2" >/dev/null
sleep ${ESPERA:-9}
$AB eval "window.scrollTo(0,0)" >/dev/null
$AB screenshot "$S/$1.png" >/dev/null
if [ -n "$4" ] && [ "$4" != 0 ]; then $AB eval "window.__scroll=$4" >/dev/null; else $AB eval "window.__scroll=0" >/dev/null; fi
R=$($AB eval "$(cat $M)")
X=$($AB eval "JSON.stringify({sw:document.documentElement.scrollWidth,w:innerWidth,fb:(window.jardin||window.garden).stats().fallback,pl:(window.jardin||window.garden).stats().plants})")
ERR=$($AB errors 2>/dev/null | head -3 | tr '\n' ' ')
$AB open about:blank >/dev/null
echo "$1 $R $X ${ERR:+ERR:$ERR}"
