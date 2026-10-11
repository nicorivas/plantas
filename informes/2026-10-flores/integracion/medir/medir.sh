#!/bin/bash
# medir.sh nombre url tema(dark|light) [scroll] [ancho] [captura 0|1]: mide 4 s con medir.js (CPU,
# GPU, penetración con las flores) y deja about:blank. Ancho por omisión 1440 (alto 900; a 390,
# alto 844). Captura en $S/nombre.png antes de medir si el sexto argumento es 1. Con VIVERO='{…}'
# deja ese estado del vivero en el navegador y recarga antes de medir. Con PEN=false, solo la CPU. Necesita la sesión
# «integracion-flores» abierta con GPU (encargo del 3D, «El laptop es de Nico»).
S=${S:-$(pwd)}
M="$(dirname "$0")/medir.js"
AB="agent-browser --session integracion-flores"
W=${5:-1440}; H=900; [ "$W" -lt 800 ] && H=844
$AB set viewport $W $H >/dev/null
$AB set media $3 >/dev/null
$AB open "$2" >/dev/null
[ -n "$VIVERO" ] && sleep 2 && $AB eval "localStorage.setItem('vivero', JSON.stringify($VIVERO)); location.reload(); 1" >/dev/null
sleep ${ESPERA:-10}
$AB eval "window.scrollTo(0,0)" >/dev/null
[ "$6" = 1 ] && $AB screenshot "$S/$1.png" >/dev/null
$AB eval "window.__scroll=${4:-0}; window.__pen=${PEN:-true}" >/dev/null
R=$($AB eval "$(cat $M)")
ERR=$($AB errors 2>/dev/null | head -3 | tr '\n' ' ')
$AB open about:blank >/dev/null
echo "$1 $R ${ERR:+ERR:$ERR}"
# Los demás (porplanta.js, arrastre.js, perfil.js, estirar.js) se corren con
# agent-browser --session integracion-flores eval "$(cat archivo.js)" con la página abierta.
