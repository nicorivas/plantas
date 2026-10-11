#!/bin/bash
# medir.sh nombre url tema(dark|light) [scroll] [ancho]: como integracion/medir/medir.sh, con la
# sesión «revision-final» y DPR=2 en el entorno para medir como en la pantalla de Nico. Ojo: en
# agent-browser, `screenshot` devuelve el DPR a 1: con DPR 2 no se captura, y la página dice qué
# DPR vio. Deja about:blank.
S=${S:-$(pwd)}
M=/Users/nico/Life/nico/proyectos/plantas/informes/2026-10-08-3d/revision-base/medir/muestra-scroll.js
AB="agent-browser --session revision-final"
W=${5:-1440}; H=900; [ "$W" -lt 800 ] && H=844
$AB set media $3 >/dev/null
$AB set viewport $W $H ${DPR:-1} >/dev/null
$AB open "$2" >/dev/null
sleep ${ESPERA:-9}
$AB eval "window.scrollTo(0,0)" >/dev/null
[ "${DPR:-1}" = 1 ] && $AB screenshot "$S/$1.png" >/dev/null
if [ -n "$4" ] && [ "$4" != 0 ]; then $AB eval "window.__scroll=$4" >/dev/null; else $AB eval "window.__scroll=0" >/dev/null; fi
R=$($AB eval "$(cat $M)")
D=$($AB eval "devicePixelRatio")
X=$($AB eval "JSON.stringify({sw:document.documentElement.scrollWidth,w:innerWidth,fb:(window.jardin||window.garden).stats().fallback,pl:(window.jardin||window.garden).stats().plants})")
ERR=$($AB errors 2>/dev/null | head -3 | tr '\n' ' ')
$AB open about:blank >/dev/null
echo "$1 dpr=$D $R $X ${ERR:+ERR:$ERR}"
