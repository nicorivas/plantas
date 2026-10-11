#!/bin/bash
# cpu.sh nombre url tema [scroll] [ancho]: como medir.sh, pero con cpu.js (sin penetración entre cuadros).
M="$(dirname "$0")/cpu.js"
AB="agent-browser --session integracion"
W=${5:-1440}; H=900; [ "$W" -lt 800 ] && H=844
$AB set viewport $W $H >/dev/null; $AB set media $3 >/dev/null
$AB open "$2" >/dev/null; sleep ${ESPERA:-9}
$AB eval "window.scrollTo(0,0); window.__scroll=${4:-0}" >/dev/null
R=$($AB eval "$(cat $M)")
$AB open about:blank >/dev/null
echo "$1 $R"
