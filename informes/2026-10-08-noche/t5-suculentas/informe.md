# t5-suculentas: informe

Pedido 7 de Nico («considera suculentas»). Rama `t5-suculentas`, sobre `main` después de la
fusión 1 (t1, t2, t6). `npm test`: 185 pruebas en verde (155 al partir: 30 nuevas); `npm run
check` en verde.

## Qué hice

**Hoja carnosa** (`src/leaves/fleshy.ts`, nuevo). Un campo opcional `fleshy` en `LeafSpec`. Se
pinta una vez, en la imagen de la hoja grande:

- grosor: el cuerpo en el tono de la quilla, una sombra junto al borde de abajo, la cara de
  arriba más clara y el canto entre las dos, como línea de luz. Cuánto se ve de cada cara lo
  decide la especie: en una carnosa `maturity` es `face` (0 la quilla, 1 la cara de arriba),
  sin tocar `skeleton.ts` ni `plant.ts`;
- pruina (velo azulado, más en la quilla y la base, y a veces la huella de un dedo), punta
  roja en 2–3 pasos que baja por los bordes (más en las hojas viejas/de afuera), banda roja
  del jade, ventanas (punta estriada de la cooperi, media luna de la perla, ventana oscura con
  puntos y líneas rojas del Lithops), dientes rellenos de otro color (aloe pálidos, agave
  pardos), espina terminal y huella de la hoja vecina (agave), manchas del aloe (más en las
  jóvenes) y bandas de tubérculos de la Haworthia;
- tonos con nombre (`fleshTone`) de la tabla §5 de la referencia, en mocha y latte, con
  respaldo para paletas propias (de un solo color sigue siendo un color).

Ganchos mínimos fuera de mis archivos: `build.ts` (detalle desde `FLESH_PX` = 5 px para las
carnosas y la geometría carnosa pasa por la misma curvatura), `draw.ts` (sombras carnosas en
`shades`, la pintura en vez de la mitad iluminada y las venas, y el lado de la cara con
histéresis para que una hoja vertical no salte de lado a cada vaivén), `canvas.ts` (las
carnosas van siempre como sprite, de a una, para respetar el orden de pintura de la roseta;
dos líneas) y `spec.ts` (el campo y un bloque `// — t5 —` al final de `LEAVES` con 9 genomas).

**Especies** (`src/species/succulent.ts`, nuevo), exportadas en una línea propia de `index.ts`:

- `echeveria`, `aloe`, `haworthia`, `cooperi`, `agave`: la roseta 3D proyectada de §4. Hoja n
  en el azimut n·137,5°, elevación que sube de afuera hacia adentro, largo y ancho aparentes
  por la proyección del largo, ancho y grosor, cara visible por la normal, pintadas de atrás
  hacia adelante. Hijuelos (abanico de dos filas en el aloe), vara floral en la echeveria,
  `marginata` en el agave.
- `jade`: tronco corto y grueso (radio H/13), horquetas de 2–3 ramas, pares decusados solo en
  los tres últimos nodos de cada punta (de costado se ven enteros; de frente, uno corto
  adelante mostrando la quilla y otro atrás), tronco pardo grisáceo que se vuelve verde.
- `burrosTail` y `pearls`: colas que suben un poco, pasan sobre el borde (con un tope de giro,
  la curva sale redonda) y cuelgan derecho; trenza en espiral o perlas alternadas.
- `lithops`: pares de hojas truncadas, sobre la tierra, colonias de colores distintos,
  margarita desde la fisura a veces.

`demo/suculentas.html` (nueva): hoja de contacto, apoyadas y `?colgar=1`, `&tema=latte`.
README: fila en «Especies», sección «Suculentas», genomas, «Lo medido» y «Archivos».

## Qué tomé de cada referencia

- `cactus-y-suculentas.md` (la mía): §4 la roseta de perfil (azimut áureo, elevación 5–20°
  afuera y 60–80° adentro, z para el pintor, el «alcachofa»); la hoja carnosa (grosor/largo
  0,17, ancho/largo 0,38 de la patente USPP34476; cara de arriba clara, quilla oscura, canto de
  luz); la pruina más densa abajo y la huella del dedo; las puntas rosadas en 2–3 pasos en el
  último 15–25 %, más en las externas; aloe (dientes pálidos, manchas más en el joven, abanico
  juvenil), Haworthia (bandas de tubérculos, ventanas estriadas de la cooperi), agave (dientes
  pardos, espina, huella de la vecina, `Marginata`), jade (tronco más grueso que Leonardo, pares
  decusados, borde rojo, tronco que pasa de verde a pardo), sedum y senecio (cuelgan derecho,
  casi sin S; perlas con media luna), Lithops (fisura, ventana arriba con puntos y líneas rojas,
  margarita). §5: todos los colores (echeveria `#7fa7b6`/`#79a5be`, velo `#c1caf9`, punta
  `#efbbc0`/`#e16469`, jade y borde, aloe y mancha, haworthia y ventana, agave y diente, sedum,
  perla y media luna, lithops y ventana). §7.4: el barro con plato y el cuenco bajo en la hoja
  de contacto.
