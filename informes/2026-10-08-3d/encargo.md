# Encargo: plantas pasa a 3D

La librería `plantas` hace crecer plantas procedurales sobre una página web y las hace chocar
con el DOM. Hasta el tag `2d-final` todo era 2D: esqueletos en el plano, un lienzo Canvas2D y
hojas que se ven siempre de frente. Esta migración la lleva a 3D con three.js. Este archivo es
lo que todos los agentes necesitan saber; tu prompt te dice qué parte es tuya.

## Lo que dijo Nico

> Creo ahora que las mayores distancias de realismo vienen por ser 2D, lo que hace que las
> ramas y las hojas no se vean tan reales, o el follaje se vea menos contundente. […] Creo que
> es mejor pasarnos a 3D directamente.

Decidió además, entre opciones:

- **Luz real con la paleta.** Sombreado suave según la normal, interior de la copa más oscuro,
  hojas translúcidas a contraluz, sombra de la planta sobre la página. Los colores base siguen
  siendo Catppuccin (mocha oscura, latte clara), para que convivan con la página. No es
  fotorrealismo de texturas de foto ni tonos escalonados.
- **three.js** como motor (ya está en `dependencies`, versión 0.186).
- **Las plantas pueden pasar por detrás.** Una tarjeta puede flotar delante de la pared con un
  espacio detrás: una rama o una enredadera pasa por detrás y reaparece al otro lado.
- **Repo propio y workflow.** `plantas` es un repo git propio desde el 8-oct-2026; el estado 2D
  está en el commit inicial y en el tag `2d-final`.

Lo que se diagnosticó como la distancia de realismo, y lo que hay que cerrar:

1. **Ramas en un solo plano.** Una copa real es un volumen: ramas que vienen hacia quien mira,
   otras que se alejan y se acortan, cruces por delante y por detrás. En 2D se abren en abanico
   (el «peine» del arce).
2. **Hojas siempre de frente.** En un árbol real cada hoja está en otro ángulo: de frente, de
   canto, inclinada, mostrando el envés. Esa variedad de siluetas hace creíble el follaje.
3. **Sin luz.** El follaje se ve contundente porque es una masa con luz y sombra: el lado del
   sol más claro, el interior oscuro, el fondo más apagado.

## El contrato con el DOM (lo que no se negocia)

- **Unidades y ejes.** 1 unidad = 1 px CSS. El mundo usa las coordenadas de la página: x hacia
  la derecha, y de página hacia abajo (en three.js conviene y hacia arriba: y_mundo = −y_página;
  decídelo una vez y documéntalo), z hacia quien mira.
- **La pared** es el plano de la página, z = 0. Nada crece detrás de ella.
- **La cámara** es ortográfica y mira de frente: un punto (x, y, z) se ve en (x, y) de página,
  sea cual sea su z. Así la planta calza con los divs, el scroll es mover la cámara y el choque
  se puede pensar en la proyección. Nada de perspectiva.
- **Lo sólido es un prisma hacia quien mira.** Un elemento sólido ocupa su rectángulo en
  (x, y) y, en z, desde su cara de atrás hasta el infinito hacia la cámara. **Ninguna parte de
  una planta puede quedar delante del contenido** (legibilidad): eso es penetración.
  - Un sólido normal (`data-solid`, y las letras de `data-letters`) tiene su cara de atrás en la
    pared, z = 0: nada pasa por detrás. Es el comportamiento de hoy.
  - **Una tarjeta que flota** declara cuánto espacio deja detrás (propuesta: `data-depth="60"`,
    en px; el nombre lo fija la base). Su cara de atrás está en z = 60: por el hueco entre la
    pared y la tarjeta pueden pasar ramas, guías y hojas. Lo que pasa por detrás queda oculto
    donde la tarjeta lo tapa y se ve donde sale. Tiene sentido para elementos con fondo opaco.
  - Su cara de delante (para recibir sombras) está en z = espacio + grosor (un grosor por
    omisión chico, configurable).
- **Penetración** = cuánto entra una planta en un prisma, medido en 3D. `penetration()` sigue
  existiendo con la misma forma y tiene que dar 0, quieta y con scroll.
- **Las hojas que caen** se apoyan en la cara de arriba de un sólido (que, como el prisma va
  hasta la cámara, existe en todo z delante de su cara de atrás), en las letras y en el piso.
