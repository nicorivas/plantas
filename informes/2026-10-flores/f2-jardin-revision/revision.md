# f2-jardin: revisión (11-oct-2026, 04:45–05:10)

Revisión con ojos nuevos de la pista de jardín y de florista (rama `f2-jardin`, commits hasta
`73e7c90`), buscando que no cumpla: especies que no se reconocen, colores falsos, crecimiento que no
es el de la planta, poca variedad, pétalos de papel, presupuesto, penetración, páginas rotas.

Cómo: puerto 5392, sesión `f2-jardin-revision` con la GPU comprobada («ANGLE Metal Renderer: Apple
M2»), una sola, about:blank después de cada medida o captura; vite y vitest con `nice -n 10`,
vitest con `--maxWorkers=2`. Carga del laptop entre 2,2 y 3,8. Miré las 86 variedades de cerca en
mocha (seis hojas de contacto, una por grupo de especies), las 17 juntas y el macizo en los dos
temas, las etapas y el 2D; leí 15 imágenes. Medí a DPR 1 y a DPR 2 (el retina del laptop: la
medida del implementador era a DPR 1).

## Veredicto

**Aceptable, y bien después de los arreglos.** Las 17 especies se reconocen de cerca y el macizo se
lee como un macizo; la variedad es real (forma, no solo color: rosa mosqueta, dalia pompón y cactus,
peonía sencilla, lirio tigre/oriental/regio/asiático, crisantemo sencillo). Penetración 0 en todas
las páginas, en 3D y en 2D; pruebas y tipos en verde. Pero había cuatro defectos de los que el
encargo pide cazar, y los arreglé.

## Lo que encontré y arreglé

1. **Colores falsos en mocha.** El amarillo de mocha es pastel (`#f9e2af`) y mezclado con durazno da
   crema o damasco: **el girasol de mocha se veía como una margarita crema**, el tulipán amarillo era
   damasco, el crisantemo amarillo crema, y el iris amarillo tenía los standards grises (mezclados
   con `text`). Además varias variedades no se distinguían de su vecina en mocha: el **lupino azul
   era malva, igual al púrpura** (ΔE 9,8) y el **bicolor igual al rosa** (ΔE 2,2); el tulipán rojo
   se leía rosado al lado del rosado; la peonía roja era un rosa viejo; la dalia sencilla
   ('Bishop of Llandaff', escarlata) salía rosada; el cosmos magenta casi el rosado (ΔE 9,4).
   Arreglo (solo mocha; latte no cambia): un `GOLD` (`#f0b020`) hacia el que van los amarillos de
   girasol, tulipán, crisantemo, clavel, cala, iris, lirio asiático, lupino y boca de dragón; el azul
   del lupino desde `blue`, el bicolor púrpura con estandarte amarillo ('Manhattan Lights'); rojos
   más hondos con `deepRed` (tulipán 0,38, peonía 0,45) o hacia un escarlata (dalia sencilla); el
   magenta del cosmos más hondo. Capturas: `antes-mocha.jpg`, `despues-mocha.jpg`,
   `despues-latte.jpg`.
2. **El cosmos se veía como un ramo apretado** (y el crisantemo como un muñeco de nieve: dos cabezas
   una sobre otra). Causa, en el motor: en un corimbo la primera cabeza sale en el azimut 0 del marco
   del eje, que es hacia quien mira; con 2 o 3 cabezas y la cámara de frente, una tapa a la otra. En
   el esqueleto la distancia en pantalla entre las dos cabezas más cercanas era 0,24–0,42 sumas de
   radios (se tocaban siempre). Arreglo mínimo en `growInflorescence`: en un corimbo las dos primeras
   salen a uno y otro lado de quien mira (`az += frontAzimuth − div/2`), y ninguna de abajo hacia la
   pared (allí `placeBloom` las achicaba). Con pedicelos algo más largos y abiertos en el cosmos y el
   crisantemo, la distancia pasa a 1,1 y 0,9 de mediana. Solo afecta a corimbos (hoy, solo de esta
   pista: cosmos, crisantemo, lirio asiático, rosa mosqueta). `macizo-antes-despues-mocha.jpg`.
3. **`hydrangea({ ph: 4.5 })`, como lo documentan el informe y `ARQUITECTURA-3D.md`, no compilaba**
   (TS2353: `ph` no existe en `GardenFlowerOptions`): el tipo `GardenFlower` no aceptaba opciones
   propias. Ahora `GardenFlower<O>` y la hortensia declara `ph`. La prueba nueva lo usa, así que
   `npm run check` lo vigila.
4. **El título de `jardin.html` mentía** con `&cerca=` sin `especie`: decía «tulip» (la especie de
   omisión) aunque se vieran otras.

