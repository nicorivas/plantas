# Fusión de las especies de flores (11-oct-2026, 06:03–06:15)

`f2-jardin` y `f3-silvestres` quedaron en `main`, una a la vez, cada una con su commit de fusión
(`git merge --no-ff`): `6215643` (f2) y `95c83a1` (f3). Las dos ramas salían del mismo `main`
(`ace8652`); f3 traía copiados, idénticos, los ajustes del motor que hizo f2 (`crowd` y el corimbo
en `inflorescence.ts`, `basalLean` y el ritmo de apertura de las matas en `blooms.ts`), y git los
juntó sin duplicarlos (lo comprobé: una sola definición de cada uno).

## Las fusiones

- **f2-jardin** (8 commits, 28 archivos, +1.588 / −6): sin conflictos. Entran `flowers/garden.ts`,
  `species/garden.ts`, `demo/jardin.html`, `test/jardin.test.ts`, la nota de §9 en
  `ARQUITECTURA-3D.md`, el informe y la revisión.
- **f3-silvestres** (7 commits, 32 archivos, +1.733 / −13): **un conflicto, en `src/index.ts`**, el
  que su informe había anunciado. Las dos ramas cambiaron la línea que exporta de `species/blooms.ts`:
  f2 sacó `foxglove` (ahora sale de `species/garden.ts`, con variedades) y f3 sacó `poppy`,
  `bellflower` y `daisy` (ahora salen de `species/wild.ts`, con variedades). Las dos intenciones
  juntas: de `blooms` queda solo `flowering` y su tipo, con un comentario que dice de dónde sale cada
  una. `blooms.ts` sigue definiendo las cuatro viejas (no se exportan); `demo/flores.ts` anda con las
  nuevas, que aceptan las mismas opciones. Lo demás (`ARQUITECTURA-3D.md`, el README de esta carpeta,
  `inflorescence.ts`, `blooms.ts`) se fusionó solo; en `ARQUITECTURA-3D.md` la nota de f2 va dentro
  de «Cómo se declara una especie de flor» y la de f3 es su propia subsección, sin pisarse.

## Pruebas y check

| Después de | `nice -n 10 npx vitest run --maxWorkers=2` | `nice -n 10 npm run check` |
|---|---|---|
| f2-jardin | 594 pasan, 1 omitida (28 archivos) | sin errores |
| f3-silvestres | 645 pasan, 1 omitida (29 archivos) | sin errores |

La omitida es `zz-sonda.test.ts`, que solo corre con su variable de entorno.

## Mirado y medido

Vite propio en el 5394 (`nice -n 10`, desde `main`; el de Nico en el 5281 no lo toqué) y una sesión
`fusion-flores` con GPU comprobada («ANGLE Metal Renderer: Apple M2»), 1440 × 900, about:blank
después de cada medida y cerrada al terminar, con el vite. Carga del laptop entre 3,1 y 4,1.

| Página | Penetración (ramas, hojas, caen, flores) | `frameMs` CPU |
|---|---|---|
| `jardin.html`, 12 especies (mocha) | 0, 0, 0, 0 | 1,3 |
| `jardin.html`, otras 6 (latte) | 0, 0, 0, 0 | 1,6 |
| `jardin.html?especie=rose` (latte, sus 6 variedades) | 0, 0, 0, 0 | 0,9 |
| `jardin.html`, 4 especies, `renderer=2d` | 0, 0, 0, 0 | 4,3 |
| `silvestres.html` (mocha, las 6 silvestres) | 0, 0, 0, 0 | 3,0 |
| `silvestres.html`, las 6 chilenas (latte) | 0, 0, 0, 0 | 1,5 |
| `silvestres.html`, `renderer=2d` | 0, 0, 0, 0 | 3,1 |
| prado silvestre (mocha / latte) | 0, 0, 0, 0 | 1,0 / 2,1 |
| prado chileno (latte) | 0, 0, 0, 0 | 2,9 |
| `flores.html` (el banco del motor) | 0, 0, 0, 0 | 3,5 |
| demo `/` | 0, 0, 0, 0 | 4,2 (mediana) |
| vivero `/#vivero` (103 plantas) | 0, 0, 0, 0 | 2,8 |
| landing `tienda.html` | 0, 0, 0, 0 | 0,6 |
| `flota.html` / `guias.html` (f3 tocó `vine.ts`) | 0, 0, 0, 0 | 5,1 / 6,7 |

Todo bajo los ~8 ms. Una lectura suelta de la demo dio 8,1 ms, así que la medí con mediana (16
muestras en 8 s, después de 15 s de crecer), alternando `main` con el worktree de `f1-motor` (el
estado de antes de estas dos fusiones) en otro puerto: **4,0 y 4,0 ms antes, 4,0 y 4,2 después**. No
hay regresión; el 0,4 de `fusion-motor.md` era una lectura baja de un valor que salta entre 0,4 y 8.

Lo que vi (tres hojas de contacto en `fusion-capturas/`): las 17 de jardín se leen como su especie
en los dos temas (girasol, hortensia en bola, dedalera y lupino en racimo, agapanto en umbela, lirio
atigrado, cala blanca), las variedades de la rosa salen distintas, las silvestres y las chilenas
también (el copihue cuelga de la repisa, el chagual con su panícula y la punta estéril, el azulillo),
los dos prados se leen como prado de lejos, y el 2D sigue dibujando las dos páginas. La demo, el
vivero, la landing, `flota` y `guias` se ven como antes.

## Lo que queda (para la integración y la revisión final)

De los informes y las revisiones de las dos pistas; no lo toqué:

- **Duplicados de API**: `wildSpecies`/`scaleWild` (f3) y `gardenSpecies`/`scaleFlowering` (f2) hacen
  lo mismo, y también `repaint` (f3) y `recolor` (f2). Conviene dejar uno de cada par.
- **El 2D de las flores grandes**: estambres y pistilo salen como cuadros claros en la tarjeta 2D
  (lirio, dalia); es `flowers/paint.ts`.
- **Del motor**: la boca de dragón se ve abierta; el capachito es una bola con capucha, no un
  zapatito; la flor vieja de la dedalera se desvanece en su sitio con un punteado; faltan
  termonastia, el girasol que sigue al sol, el color que vira con la edad y los pétalos que caen.
- **Hojas**: la rosa, la dalia y la peonía con folíolos sueltos (no hoja compuesta), la cala sin hoja
  sagitada, el trébol y el diente de león del prado con hojas de pasto.
- **De criterio, para Nico**: los rojos en mocha (amapola, añañuca, copihue, rosa) y el tamaño de las
  cabezas, agrandadas respecto de la planta para que se lean en la página.
- **De la integración**: la familia «flores» del vivero, la sección de flores de la demo, flores en
  la landing, prados vivos con `bloomSpeed`, el `README.md`.