- **El puntero** no tiene z: empuja en (x, y) con la misma suavidad de hoy.

## Cómo se ve

- **Un solo lienzo WebGL** fijo sobre la página, transparente, con `pointer-events: none`, con
  el mismo `zIndex` de hoy. DPR acotado (≤ 2). La cámara se ajusta al scroll en el mismo cuadro
  en que se leen las cajas del DOM, sin retraso visible.
- **Luz.** Un sol direccional (de arriba a la izquierda y algo de frente) que proyecta sombras,
  más una luz de ambiente hemisférica. Los colores de la luz y del ambiente salen de la paleta
  (mocha y latte) y se eligen para que la planta se lea bien sobre cada fondo.
- **Sombras sobre la página.** La pared y la cara delantera de las tarjetas que flotan reciben
  la sombra de las plantas (en three.js, planos con `ShadowMaterial`). Suaves y discretas: que
  den volumen sin ensuciar el texto.
- **Ramas y troncos.** Cilindros generalizados con el grosor de cada nodo (lo que hoy da la
  alometría y la regla de Leonardo), con la corteza de cada especie como textura (los patrones de
  `render/bark.ts` se pueden pintar a una textura) y una geometría por planta. Se doblan con la
  física: los vértices siguen la pose de sus nodos (sugerido: una textura de datos con la pose
  de cada nodo que lee el shader de vértices, en vez de reconstruir la malla en cada cuadro).
- **Hojas.** Los genomas de `leaves/` siguen siendo la fuente: una hoja es una lámina y su
  silueta, sus venas, su color y su daño ya están resueltos en 2D. Se pintan a un atlas (con el
  dibujo de `leaves/draw.ts`), con varias variantes por genoma para que no se repitan, y se
  dibujan con instancias: un cuadro subdividido que se dobla por el nervio y se curva, orientado
  en 3D, con el envés de su color. Translúcidas a contraluz. Para que el follaje se lea como masa,
  la normal de cada hoja se mezcla con la que apunta hacia afuera desde el centro de la copa (la
  técnica de normales esféricas del follaje de juegos), y el interior de la copa se oscurece.
- **Rendimiento.** Pocas llamadas de dibujo por planta (ramas, hojas, flores, maceta). La
  física sigue en la CPU. Presupuesto: la demo, el vivero y la landing bajo ~8 ms de CPU por
  cuadro en el laptop (M2), y el árbol gigante con scroll también. Medir la GPU cuando se pueda
  (`EXT_disjoint_timer_query_webgl2` está disponible).
- **El renderizador 2D sigue vivo** como respaldo: `new Garden({ renderer: "2d" | "3d" })`, por
  omisión 3D si hay WebGL2. En 2D dibuja la proyección del esqueleto 3D, de atrás hacia
  adelante. Que no se rompa, pero el esfuerzo de calidad va al 3D.

## Cómo crece

- **El esqueleto es 3D**: cada nodo tiene x, y, z; cada hoja, una orientación (normal y
  dirección de la punta) además de su nodo. Las especies emiten esqueletos 3D.
- **Las plantas viven en el espacio entre la pared y un plano delantero.** Cada planta nace en
  un z razonable (una maceta sobre una tarjeta, apoyada en su cara de arriba; un árbol, con la
  copa centrada a cierta distancia de la pared) y su volumen tiene una profundidad proporcional
  a su ancho, recortada por la pared.
- **El árbol** crece por colonización de espacio en 3D (Runions 2007 es 3D de origen): los
  atractores llenan un volumen de copa y las ramas esquivan los prismas. Lo que el 2D ya resolvió
  y Nico corrigió se mantiene: el tronco anticipa y se va hacia la luz en vez de bordear paredes;
  la arquitectura por especie (`species/architecture.ts`, `trees.ts`), la alometría y las
  cortezas de los 12 árboles con nombre.
- **El doblado** pasa a 3D: dos grados de libertad por segmento, con la misma flexibilidad
  normalizada para que `bend` se siga leyendo en radianes. El viento sopla sobre todo en x, con
  algo de z.
- **Las hojas que caen** giran en 3D (aleteo y tumbo, no solo deslizarse en el plano).
- Lo que Nico ya corrigió y no puede volver: ramas que bordean una pared en ángulo recto; plantas
  en maceta con todo saliendo de un punto (son matas con brotes repartidos en la tierra); tallos
  doblados en exceso (una calathea es casi derecha); el puntero empujando fuerte.

