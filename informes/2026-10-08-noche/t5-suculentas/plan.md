# t5-suculentas: plan

Pedido 7 (suculentas). Fuente principal: `referencias/cactus-y-suculentas.md` §4, §5 y §7.

## Qué

1. **Hoja carnosa** (`src/leaves/fleshy.ts`, nuevo): un campo opcional `fleshy` en `LeafSpec`.
   Se pinta en el sprite de la hoja grande (una vez): el cuerpo en el tono de la quilla, la cara
   de arriba más clara, una línea de luz entre las dos (el canto), pruina (los tonos corridos
   hacia un velo azulado, más denso abajo y en la base, con la huella de un dedo a veces),
   punta rojiza en 2–3 pasos (más en las hojas externas y viejas), borde rojo (jade), ventana
   translúcida con estrías (Haworthia cooperi) o en media luna (perla), dientes de otro color
   (aloe pálidos, agave pardos, más la espina terminal), manchas blancas (aloe), bandas de
   tubérculos (Haworthia), huella de la hoja vecina (agave). Cuánto se ve de cada cara sale de
   la geometría 3D de la roseta (se pasa en `maturity`, que en una carnosa no decide cortes).
   Ganchos mínimos en `build.ts` (detalle desde 5 px, geometría extra) y `draw.ts` (tonos y
   pintura), y en `canvas.ts` el umbral de px para que las carnosas siempre vayan como sprite
   (el orden de pintura importa en una roseta).
2. **Genomas** en un bloque `// — t5 —` al final de `LEAVES`: echeveria, aloe, haworthia,
   cooperi, agave, jade, sedum, perla, lithops (si alcanza, kalanchoe panda).
3. **Especies** (`src/species/succulent.ts`, nuevo):
   - `echeveria`, `aloe`, `haworthia`, `agave`: roseta 3D proyectada (§4): hoja n en el azimut
     n·137,5°, elevación que sube de afuera hacia adentro, largo y ancho aparentes por la
     proyección, pintadas de atrás hacia adelante por z. Hijuelos en el aloe y la haworthia.
   - `jade`: arbolito de tronco y ramas gruesos (más que Leonardo), pares decusados de hojas
     solo en las puntas, tronco que pasa de pardo a verde.
   - `burrosTail` (Sedum morganianum) y `pearls` (Senecio rowleyanus): colas que suben un poco,
     pasan sobre el borde del macetero y cuelgan casi derechas.
   - `lithops` si alcanza.
   - Colores de la tabla §5 (mocha y latte), en mi archivo, sin tocar `render/palette.ts`.
   - Casi rígidas con el viento (bend y aleteo bajos).

## Orden

1. Captura «antes» (lab con lo más parecido que existe: pilea, peperomia, tradescantia en maceta).
2. Hoja carnosa + genoma de echeveria + especie echeveria; mirar en el lab y en el herbario.
3. Aloe, haworthia, agave (reusan la roseta 3D). Mirar.
4. Jade. Mirar.
5. Colgantes (sedum, perlas), en maceta apoyada y colgada. Mirar.
6. Lithops si hay tiempo.
7. Pruebas, README, informe, commit.

## Cómo verifico

- `npm test` y `npm run check` en verde; pruebas nuevas en `test/succulents.test.ts`:
  geometría de los genomas carnosos (sin cruces, mismo giro), orden de pintura por z,
  penetración 0 de nodos y hojas en un macetero con una tarjeta que baja, colgantes que no
  entran al macetero, determinismo con la semilla.
- Lab: `?especies=echeveria,aloe,haworthia,agave&macetas=…` en mocha y latte, hoja de
  contacto (pocas capturas, tope de ~20 imágenes).
- `garden.penetration()` = 0 y `stats().frameMs` en el lab y en la demo (presupuesto ~8 ms).
