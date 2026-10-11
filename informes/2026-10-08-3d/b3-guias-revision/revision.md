# Revisión de b3-guias (tanda B, pista 3)

Revisé la pista con ojos nuevos, buscando que no cumpliera. Lo pedido en la sección de la pista
está: la hiedra abraza, trepa y pasa por detrás de las tarjetas que flotan; el pasto va en macollos
con fondo; las flores se abren en z; el helecho salió a `fern.ts`; las hojas que caen aletean y dan
tumbos; están la opción `shadow` y la sombra que no cae bajo el sólido de apoyo. La penetración
daba 0 y el cuadro estaba en presupuesto. **Pero encontré tres defectos que el informe no veía, y
uno contradecía lo que el informe daba por arreglado:**

1. **Las guías seguían peladas.** El informe dice que las guías llevan hoja hasta la punta. En el
   modelo sí; en pantalla no. Una de cada cinco hojas de la hiedra de `guias.html` (267 de 1.245) y
   12 del pothos nacían en 1, y los dos dibujos abren una hoja en los 0,12 de crecimiento que siguen
   a su nacimiento: una nacida en 1 no se abre nunca. Otras 276 nacían entre 0,88 y 1 y quedaban a
   medio abrir. Bajo la tarjeta colgaban unos ocho hilos sin una hoja, en 3D y en 2D: los alambres
   que la pista decía haber resuelto. Viene de la base (`Math.min(1, birth + 0.04)` en `vine.ts`).
2. **La lámina de las hojas que caen se metía en las tarjetas.** `penetration()` y la física medían
   solo el centro de la hoja. Una hoja de 16 px que cae de canto por el hueco de una tarjeta que flota
   asomaba la punta hasta 4,8 px por delante de la cara de atrás. En 3D se ve como un trazo verde
   sobre el texto de la tarjeta (lo vi en `guias.html` y en `flota.html`). Medí con las sondas de la
   lámina: 4,6 px en `guias.html` y 4,8 en `flota.html`, con `penetration()` en 0.
3. **En 2D, las hojas que caen por el hueco se dibujaban encima de la tarjeta.** El 2D recorta las
   ramas y hojas colgadas que pasan por detrás de una tarjeta que flota, pero no las que caen. En
   `flota.html?caen=0.3`, unas 40 hojas por cuadro caen por los huecos, y todas se veían sobre el texto.
4. **Hojas detrás de la pared.** El contrato dice que nada crece detrás de z = 0. Con las sondas,
   el 12 % de las pinnas del helecho del suelo de `guias.html` pasaba la pared (hasta 5,9 px), y el
   8 % de las hojas de la hiedra que trepa en `flota.html` (hasta 5,4 px). La física no miraba la
   pared para las hojas colgadas, y el volteo en z nuevo (`tuck`) tampoco. No se ve de frente, pero
   rompe el contrato y la sombra de esas hojas en la pared sale corrida.

Los arreglé los cuatro. Con lo arreglado, la hiedra y el pothos de `guias.html` cambian a la vista
(`capturas/hiedra-guias-peladas-antes-despues.jpg`).

## Punto por punto

| Lo que había que demostrar | Qué encontré |
|---|---|
| En 3D, claramente más real que en 2D | **Sí, en la hiedra y el pasto.** La hiedra en latte es un mosaico con luz y sombra que se despega del muro y da sombra; el 2D es plano. En mocha la hiedra 3D se ve más contrastada, con las venas claras del genoma algo escarchadas, pero se lee como hiedra. El pasto en macollos con fondo gana claro. **El helecho**, con sombra y frondas que vienen y se van (de costado, `lado=1`, tiene volumen). **Las flores, poco:** la corola en taza casi no se lee a 8 px, se ven más chicas que en 2D (las de canto se acortan) y en latte su sombra en la pared es lo que más dice que están en 3D. Lo dejo escrito, no lo cambié |
| Las enredaderas pasan por detrás de la tarjeta que flota y reaparecen | Sí, en `flota.html`: la hiedra que trepa cruza el hueco de la tarjeta de 36 px y sale arriba, y las guías del pothos cuelgan por el hueco de la de 64 px y salen por abajo |
| Las guías que cuelgan, en 3D | Cuelgan con fondo, pero **peladas** (defecto 1). Arreglado |
| Pasto, flores y helecho como matas con profundidad | Sí (ver la primera fila) |
| Lo que cae aletea y da tumbos | Sí, en 3D: se ven de canto, de cara y ladeadas, cada una con su sombra. **La lámina entraba en las tarjetas** (defecto 2) |
| Sombras: `shadow` y nada bajo el sólido de apoyo | Funciona: en la demo, la franja bajo el suelo queda limpia. `?sombra=0.5` y `0` funcionan |
| El viento en 3D | Ya estaba en la base (`wind.ts` da `out[2]`) |
| Penetración 0, quieta y con scroll | `penetration()` daba 0, pero medía mal lo que cae (defecto 2). Ahora mide la lámina y da 0 en `flota.html` y `guias.html`, en 3D y en 2D, con `caen=0.3` y viento 0,8, y en la demo con scroll. **En la landing con scroll da 2,3–5,9 px** en una hoja colgada (abajo, «Lo que queda»): no es de esta pista |
| Nada delante del contenido | Las hojas que caen asomaban (defectos 2 y 3). Arreglado |
| El presupuesto | Dentro: ver «Medidas» |
| Páginas de antes | Demo, vivero, landing, gigante, cactus, suculentas, macetas, comparar, herbario, lab y mínimo cargan sin errores de consola en 3D y en 2D, con penetración 0 al cargar |
| Lo que Nico ya corrigió | No vi que volviera nada: las matas en maceta (el helecho del estante) reparten sus coronas, la calathea no la toca esta pista, el pasto y las flores no se doblan de más. No probé el puntero a mano (la física del puntero no cambió) |