## Dónde se trabaja

- Repo: `~/Life/nico/proyectos/plantas`, rama `main` (tag `2d-final` = el estado 2D). No hay
  remoto: nada se sube a ningún lado.
- Cada tanda trabaja en un worktree fuera del repo:
  `T` = `/private/tmp/claude-501/-Users-nico-Life/550c8f5d-242d-4a39-b330-fb6bbc1e5627/scratchpad/taller3d`,
  con un worktree por rama en `T/<rama>` que ya trae su `node_modules`. Si el tuyo no existe,
  créalo: `git -C ~/Life/nico/proyectos/plantas worktree add T/<rama> -b <rama>` (o sin `-b` si
  la rama ya existe) y `cp -cR ~/Life/nico/proyectos/plantas/node_modules T/<rama>/`.
- Tus notas van **dentro de tu worktree**, en `informes/2026-10-08-3d/<tu-nombre>/` (`plan.md`,
  `informe.md` o `revision.md`, y `capturas/` con pocas imágenes, comprimidas y no más de ~3 MB
  en total), y se commitean con tu trabajo.
- Referencias: `referencias/` del repo (las del 2D siguen valiendo) más las dos nuevas que
  escriben los investigadores de esta tanda: `referencias/render-3d.md` y
  `referencias/arquitectura-3d.md`, en el worktree de la base.

## Cómo se corre y se mira

- `README.md` del proyecto primero; después lo que te toque. `npm test` (vitest; las pruebas que
  hay son de geometría y física y se adaptan a 3D) y `npm run check` (tsc).
- Servidor propio en tu puerto, en segundo plano, desde tu worktree:
  `nohup npx vite demo --port <puerto> --strictPort > /tmp/vite-<puerto>.log 2>&1 &`; al
  terminar, `lsof -ti :<puerto> | xargs kill`.
- **Navegador con GPU.** `agent-browser` sin opciones arranca sin WebGL. Abre tu sesión la
  primera vez con
  `agent-browser --session <nombre> --args "--use-gl=angle,--use-angle=metal,--enable-gpu,--ignore-gpu-blocklist" open URL`
  (los `--args` valen al lanzar la sesión). Así usa la GPU real del M2 y las medidas son
  reales. Después: `set viewport 1440 900`, `screenshot ruta.png`, `eval 'js'`,
  `mouse move x y`, `set media dark`. Al terminar: `agent-browser --session <nombre> close`.
- Páginas: `index.html` (demo; vivero en `#vivero`), `lab.html` (`?especie=tree&n=3&opts={…}`,
  `?especies=a,b`, `&maceta=…`, `&viento=0`, `&seed=2`; agrega `&renderer=2d|3d`), `hojas.html`
  (herbario), `tienda.html` (landing), `gigante.html`, `cactus.html`, `suculentas.html`,
  `macetas.html`. Hace falta además una página para comparar el mismo árbol en 2D y en 3D lado a
  lado, y una que muestre una tarjeta que flota con algo pasando por detrás.
- Medir: el jardín es `window.jardin` en la demo y `window.garden` en el lab;
  `penetration()` en 0 y `stats().frameMs` para la CPU.
- **El laptop es de Nico, y Nico lo está usando mientras trabajas.** El 8-oct se juntaron 141
  navegadores sin pantalla olvidados (carga 260), y esa misma tarde cuatro agentes con el 3D
  abierto lo volvieron a arrastrar (carga 85) y hubo que pausar todo. Reglas duras:
  - **Una sola sesión de navegador por agente, siempre con GPU.** Ábrela con los `--args` de arriba
    y comprueba que dibuja con la GPU:
    `agent-browser --session <nombre> eval "(()=>{const g=document.createElement('canvas').getContext('webgl2');const d=g&&g.getExtension('WEBGL_debug_renderer_info');return d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):'sin webgl'})()"`
    tiene que decir «Apple M2». Si dice SwiftShader o «sin webgl», ciérrala y ábrela de nuevo con
    los `--args`: sin GPU el 3D lo dibuja la CPU y la máquina se cae.
  - **Después de cada medición o captura, deja la pestaña en blanco**
    (`agent-browser --session <nombre> open about:blank`): la demo anima sin parar mientras piensas.
  - **Al terminar, ciérrala** (`agent-browser --session <nombre> close`) **y mata tu vite.** Si te
    relanzan después de una caída, cierra primero lo que dejaste.
  - **Prioridad baja para todo lo tuyo:** `nice -n 10 npx vite …` para el servidor y
    `nice -n 10 npx vitest run --maxWorkers=2` para las pruebas (mientras iteras, solo los
    archivos de prueba que tocas; la suite completa, al final). `nice -n 10 npm run check`.
  - Hay un vigilante que baja la prioridad de los procesos del taller y detiene el workflow si la
    carga se sostiene alta: si de pronto te cierran el navegador, no es un error tuyo; reábrelo
    con GPU y sigue.
