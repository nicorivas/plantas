# Fusión 2: t3-tallos, t4-cactus, t5-suculentas

8 de octubre de 2026, de 01:10 a 01:25 más o menos. Repo `W/plantas`, rama `main`, sobre
`60179bb` (la fusión 1).

## Qué quedó en main

| Commit | Qué |
|---|---|
| `97cb36a` | fusión de t3-tallos (`--no-ff`), sin conflictos |
| `155bc9f` | fusión de t4-cactus, sin conflictos (`src/index.ts` se unió solo) |
| `b2e8216` | fusión de t5-suculentas, con conflictos en `src/leaves/spec.ts` y `README.md` |

Ninguna de las tres ramas tenía cambios sin commitear en su worktree. Las tres entraron y
ninguna quedó fallida. Leí `informe.md` y `revision.md` de cada una antes de fusionar.

## Conflictos y cómo los resolví

- **`src/leaves/spec.ts`**: t3 y t5 agregaron cada una su bloque al final de `LEAVES`, en el
  mismo lugar. Quedaron los dos, primero `// — t3 —` (sansevieria, chlorophytum, areca, kentia,
  strelitzia, spathiphyllum, phalaenopsis, nephrolepis) y después `// — t5 —` (echeveria, aloe,
  haworthia, cooperi, agave, jade, sedum, pearl, lithops). No hay nombres repetidos. La prueba
  de geometría de todos los genomas (`leafgeom.test.ts`, con el umbral de detalle de t5 para
  las carnosas) pasa con los 17.
- **`README.md`**:
  - «Especies»: las filas de suculentas (t5) y de cactus (t4), las dos.
  - Las secciones «Tallos y especies de interior» (t3) y «Suculentas» (t5), una después de la
    otra; «Cactus» (t4) ya había entrado sola en su lugar, después de «Árboles».
  - «Lo medido»: las filas de cactus y las de suculentas, todas. El número de pruebas, en el total
    real: 250.
  - «Archivos»: las filas de `cactus.ts`, `body.ts`, `cactus.html` y `suculentas.html`. Le agregué
    a la fila de `src/species/` los dos archivos de t3 que no estaban (`foliage.ts` y
    `elastica.ts`).
- **Automáticas, revisadas a mano**:
  - `src/render/canvas.ts`: el desvío de t4 en `plant()` (si hay `look.body` y `sk.body`, se
    llama a `drawBodies` en vez de `branches`) y las dos líneas de t5 en `leaves()` y en las
    caídas (las carnosas siempre van de a una, desde 2 px) no se tocan entre sí.
  - `src/index.ts`: una línea por pista (`foliage`, `cactus`, `succulent`).

Nota: el commit intermedio `155bc9f` deja en el README «175 pruebas» cuando eran 198. Lo
corregí en la fusión siguiente.

## Pruebas

| Después de | `npm test` | `npm run check` |
|---|---|---|
| t3-tallos | 169 de 169 | limpio |
| t4-cactus | 198 de 198 | limpio |
| t5-suculentas | 250 de 250 | limpio |

`npm run build` compila: 337 kB, 101 kB comprimido (eran 233 / 69 después de la fusión 1; el
README sigue sin ese número, queda para la integración). `npm run sitio` y `npm run tienda`
compilan.

## Medidas en el navegador

Chrome sin pantalla, `agent-browser --session fusion-2`, 1440 × 900, DPR 1. Los mismos scripts
de la fusión 1 (`medir.js`: unos 3 s de cuadros; `scroll.js`: 5 s de scroll de ida y vuelta),
copiados en `notas/fusion-2/`. La carga de la máquina estaba entre 2 y 9, más baja que en la
fusión 1. La penetración se mide como ramas / hojas / caídas.