## Lo que arreglé

1. **Las hojas tardías se abren** (`species/vine.ts`, `species/fern.ts`). El nacimiento de una
   hoja de enredadera no pasa de 0,88 (`LAST_LEAF`); el de una pinna, tampoco (la punta de los
   báculos nacía en 1). Prueba: ninguna hoja de la hiedra que abraza, del pothos ni del helecho con
   báculos nace después de 0,88 (falla sin el arreglo).
2. **Las hojas que caen chocan con su lámina** (`physics/leaves.ts`). `FallingLeaves.probes(i, fn)`
   da la base, la punta y lo más ancho de cada lado (las sondas del genoma, que ya usaban las hojas
   colgadas). `clearBlade` saca de los sólidos y de la pared cada sonda de una hoja libre moviendo
   la hoja entera. Si lo que la saca es la cara de arriba de un sólido mientras baja, se apoya en
   él. Solo corre cerca de un sólido o de la pared. Prueba: 120 hojas cayendo con viento alrededor
   de una tarjeta que flota, sondas bajo 0,6 px (con el arreglo apagado, falla).
3. **`penetration()` mide la lámina de las que caen** (`garden.ts`, una edición de cuatro líneas):
   así vio el defecto 2. Las apoyadas siguen midiéndose por su centro.
4. **En 2D, lo que cae por el hueco de una tarjeta se recorta con ella** (`render/canvas.ts`,
   `behind`). Una hoja más cerca de la pared que la cara de atrás de una tarjeta que flota se dibuja
   con el mismo recorte que las ramas de esa capa
   (`capturas/caen-sobre-tarjetas-antes-despues.jpg`: arriba el 2D, abajo el 3D; a la izquierda
   antes, a la derecha después).
5. **Ninguna hoja colgada pasa detrás de la pared** (`physics/leaves.ts`, `squash`). Si la
   orientación de una hoja la lleva detrás del muro, se achica la z de su punta y de su ancho (lo
   que se ve en la página se estira para que sigan unitarios y perpendiculares) hasta que quede
   delante. Corre en el reposo y en cada cuadro, porque el viento tuerce la hoja sobre su nervio y
   una pegada al muro metía un borde. El volteo en z (`tuck`) ya no se elige si deja la hoja detrás
   de la pared. En la página no cambia nada a la vista (lo comparé lado a lado en los dos temas).
   Pruebas: una hoja que crece hacia el muro queda delante, quieta y con viento; las pinnas del
   helecho del suelo y las hojas de la hiedra que trepa, también.
6. `ARQUITECTURA-3D.md` (§3 paso 4 y §6): el aplastado contra el muro, el tope de 0,88 para el
   nacimiento de una hoja, y la lámina de las que caen.

Pruebas nuevas en `test/revision-b3.test.ts` (5). `npm test` da 396 en verde (15 archivos) y
`npm run check` también.

## Medidas

En el M2 con la GPU real (`ANGLE Metal Renderer: Apple M2`), 1440 × 900 a DPR 1, con la máquina
a **carga 4–10 por otros agentes**: los números de CPU tienen ruido de ±0,5 ms en la mediana y más
en el p90. CPU = `frameMs`, mediana / p90 de 4 s; penetración, el máximo cada 4 cuadros con las
sondas nuevas.