- **Avisar cada planta lista (lo pidió Nico el 10-oct: quiere ir viéndolas a medida que avanzan).**
  Cuando una especie quede bien en 3D (mirada en los dos temas, penetración 0, sus pruebas en
  verde), haz un commit solo con ella («<pista>: <especie> lista en 3D») y avisa al hilo Plants,
  que se lo pasa a Nico:
  `telar mensaje Plants "Lista: <nombre común> (<función>) en 3D, rama <pista>. Ver: http://localhost:<puerto>/<página con la planta> · en 2D: <la misma con &renderer=2d> · <qué cambió, en una frase>"`.
  Una vez por planta, no por cada ajuste. El enlace tiene que abrir la planta sola o lado a lado
  (por ejemplo `lab.html?especie=oak&n=3`, con `&maceta=…` si va en maceta), y tu vite tiene que
  seguir arriba hasta que termines tu pista para que Nico la pueda abrir. Un revisor avisa solo si
  cambió una planta de forma visible («Corregida: …»), y la fusión y la integración avisan cuando
  lo nuevo ya está en `main`, que se ve en http://localhost:5281 (el vite de Nico, que no se toca).
- **Leer imágenes tiene tope: unas 20 por agente.** Arma hojas de contacto. Mira siempre en los
  dos temas, y compara con fotos reales descritas en las referencias.

## Reglas

- Código en el estilo que ya hay: TS, API en inglés, comentarios en español, breves y del
  porqué. La API pública de hoy sigue funcionando (`Garden`, `plant`, las especies con sus
  opciones, `pot`, `penetration`, `stats`…); lo nuevo es opcional.
- Medir antes de afirmar. Agregar pruebas para lo nuevo (el código que arma la escena debe
  poder probarse en node sin contexto WebGL: separa construir de dibujar).
- **No escribas archivos enormes de una sola vez: edita por partes** (un shader, una función,
  un archivo nuevo de tamaño razonable). Tu respuesta final es un resumen de 10 a 15 líneas; el
  detalle va en tu informe.
- Commits solo en tu rama, en tu worktree. Nunca en `~/Life` (el repo de vida) ni en `main` de
  plantas, salvo que tu prompt lo diga.
- Al terminar: `npm test` y `npm run check` en verde, commit, informe escrito, servidor y sesión
  de navegador cerrados.

## Las tandas

**Tanda A (la base), en la rama `3d-base`:**

1. *Investigación*, dos agentes en paralelo: `referencias/render-3d.md` (cómo se dibuja
   vegetación creíble en tiempo real con three.js: normales esféricas del follaje, translucidez,
   atlas de hojas con mipmaps y prueba alfa, instancias, mallas que siguen una pose desde una
   textura de datos, tubos con marcos de transporte paralelo, sombras sobre un lienzo
   transparente encima del DOM, viento en el shader, oclusión del interior de la copa; EZ-Tree,
   SpeedTree, el follaje de Crysis en GPU Gems 3, el pasto de Ghost of Tsushima, ejemplos de
   three.js) y `referencias/arquitectura-3d.md` (la planta en 3D: filotaxis y ángulo de
   divergencia de ramas y hojas por especie, giro de las ramas alrededor de la madre, orientación
   de las hojas hacia la luz y torsión del pecíolo, volúmenes de copa por especie, verticilos de
   coníferas y la araucaria, rosetas, palmeras, enredaderas que se enroscan, matas de pasto,
   costillas de cactus como sección en estrella, rosetas de suculentas, y cómo cae una hoja:
   aleteo y tumbo). Mismo formato que las referencias del 2D: parámetros, fuentes con URL y
   «Qué tomar para plantas».