| Página | Cuadro (mediana / p90 / máx.) | Penetración |
|---|---|---|
| `index.html` (demo), latte | 3,3 / 4,5 / 6,1 ms (8.019 nodos, 4.719 hojas) | 0 / 0 / 0 |
| `index.html` (demo), mocha | 3,9 / 5,9 / 10,7 ms | 0 / 0 / 0 |
| `index.html#vivero`, latte | 1,9 / 2,6 / 5,4 ms (37 plantas) | 0 / 0 / 0 |
| `tienda.html` | 1,8 / 2,8 / 6,1 ms | 0 / 0 / 0 |
| `cactus.html` (14 cactus), mocha | 0,5 / 0,6 / 1,0 ms | 0 / 0 / 0 |
| `cactus.html?tema=latte` | 0,6 / 1,2 / 4,6 ms | 0 / 0 / 0 |
| `suculentas.html` (10 plantas, 579 hojas carnosas), mocha | 2,3 / 2,8 / 6,3 ms | 0 / 0 / 0 |
| `suculentas.html?colgar=1&tema=latte` | 2,6 / 3,1 / 4,3 ms | 0 / 0 / 0 |
| lab `areca,saguaro,echeveria,strelitzia` en `tall,cone,bowl,hex` (mocha) | 1,2 / 1,4 / 1,8 ms | 0 / 0 / 0 |
| lab `peaceLily,opuntia,jade,bostonFern` en `fluted,bonsai,crate,urn`, `tema=latte` | 1,6 / 1,9 / 2,4 ms | 0 / 0 / 0 |
| lab `orchid,mammillaria,aloe,sansevieria,trigona,spiderPlant` en seis maceteros, viento 1,5 | 0,5 / 0,7 / 1,4 ms | 0 / 0 / 0 |
| `gigante.html`, secuoya, scroll (3 corridas) | 4,6–5,3 / 7,1–8,7 / 10,4–13,8 ms | 0 / 0 / 0 |

- La demo bajó de 8.795 a 8.019 nodos, igual que midió la revisión de t3 (el helecho y las
  flores con la curva nueva). El cuadro queda como en la fusión 1.
- El gigante queda igual que en la fusión 1 (4,5–5,5 / 7,5–8,6): esta ola no lo toca. El p90
  sigue rozando los 8 ms en una de tres corridas; ya está anotado para la integración.
- Los ms son de una sola corrida por página y la máquina no estaba en reposo: valen como orden
  de magnitud, no para comparar décimas.

## Lo que vi (capturas en `notas/fusion-2/capturas/`)

Miré ocho: `lab-mocha`, `lab-latte`, `lab-mixto2`, `demo`, `vivero`, `tienda`, `suculentas` y
`cactus-latte` (las demás están guardadas sin mirar).

- `lab-mocha.png`: la areca en la jardinera alta, el saguaro con brazos en el cono con patas,
  la echeveria en el cuenco y la Strelitzia con su flor en el terrazo. Las tres pistas conviven
  en la misma página, con los maceteros de t6.
- `lab-latte.png`: el espatifilo con espatas en el acanalado, la Opuntia con tunas en la bandeja
  de bonsái, el jade con corteza en el cajón y el helecho de Boston colgando del ánfora reactiva.
- `lab-mixto2.png`: orquídea en la esfera de vidrio, Mammillaria en el cuenco, aloe en el
  terrazo, Sansevieria en la jardinera alta, trigona en el cono y la cinta en la kokedama con
  sus estolones.
- `demo.png` y `vivero.png`: como en la fusión 1. La Monstera grande del vivero conserva el
  arco de los pecíolos (la revisión de t3 le había sacado `settle` por eso).
- `tienda.png`: sin cambios visibles.
- `suculentas.png` y `cactus-latte.png`: las hojas de contacto de t5 y t4 cargan bien en `main`.
- `hojas.html?solo=sansevieria,kentia,echeveria,agave,lithops,phalaenopsis`: carga los seis
  genomas sin errores en la consola (no lo capturé).

## Para la integración

- Nada de esta ola llega todavía al vivero, a la demo ni a la landing: las diez especies de t3,
  los nueve cactus y las nueve suculentas viven en el lab y en sus hojas de contacto
  (`cactus.html`, `suculentas.html`). Tampoco están en `scripts/sitio.mjs`.
- Costos para elegir qué llevar: una palmera o un helecho de Boston cuestan ~1,5–1,7 ms cada uno
  (los folíolos pasan de `DETAIL_PX` y se dibujan uno a uno; el arreglo propuesto por la revisión
  de t3 es no marcar como detallada una hoja de menos de ~6 px de ancho en `leaves/build.ts`).
  Cuatro jades grandes, 5,6 ms. Los cactus son baratos por cuadro, pero volver a crecerlos pinta
  sus imágenes en unos 10 cuadros de 5–8 ms.
- El peso del paquete (337 kB, 101 kB comprimido) y la fila de genomas del README.
- Lo pendiente de cada pista (en sus informes): la espata y el pico de la Strelitzia sin forma
  propia, las flores genéricas de la orquídea y de la echeveria, las colgantes de t5 que solo
  cuelgan a los costados, los brazos de cactus que nunca vienen hacia quien mira, la Opuntia en
  zigzag con algunas semillas y el contorno del macetero `speckled` en tinta latte.
- **El puerto 5310 en IPv4 sigue tomado por otro proceso** (`Python`, pid 13412), que no es del
  taller. Volví a levantar Vite en `[::1]:5310` y medí ahí. No lo maté.

Servidor de Vite (5310 en IPv6) y sesión de navegador `fusion-2` cerrados.