| Página | 3D: CPU | 3D: GPU | Penetración |
|---|---|---|---|
| `flota.html` | 3,7 / 7,2 | 2,5 / 3,0 | 0 |
| `flota.html?tema=latte&caen=0.3&viento=0.8` | 3,8 / 6,7 | 2,0 / 2,3 | 0 |
| `guias.html?caen=0.2&viento=0.6` | 2,8 / 5,5 | 2,1 / 3,6 | 0 |
| Demo, scroll 1.200 px | 4,2–4,8 / 8,0–9,9 | 2,4 / 2,9–5,2 | 0 |
| Gigante, scroll 2.500 px | 3,5 / 7,0 | 1,6 / 2,6 | 0 |
| Vivero | 1,2 / 3,0 | 1,6 / 1,6 | 0 |
| Landing, scroll 2.500 px | 1,5 / 2,4 | 1,3 / 2,0 | **2,3–5,9** (ver abajo) |

**Lo que cuestan los arreglos.** Medí antes y después, alternando y en el mismo momento, dos
veces: la demo con scroll, de 4,4 y 4,0 a 4,6 y 4,2 de mediana; `flota.html`, de 3,2 y 3,6 a 3,7 y
3,7. Apagar el aplastado cada cuadro no cambió la medida (3,5–3,6 con y sin él): lo que se mueve es
la carga de la máquina. El p90 de la demo con scroll anda en el borde de los 8 ms con la máquina
cargada, como ya lo dijo la revisión de la base; a carga 4 dio 7,5 antes de mis cambios.

## Lo que queda

- **La landing con scroll: una hoja colgada entra 2,3–5,9 px en una letra del título.** Es una hoja
  del pothos que cuelga de la barra de arriba, cuyo nodo queda a 1 px del borde de una letra: ningún
  giro la saca. **No es de esta pista ni de mis cambios.** Con `vine.ts`, `physics/leaves.ts` y
  `garden.ts` de la base (`67700af`) da lo mismo (2,35–2,46 en tres corridas). La revisión de la
  base la midió en 0; puede depender de la carga. La causa es que la colisión del doblado deja los
  nodos a `min(r, 3) + 0,5` px de un sólido, y una hoja en ese nodo no tiene cómo esquivarlo. Es
  para la integración (la landing es suya) o para quien tome la física de las hojas colgadas.
- **Las flores casi no ganan en 3D** (primera tabla). Una corola de 8 px en taza no se lee como
  taza. Para que lo haga harían falta flores más grandes o una corola con pétalos en malla.
- **El nacimiento hasta 1 está en otras especies.** La conífera de la demo tiene 16 hojas nacidas
  en 1 (invisibles) y los árboles, cientos entre 0,88 y 1 (a medio abrir). Son de b1 (y b2 tiene la
  monstera y compañía). Lo general sería que los dibujos abrieran todas las hojas al llegar a 1
  (`leaves3d.ts` línea 177 y `canvas.ts` líneas 367 y 407), pero esos archivos son de b2 y de nadie:
  lo dejo para la fusión.
- **Tres muestras de hojas de hiedra volteadas (`tuck`) quedan hasta 1,2 px detrás de la pared** en
  `flota.html` con viento 0,8 (de 39.000). No se ve.
- Lo del informe de la pista sigue valiendo: el árbol de `flota.html` es el de la base, las cuerdas
  del pothos colgado son de b4, las hojas amarillas de la hiedra en latte son del genoma (b2), y los
  bordes entrecortados de las cintas del pasto y el punteado blanco en el borde de algunas hojas que
  caen son de la tanda C.
- **El vite de la pista no estaba arriba** cuando empecé la revisión. Los enlaces que la pista mandó
  a Plants (puerto 5363) no abrían. Lo levanté para revisar; lo cierro al terminar, como pide el
  encargo.

## Archivos

- Código: `src/physics/leaves.ts` (`FallingLeaves.probes`, `clearBlade`, `squash`, el resguardo del
  volteo), `src/garden.ts` (`penetration`), `src/render/canvas.ts` (`behind`),
  `src/species/vine.ts` y `src/species/fern.ts` (nacimiento de las hojas).
- Pruebas: `test/revision-b3.test.ts`.
- Documentos: `ARQUITECTURA-3D.md` (§3 paso 4, §6).
- `capturas/` (370 kB): `hiedra-guias-peladas-antes-despues.jpg` (`guias.html`, mocha arriba y
  latte abajo, antes a la izquierda), `caen-sobre-tarjetas-antes-despues.jpg`.