Pruebas nuevas en `test/jardin.test.ts` («lo que vio la revisión»): dos variedades que solo cambian
de color se distinguen en las dos paletas (ΔE ≥ 10 en el verticilo que más cambia); los amarillos de
mocha tienen b* > 40; un corimbo abre sus cabezas a los lados (cosmos y crisantemo); `ph` da azul en
suelo ácido y rosado en neutro. Las tres primeras fallan sin los arreglos. Suite: **594 pasan, 1
omitida**; `npm run check` sin errores.

## Medidas (M2, GPU comprobada, 1440 × 900, viento 0,6; la CPU incluye `penetration()` por cuadro)

| Página | DPR | CPU p50 / p90 / p99 (ms) | GPU p50 / p90 | Penetración |
|---|---|---|---|---|
| Macizo de las 17 (34 matas, 4.820 nodos), mocha | 1 | 3,4 / 5,9 / 6,4 | 7,7 / 8,6 | 0 |
| El mismo, latte | 1 | 3,1 / 5,4 / 6,1 | 7,6 / 8,5 | 0 |
| Las 17 de cerca + macizo | 1 | 1,9 / 2,7 / 4,5 | 6,8 / 7,3 | 0 |
| Macizo en 2D | 1 | 4,9 / 6,1 / 6,9 | — | 0 |
| Macizo de las 17, con los arreglos, mocha / latte | 2 | 3,3 / 4,9 / 6,1 · 3,1 / 5,7 / 6,6 | 7,3 / 8,1 · 6,0 / 8,5 | 0 |
| Macizo en 2D, con los arreglos | 2 | 5,0 / 6,0 / 6,4 | — | 0 |
| Macizo de dobles (peonía, crisantemo, dalia, clavel, rosa) | 2 | 2,7 / 3,7 / 4,8 | 9,3 / 10,1 | 0 |
| Macizo de racimos (lavanda, lupino, dedalera, boca de dragón, hortensia; 11.543 nodos) | 1 | 4,3 / 7,6 / 8,2 | 3,7 / 3,8 | 0 |
| `flores.html` | 2 | 1,7 / 3,3 / 4,1 | 2,7 / 3,2 | 0 |
| Demo `/` con scroll, sin `penetration()`: esta rama / `main` | 2 | 4,5–4,8 / 9,3–9,5 / 12 · 4,7 / 9,1 / 12,1 | 5,7 / 7,1 · igual | — |

La CPU queda bajo 8 ms en las páginas de la pista. Dos cosas al borde: el macizo de racimos llega a
8,2 en el p99 (una flor por nodo: 11.500 nodos en 34 matas; es lo que `ARQUITECTURA-3D.md` ya dice de
la lavanda) y el GPU de las dobles a DPR 2 (9–10 ms). Probé subir el umbral de malla de las cabezas
de muchas piezas (`MESH_MIN_PX` × piezas/48): ganaba solo 13 % (9,3 → 8,1 ms) y pasaba las peonías a
tarjeta, que de cerca se ven más planas; no lo dejé. Una primera medida de 29 ms en ese macizo no se
repitió (fue el arranque de la página). La demo pasa de 8 ms en el p90 igual en `main`: no es de esta
pista.

## Lo que queda (no lo arreglé)

- **La boca de dragón se ve abierta**, como un pensamiento de frente con el paladar amarillo, no como
  la boca cerrada de la personada (el implementador ya lo dijo). Pide una pieza que se curve hacia el
  eje desde la boca del tubo.
- **Las hojas compuestas no están**: la rosa, la dalia y la peonía llevan folíolos sueltos, y las
  hojas de la cala son lanceoladas, no sagitadas. De lejos pasa; de cerca, la rosa se lee como
  camelia por la hoja.
- **La flor más vieja de la dedalera se ve como una malla punteada**: es el pétalo que cae y se
  desvanece con dithering en su lugar (del motor, `ARQUITECTURA-3D.md` §9 «Lo que falta»). Se nota
  en todas las dedaleras, abajo del racimo.
- El lirio asiático (corimbo de 3–5) todavía junta dos cabezas al centro, una delante de otra; en la
  planta real también se tapan, lo dejé.
- Las capturas de página completa (`screenshot --full`) no dibujan lo que queda bajo la ventana (el
  lienzo es fijo): para mirar `&vista=etapas` hay que hacer scroll. No es un defecto de la página.
- El GPU de un prado de dobles a DPR 2, para la integración: un nivel de detalle por pieza (menos
  tramos en piezas chicas) más que por cabeza.

## Avisos

Commit propio con los arreglos y dos avisos «Corregida: …» a Plants, los dos entregados (forma:
cosmos y crisantemo, `20261011050742-4ec27c29`; colores de mocha, `20261011050745-e72f8691`). Al
terminar bajé el vite del 5392 y cerré el navegador: para abrir los enlaces, desde el worktree,
`nohup nice -n 10 npx vite demo --port 5392 --strictPort > /tmp/vite-5392.log 2>&1 &`. Los de la pista que telar retuvo (cala, iris, lirio, agapanto) y los cinco que el
implementador no mandó siguen pendientes de Nico (`telar mensaje --retenidos`).
