# Historia de la noche

Los commits del repo del taller, del más nuevo al más viejo, con los archivos que tocó cada uno. El repo del taller no se conservó: esta es su copia en texto.

```

40145e3 2026-10-08 02:08  revisión final: el abedul de la escena con su corteza, el texto del gigante cierto también en el teléfono

 demo/gigante.html | 2 +-
 demo/index.html   | 2 +-
 2 files changed, 2 insertions(+), 2 deletions(-)

6cbf440 2026-10-08 01:50  integración: el vivero con las 65 plantas y los 15 maceteros, cactus y suculentas en la demo y la landing, hojas angostas en lote, hojas fuera de la ventana quietas, README y referencias/README

 README.md                |  94 +++++++++++++---
 demo/index.html          | 288 ++++++++++++++++++++++++++++++++++++-----------
 demo/tienda.html         |  42 +++++--
 referencias/README.md    |  37 ++++++
 scripts/sitio.mjs        |  13 ++-
 src/leaves/build.ts      |  19 +++-
 src/physics/leaves.ts    |  11 ++
 src/plant.ts             |   6 +-
 test/integracion.test.ts |  93 +++++++++++++++
 test/leafgeom.test.ts    |  15 ++-
 10 files changed, 526 insertions(+), 92 deletions(-)

b2e8216 2026-10-08 01:16  fusión: t5-suculentas (hoja carnosa y nueve suculentas)

155bc9f 2026-10-08 01:15  fusión: t4-cactus (cactus con cuerpo, costillas, areolas y espinas)

97cb36a 2026-10-08 01:15  fusión: t3-tallos (curva elástica de los tallos y diez especies de interior)

ad4142a 2026-10-08 01:14  t5-suculentas: revisión, lo medido al final

 README.md | 2 +-
 1 file changed, 1 insertion(+), 1 deletion(-)

37fe236 2026-10-08 01:13  t4-cactus, revisión: barril en bandeja de bonsái, paletas parejas, nada fuera de la página, tono sin bloques

 README.md             | 11 ++++++-----
 src/render/body.ts    | 29 +++++++++++++++++++++++++----
 src/species/cactus.ts | 28 +++++++++++++++++++++++-----
 test/cactus.test.ts   | 43 ++++++++++++++++++++++++++++++++++++++++++-
 4 files changed, 96 insertions(+), 15 deletions(-)

abc2a45 2026-10-08 01:13  t5-suculentas: revisión (sin palitos bajo las rosetas ni los Lithops, jade con copa y corteza, carnosas sin agujeros, agave más ancho)

 README.md                | 14 ++++++----
 src/leaves/build.ts      |  5 ++--
 src/leaves/spec.ts       | 10 ++++---
 src/species/succulent.ts | 68 +++++++++++++++++++++++++++++++++---------------
 test/succulents.test.ts  | 42 ++++++++++++++++++++++++++----
 5 files changed, 102 insertions(+), 37 deletions(-)

95a32d2 2026-10-08 01:10  t3-tallos (revisión): palmeras más altas que anchas, rosetas con su arco, helecho de Boston en mata, sin cortar esquinas

 README.md               | 14 ++++++----
 src/species/conifer.ts  | 32 ++++++++++++++++++----
 src/species/elastica.ts | 19 +++++++++++--
 src/species/foliage.ts  | 45 ++++++++++++++++++++----------
 src/species/rosette.ts  | 12 ++++++--
 test/tallos.test.ts     | 73 +++++++++++++++++++++++++++++++++++++++++++++++++
 6 files changed, 164 insertions(+), 31 deletions(-)

0a15651 2026-10-08 00:56  t4-cactus: cactus con cuerpo, costillas, areolas y espinas

 README.md             |  43 ++-
 demo/cactus.html      |  26 ++
 demo/cactus.ts        |  77 +++++
 src/index.ts          |   1 +
 src/physics/bend.ts   |   8 +-
 src/plant.ts          |   3 +
 src/render/body.ts    | 857 ++++++++++++++++++++++++++++++++++++++++++++++++++
 src/render/canvas.ts  |   5 +-
 src/skeleton.ts       |   4 +
 src/species/cactus.ts | 743 +++++++++++++++++++++++++++++++++++++++++++
 src/species/types.ts  |   3 +
 test/cactus.test.ts   | 198 ++++++++++++
 12 files changed, 1965 insertions(+), 3 deletions(-)

0d7c8b0 2026-10-08 00:48  t5-suculentas: hoja carnosa y nueve suculentas

 README.md                |  64 +++++-
 demo/suculentas.html     |  23 ++
 demo/suculentas.ts       |  62 +++++
 src/index.ts             |   1 +
 src/leaves/build.ts      |  15 +-
 src/leaves/draw.ts       |  17 +-
 src/leaves/fleshy.ts     | 504 ++++++++++++++++++++++++++++++++++++++++
 src/leaves/spec.ts       |  75 ++++++
 src/render/canvas.ts     |   5 +-
 src/species/succulent.ts | 583 +++++++++++++++++++++++++++++++++++++++++++++++
 test/leafgeom.test.ts    |   5 +-
 test/succulents.test.ts  | 258 +++++++++++++++++++++
 12 files changed, 1599 insertions(+), 13 deletions(-)

aa9404b 2026-10-08 00:44  t3-tallos: curva elástica de los tallos y diez especies de interior

 README.md               |  52 ++++
 src/index.ts            |   1 +
 src/leaves/spec.ts      |  53 ++++
 src/species/conifer.ts  | 103 +++++--
 src/species/elastica.ts | 121 +++++++++
 src/species/foliage.ts  | 698 ++++++++++++++++++++++++++++++++++++++++++++++++
 src/species/meadow.ts   |  49 +++-
 src/species/rosette.ts  | 231 +++++++++-------
 src/species/vine.ts     |  14 +-
 test/tallos.test.ts     | 168 ++++++++++++
 10 files changed, 1360 insertions(+), 130 deletions(-)

60179bb 2026-10-08 00:09  fusión: t6-macetas (nueve formas y diez terminaciones de macetero)

b4ce06a 2026-10-08 00:08  fusión: t2-hojas (color por especie y nervaduras de contraste)

12f212d 2026-10-08 00:08  fusión: t1-troncos (troncos, ramas, corteza y gigantes)

7b8a912 2026-10-08 00:08  referencias: árboles y tallos, hojas y nervaduras, cactus y suculentas, especies y maceteros

 referencias/arboles-y-tallos.md     | 299 ++++++++++++++++++++++++++++++++++
 referencias/cactus-y-suculentas.md  | 299 ++++++++++++++++++++++++++++++++++
 referencias/especies-y-maceteros.md | 300 ++++++++++++++++++++++++++++++++++
 referencias/hojas-y-nervaduras.md   | 311 ++++++++++++++++++++++++++++++++++++
 4 files changed, 1209 insertions(+)

9ae06d3 2026-10-08 00:06  t1-troncos, revisión: pie sin hueco, tronco recortado en el suelo, copa sin peine, gigante en el teléfono

 README.md                   |  9 ++++++---
 demo/gigante.html           | 13 ++++++++++---
 src/render/bark.ts          | 13 +++++++++++++
 src/render/canvas.ts        | 24 +++++++++++++++++++++---
 src/species/architecture.ts |  2 +-
 src/species/tree.ts         |  2 +-
 test/trees.test.ts          | 20 ++++++++++++++++++++
 7 files changed, 72 insertions(+), 11 deletions(-)

3a6d767 2026-10-07 23:53  t2-hojas: revisión — red de la fitonia en maceta, envés y brote sin gris, lima, lab con tema

 README.md                |  3 ++-
 demo/lab.ts              |  5 ++++-
 src/leaves/build.ts      | 13 ++++++++++---
 src/leaves/draw.ts       | 19 +++++++++++++------
 src/leaves/spec.ts       |  2 +-
 src/plant.ts             | 24 +++++++++++++++++++++---
 src/render/palette.ts    |  5 +++--
 test/hojas-color.test.ts | 39 ++++++++++++++++++++++++++++++++++++++-
 8 files changed, 92 insertions(+), 18 deletions(-)

4bb6115 2026-10-07 23:42  t6-macetas (revisión): verdín a manchones y reflejos del cobre, capas de la esfera en mocha, hilo de la kokedama, pintado en caras planas, sello del cajón, terrazo más barato

 README.md         |  4 +--
 src/pot.ts        | 74 ++++++++++++++++++++++++++++++++++++++++++-------------
 test/pots.test.ts | 13 ++++++++++
 3 files changed, 72 insertions(+), 19 deletions(-)

282ca74 2026-10-07 23:42  t1-troncos: arquitectura de árbol, alometría, corteza por especie, árboles con nombre y gigantes

 README.md                   |  50 +++-
 demo/gigante.html           | 133 ++++++++++
 demo/lab.ts                 |   5 +-
 src/index.ts                |   2 +
 src/render/bark.ts          | 602 ++++++++++++++++++++++++++++++++++++++++++++
 src/render/canvas.ts        | 161 +++++++++++-
 src/render/palette.ts       |  42 ++++
 src/skeleton.ts             |   2 +
 src/species/architecture.ts | 318 +++++++++++++++++++++++
 src/species/colonize.ts     |  24 +-
 src/species/tree.ts         | 184 ++++++++++----
 src/species/trees.ts        | 121 +++++++++
 src/species/types.ts        |  19 ++
 test/trees.test.ts          | 140 +++++++++++
 14 files changed, 1742 insertions(+), 61 deletions(-)

748ea9d 2026-10-07 23:36  t2-hojas: color por especie y nervaduras de contraste

 README.md                |  40 ++++++-
 demo/hojas.ts            |  16 ++-
 src/index.ts             |   3 +
 src/leaves/build.ts      | 281 +++++++++++++++++++++++++++++++++++++++++++++--
 src/leaves/draw.ts       | 100 +++++++++++++++--
 src/leaves/spec.ts       | 205 ++++++++++++++++++++++++++++++++--
 src/plant.ts             |  45 ++++++--
 src/render/canvas.ts     |   9 +-
 src/render/palette.ts    | 128 ++++++++++++++++++++-
 src/species/rosette.ts   |  45 ++++++++
 test/hojas-color.test.ts | 194 ++++++++++++++++++++++++++++++++
 11 files changed, 1018 insertions(+), 48 deletions(-)

a291739 2026-10-07 23:28  t6-macetas: nueve formas y diez terminaciones de macetero

 README.md             |  39 ++-
 demo/macetas.html     |  23 ++
 demo/macetas.ts       |  70 ++++
 src/index.ts          |   1 +
 src/pot.ts            | 948 ++++++++++++++++++++++++++++++++++++++++++++------
 src/render/palette.ts |  64 +++-
 test/pots.test.ts     | 175 +++++++++-
 7 files changed, 1199 insertions(+), 121 deletions(-)

3bc8e72 2026-10-07 22:46  base: plantas al 2026-10-07, antes de la noche

 .gitignore              |    4 +
 README.md               |  374 ++++++++++++
 demo/hojas.html         |   19 +
 demo/hojas.ts           |   64 +++
 demo/index.html         |  584 +++++++++++++++++++
 demo/lab.html           |   19 +
 demo/lab.ts             |   27 +
 demo/minimo.html        |   26 +
 demo/plantas.js         |    3 +
 demo/style.css          |  105 ++++
 demo/tienda.html        |  338 +++++++++++
 package-lock.json       | 1461 +++++++++++++++++++++++++++++++++++++++++++++++
 package.json            |   33 ++
 scripts/sitio.mjs       |   27 +
 src/core/color.ts       |   57 ++
 src/core/geom.ts        |  186 ++++++
 src/core/grid.ts        |   39 ++
 src/core/noise.ts       |   52 ++
 src/core/rng.ts         |   29 +
 src/dom.ts              |  241 ++++++++
 src/garden.ts           |  367 ++++++++++++
 src/index.ts            |   18 +
 src/leaves/build.ts     |  834 +++++++++++++++++++++++++++
 src/leaves/draw.ts      |  276 +++++++++
 src/leaves/spec.ts      |  146 +++++
 src/physics/bend.ts     |  262 +++++++++
 src/physics/leaves.ts   |  499 ++++++++++++++++
 src/physics/wind.ts     |   67 +++
 src/plant.ts            |  377 ++++++++++++
 src/pot.ts              |  555 ++++++++++++++++++
 src/render/canvas.ts    |  332 +++++++++++
 src/render/palette.ts   |   82 +++
 src/skeleton.ts         |  170 ++++++
 src/species/colonize.ts |  213 +++++++
 src/species/conifer.ts  |  184 ++++++
 src/species/light.ts    |   62 ++
 src/species/meadow.ts   |  166 ++++++
 src/species/rosette.ts  |  199 +++++++
 src/species/tree.ts     |  328 +++++++++++
 src/species/types.ts    |  114 ++++
 src/species/vine.ts     |  181 ++++++
 test/bend.test.ts       |  116 ++++
 test/growth.test.ts     |  197 +++++++
 test/helpers.ts         |   55 ++
 test/leafgeom.test.ts   |  121 ++++
 test/leaves.test.ts     |   96 ++++
 test/pots.test.ts       |  106 ++++
 tsconfig.build.json     |   11 +
 tsconfig.json           |   15 +
 vite.config.ts          |   21 +
 50 files changed, 9858 insertions(+)
```