2. *El modelo 3D*: esqueleto con z, el mundo con prismas y tarjetas que flotan, colisión y
   penetración en 3D, doblado en 3D, el árbol y el arbusto creciendo en 3D, hojas con
   orientación, hojas que caen en 3D, y el resto de las especies «levantadas» a 3D de forma
   mecánica (en un plano, sin profundidad propia) para que todo siga creciendo. El renderizador
   2D dibuja la proyección.
3. *El renderizador 3D*: el lienzo WebGL, la cámara y el scroll, la luz y las sombras de la
   paleta, la oclusión de las tarjetas que flotan, ramas como tubos con corteza, hojas con atlas e
   instancias, hojas que caen, maceteros como cuerpos de revolución en lo básico, y la opción
   `renderer`. El árbol tiene que verse claramente más real que en 2D. Escribe
   `ARQUITECTURA-3D.md` en la raíz del repo: los contratos que las tandas siguientes usan para
   portar especies, cuerpos y maceteros.
4. *Revisión de la base*, con ojos nuevos: intenta demostrar que no cumple.

**Tanda B (las especies), después, en ramas por pista:** árboles y coníferas (y el gigante);
rosetas, follaje y la calidad de las hojas; enredaderas, pasto, flores y helechos (con el paso
por detrás de las tarjetas); maceteros, cactus y suculentas. Después una fusión, la integración
de las páginas y una revisión final. Su detalle se escribe cuando la base esté revisada.

## Tanda B (las especies)

La base está en `main` (commits hasta `a455bd4`). Antes de tocar nada, lee `ARQUITECTURA-3D.md`
(sobre todo §3 «Portar una especie, paso a paso», §5 y §6) y
`informes/2026-10-08-3d/revision-base/revision.md`, sección «Lo que tiene que saber la tanda B».
Las herramientas de medida de la revisión están en `informes/2026-10-08-3d/revision-base/medir/`.

**Lo que vi yo al revisar la base** (el orquestador, con mis propios ojos): funciona (luz, sombra
en la pared, el hueco de la tarjeta que flota, penetración 0, rendimiento), pero **todavía no es
más real de forma evidente**. El follaje se ve como confeti: hojas sueltas y chicas repartidas
en una copa rala, con las ramas finas a la vista como un alambre. El arce de la portada parece
una bola hueca de hojas (las hojas sobre una cáscara). En el roble de `comparar.html` el 3D gana
por la sombra y algo de luz, no por la copa. Eso es lo primero que hay que resolver, y es del
modelo de la planta, no del renderizador.

Cada pista trabaja en su rama y su worktree (`T/<rama>`), con su puerto y su sesión de
navegador del mismo nombre. Cada una deja su página de prueba funcionando, mira en los dos temas,
compara con el 2D (`?renderer=2d`) y con las referencias, y escribe su informe en
`informes/2026-10-08-3d/<rama>/`.

| Pista (rama, puerto) | Es dueña de | Con cuidado (ediciones mínimas) |
|---|---|---|
| `b1-arboles` (5361) | `species/tree.ts`, `trees.ts`, `architecture.ts`, `colonize.ts`, `light.ts`, la función `conifer` de `conifer.ts`, `render3d/tubes.ts`, `render3d/bark3d.ts`, `render3d/clusters.ts` (nuevo), `demo/gigante.html`, `demo/comparar.html` | `render3d/leaves3d.ts` (solo el gancho para los racimos) |
| `b2-hojas` (5362) | `species/rosette.ts`, `species/foliage.ts`, `species/elastica.ts`, `leaves/*` salvo `fleshy.ts`, `render3d/leaves3d.ts`, `render3d/atlas.ts`, lo de hojas en `render3d/materials.ts`, `demo/hojas.html`, `demo/lab.*` | `render3d/renderer3d.ts`, `light.ts` |
| `b3-guias` (5363) | `species/vine.ts`, `species/meadow.ts`, el helecho (sácalo de `conifer.ts` a `species/fern.ts`), `physics/leaves.ts` (las que caen), `physics/wind.ts`, `render3d/grass3d.ts` (nuevo si hace falta), `demo/flota.html` | `garden.ts` (opción de sombras), `render3d/renderer3d.ts`, `light.ts` |
| `b4-volumenes` (5364) | `pot.ts`, `render3d/pots3d.ts`, `species/cactus.ts`, `species/succulent.ts`, `leaves/fleshy.ts`, `render3d/body3d.ts` y `render3d/succulent3d.ts` (nuevos), `demo/cactus.*`, `demo/suculentas.*`, `demo/macetas.*` | `render3d/registry.ts`, `builtin.ts` |