- Desviaciones con razón: el ancho aparente mínimo de una hoja de canto es 0,62 del real (de
  canto pura se veía como púas; una hoja cóncava que se curva en la punta muestra más); 36 hojas
  en la echeveria (la referencia dice que 30–60 bastan); la cola de burro con hojas cada 0,36
  de su largo y a 29° del tallo (más apretadas costaban 8 ms por cuadro colgadas); dientes y
  espinas exagerados en tamaño para que se lean a escala de pantalla, como sugiere la §1. La
  cooperi lleva un tono que la referencia no da en receta (lo saqué entre el de la haworthia y
  su ventana) y los dientes del aloe un crema que tampoco está en la tabla.
- `especies-y-maceteros.md`: solo los maceteros de la hoja de contacto (cuenco de piedra,
  concreto, gres moteado, negro mate, kokedama y esfera de vidrio colgada).

## Medidas

Chrome sin pantalla, DPR 1, máquina con carga alta (load average 15: otras pistas corriendo),
mediana de 120 cuadros:

| Página | ms por cuadro (mediana / p90) | Penetración |
|---|---|---|
| `demo/index.html` (sin suculentas; para comparar en la misma carga) | 5,6–5,7 / 7,5 | 0 / 0 / 0 |
| `demo/suculentas.html` (10 plantas, 517 hojas carnosas) | 3,1–3,6 / 5,0–5,3 | 0 / 0 / 0 |
| `demo/suculentas.html?tema=latte` | 3,4–3,9 / 6,1 | 0 |
| `demo/suculentas.html?colgar=1` (5 plantas, 577 hojas) | 4,0–4,4 / 7,0–7,5 | 0 |
| `lab.html` echeveria, aloe, agave, jade, viento 1,5 | 1,7 / 3,2 | 0 |

El costo de una carnosa está en dibujar: un `drawImage` girado por hoja (~5 µs sin GPU). Medí
4,4 ms de dibujo contra 1,3 de física en las colgadas antes de ralear la cola de burro.

Pruebas nuevas (`test/succulents.test.ts`, 30): geometría carnosa de los 9 genomas a 8, 30 y 80
px (canto dentro de la silueta), la cara visible según `maturity`, el dibujo de cada especie
(dientes, espina, huella, bandas, ventanas, borde, pruina; punta roja más en las viejas,
manchas más en las jóvenes), determinismo, cara más clara que la quilla y un color por especie
en mocha y latte, paleta de un color; la roseta proyectada (abiertas afuera, erguidas al
centro, pintor de atrás hacia adelante), el jade (tronco grueso, hojas en pares solo en las
puntas), las 9 especies en macetero con viento fuerte 240 pasos (0 px de nodos y de sondas de
hojas), colgantes colgadas (a los dos lados y bajo el macetero, 0 px), una tarjeta que baja
sobre una echeveria y un agave hasta 12 px del eje (0 px) y determinismo de las especies.

**Prueba existente que cambié:** `test/leafgeom.test.ts` exigía `detailed === size >= 22`
para todo genoma; ahora `size >= (spec.fleshy ? FLESH_PX : 22)`, porque las carnosas llevan su
detalle desde 5 px a propósito.

## Capturas (`capturas/`)

- Antes: `antes-lab-mocha.png` (lo más parecido que había: pilea, peperomia, tradescantia y
  fitonia en maceta; no había suculentas).
- Después: `despues-mocha.png`, `despues-latte.png` (las diez apoyadas) y
  `despues-colgadas.png` (mocha, en macramé, kokedama y esfera).
- Iteraciones: `v1`…`v11` (echeveria rosada y chica → más ancha y con la punta solo en las
  viejas; dientes como trazos gruesos → rellenos chicos; jade «chupetín» → tronco corto que se
  abre bajo; colas en arco alto → curva redonda sobre el borde; herbario carnoso en `v5`).

## Pendiente

- Kalanchoe tomentosa (panda, fieltro) no la hice.
- Las colas cuelgan solo a los costados: una cola delante del macetero chocaría con su caja
  (el macetero es sólido); habría que dejar pasar colas por delante sin colisión.
- Las hojas carnosas cuestan un sprite cada una: un jardín con muchas colgantes largas se
  acerca al presupuesto. Un dibujo en lote de dos tonos para las carnosas de menos de ~8 px
  ayudaría, a costa del orden de pintura.
- El vivero, la demo y la landing no las muestran todavía (es de la integración); la hoja de
  contacto está en `demo/suculentas.html`.
- La echeveria con vara: las flores son estrellas de 5 pétalos; la referencia las describe
  acampanadas.
