#!/bin/bash
# medir.sh nombre url tema(dark|light) [scroll]: captura en $S/nombre.png, mide 4 s (CPU, GPU,
# penetración cada 4 cuadros, con muestra-scroll.js de la revisión de la base) y deja about:blank.
# Necesita la sesión «fusion» abierta con GPU (ver encargo.md).
S=${S:-$(pwd)}
M="$(dirname "$0")/../../revision-base/medir/muestra-scroll.js"
AB="agent-browser --session fusion"
$AB set media $3 >/dev/null
$AB open "$2" >/dev/null
sleep 9
$AB eval "window.scrollTo(0,0)" >/dev/null
$AB screenshot "$S/$1.png" >/dev/null
if [ -n "$4" ]; then $AB eval "window.__scroll=$4" >/dev/null; fi
R=$($AB eval "$(cat $M)")
ERR=$($AB errors 2>/dev/null | head -3 | tr '\n' ' ')
$AB open about:blank >/dev/null
echo "$1 $R ${ERR:+ERR:$ERR}"