Todas pueden agregar exportaciones a `src/index.ts` (una línea por cosa) y pruebas nuevas en
archivos propios. `demo/index.html` y `demo/tienda.html` son de la integración. Lo que una pista
necesite de un archivo ajeno, lo hace con la edición más chica posible y lo dice en su informe.

### b1-arboles: copas que pesan

1. **Follaje contundente, antes que nada.** Una copa real es una masa: las hojas se agrupan en
   racimos al final de las ramitas, la periferia está llena y el interior en sombra, y desde
   lejos la copa se lee como volúmenes con luz, no como puntos. Camino sugerido por la revisión:
   **racimos de hojas por instancia** (una ramita con 5 a 15 hojas dibujada como un solo objeto,
   como en SpeedTree), con sondas de colisión por racimo. Metas medibles: la cobertura de la
   elipse de la copa (`copa.py`) cerca de la de una foto de esa especie (un roble o un arce en
   verano cubren mucho más que el 48 % de hoy), contraste de luz por cuadrante claro en los dos
   temas, y la cáscara hueca del arce resuelta. Las ramas finas no se ven a través de una copa
   llena.
2. **Arquitectura 3D por especie**, con `referencias/arquitectura-3d.md`: las laterales del haya
   en planos horizontales, la araucaria en verticilos de cinco con ramitas en peine, el piñonero
   en sombrilla, el ciprés columnar, el sauce que llora en 3D, el abedul de ramitas colgantes.
   Los 12 árboles con nombre, el arbusto y la conífera, todos en 3D.
3. **El gigante** en 3D, lleno y dentro del presupuesto con scroll. Los tubos gruesos no entran
   en los sólidos (la revisión vio 6 px en el gigante).
4. `comparar.html` con varios árboles (roble, arce, abedul, piñonero) en 2D y 3D, lado a lado.

**Para el revisor de b1, de lo que vio el orquestador el 10-oct a las 20:10** en
`comparar.html?especie=maple`: la cáscara hueca se resolvió y la copa es una masa, pero los
racimos se ven como trazos rayados o peludos, como si muchas tarjetas se vieran de canto y se
estiraran; el 2D se ve más limpio hoja por hoja. Revisa si es la orientación de las tarjetas de
racimo (demasiadas de canto), el filtrado del atlas o el alfa; lo que sea suavidad de shader va a
la tanda C, pero que las tarjetas de canto no dominen es de b1. La GPU marca 5,5 ms en ese
árbol solo: mira si los racimos se dibujan más de lo necesario.

### b2-hojas: rosetas, follaje de interior y la calidad de cada hoja

1. **Rosetas en 3D de verdad**: Monstera, alocasia, calathea, banano, pilea, ficus lira y los
   presets de hoja de color, con los pecíolos repartidos alrededor de la mata en 3D, hojas que
   miran hacia la luz y hacia quien mira, escorzo, hojas de canto, el envés a la vista cuando
   toca. Que una Monstera en 3D se vea claramente más real que en 2D.
2. **Las especies de `foliage.ts`** (Sansevieria, cinta, palmeras, Strelitzia, gomero,
   Zamioculcas, Spathiphyllum, orquídea, helecho de Boston) y las curvas elásticas en 3D.
3. **El aspecto de cada genoma en 3D** (`LeafLook3D`, pendiente de la base): brillo del gomero y
   la Monstera, terciopelo del anthurium, translucidez del caladio, cera del envés; el doblez por
   el nervio y la curva de la lámina; las venas de contraste que se sigan leyendo.

**Pedido de Nico, 10-oct a las 22:15, mirando la Monstera de b2 en el lab: «Las hojas se ven muy
delgadas, dales más grosor».** Para el revisor de b2, y para la integración y la revisión final,
porque vale para toda hoja en 3D. Lo que vi yo en la misma captura
(`lab.html?especie=monstera&n=2&maceta=terracotta`):
- **La lámina es papel**: grosor cero. Las hojas que quedan casi de canto se ven como cintas o
  zigzags café (el envés de canto), no como una hoja coriácea. Una hoja tiene que leerse con
  cuerpo: un borde con grosor visible (una lámina con espesor real o un canto dibujado, más claro
  o más oscuro que la cara), una leve curvatura en taza o a lo largo del nervio para que de canto
  sea una medialuna y no una línea, y ninguna hoja que se reduzca a un hilo.
- **Los pecíolos son hilos.** En una Monstera real el pecíolo es grueso (del orden de 1/25 del
  largo de la hoja) y se ensancha en una vaina en la base. Que los tallos y pecíolos de las
  rosetas y del follaje tengan el grosor real de su especie.
- Que no dominen las hojas de canto: si una mata se lee como recortes de papel, se orientan más
  hacia la luz y hacia quien mira.
Es de b2 (`render3d/leaves3d.ts`, `species/rosette.ts`, `species/foliage.ts`), y lo que se
haga en el dibujo de la hoja vale también para los árboles. Mostrarle a Nico el antes y el
después con el aviso «Corregida: …».

### b3-guias: enredaderas, pasto, flores, helechos y lo que cae

1. **Enredaderas en 3D** que abrazan los bordes y **pasan por detrás de una tarjeta que flota**
   y reaparecen: es la pieza que mejor muestra la decisión de Nico, y `flota.html` la tiene que
   lucir (hoy solo lo muestra un árbol). Las guías que cuelgan, en 3D.
2. **Pasto y flores** como matas con profundidad (las hojas de pasto en 3D, flores con cabezas
   en volumen), y el helecho.
3. **Lo que cae**: hojas que aletean y dan tumbos (Andersen 2005, en las referencias), que no se
   vean como papel plano.
4. **Sombras**: una opción del jardín para su intensidad (`shadow`), y que la sombra de una
   planta no caiga en la pared por debajo del sólido en que está apoyada (en la demo se ven
   manchas bajo la franja del suelo). El viento en 3D con algo de profundidad.

### b4-volumenes: maceteros, cactus y suculentas

1. **Maceteros**: las 15 formas y las 16 terminaciones en 3D (esmalte con chorreado, moteado,
   terrazo, cobre con pátina, tablas, mimbre, concreto…), la esfera de vidrio transparente con la
   tierra adentro, la kokedama, los colgantes con sus cuerdas.
2. **Cactus** con cuerpo 3D: sección en estrella con sus costillas, areolas y espinas en
   instancias, brazos, paletas de tuna en distintos ángulos, flores. Hoy se dibujan en 2D sobre
   el lienzo: que pasen a 3D con `registerPlantDrawer`.
3. **Suculentas** con hojas carnosas en malla 3D: rosetas de ángulo áureo (echeveria, agave,
   aloe, haworthia), el jade, los colgantes (cola de burro, collar de perlas) y los Lithops.

### Fusión, integración y revisión final

- **Fusión**: las cuatro ramas en `main`, una a la vez, resolviendo conflictos con las dos
  intenciones a la vista; pruebas y check después de cada una; mirar y medir al final.
- **Integración**, en `main`: la demo, el vivero (las 65 plantas en 3D), la landing, el gigante,
  `flota.html` y `comparar.html` pulidos y en presupuesto; el `README.md` del proyecto al día con
  el 3D (y lo que queda del 2D); `ARQUITECTURA-3D.md` al día; `npm run sitio` y `npm run tienda`
  compilando con three.js adentro. No publica nada.
- **Revisión final**, con ojos nuevos: ¿cerró el 3D la distancia de realismo que Nico vio en el
  2D? Las tres causas del diagnóstico (ramas en un plano, hojas de frente, follaje sin masa),
  una por una, con capturas lado a lado; lo que se rompió; lo que queda.


## Tanda C (después de la B): los shaders, para que se vea más suave

Nico, el 9-oct, después de mirar la base: «Creo que me gusta más el 3D y creo que será más
fácil mantenerlo y nos dará más oportunidades al largo plazo. Sin embargo luego debemos trabajar
en los shaders para que se vea más suave.» El 3D queda como el camino de la librería.

Lo que entiendo por «más suave», a confirmar con él antes de escribir el detalle de la tanda:
bordes sin dientes ni parpadeo (antialiasing, alfa a cobertura y mipmaps en las hojas), sombras
de borde blando que se abren con la distancia a la pared, luz que pasa de claro a oscuro sin
saltos (normales suaves en los tubos, luz envolvente, oclusión del interior de la copa sin
manchas), color sin bandas, y movimiento sin tirones (interpolar la física entre pasos, el viento
en el shader).
