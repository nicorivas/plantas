# El renderizador 3D (tanda A, punto 3)

El jardín dibuja en 3D con three.js si hay WebGL2 (`new Garden({ renderer: "2d" | "3d" })`; el
estilo `ink` va siempre en 2D). Un lienzo WebGL transparente y fijo, cámara ortográfica alineada a
la página y al scroll, luz y sombras desde la paleta, sombras en la pared y en las tarjetas que
flotan, oclusión de lo que pasa detrás de ellas, ramas como tubos con corteza que siguen la pose,
hojas con atlas e instancias dobladas por el nervio, con envés, contraluz y normales de copa,
hojas que caen girando en 3D, maceteros de revolución con plato, patas y cuerdas, y el 2D de
respaldo para lo que el 3D aún no sabe dibujar (los cactus). Los contratos para las tandas
siguientes están en `ARQUITECTURA-3D.md`, en la raíz.

`npm test` (362 pruebas: las 338 de antes y 24 nuevas en `test/render3d.test.ts`) y
`npm run check` en verde. `npm run build` compila: 1.040 kB, 266 kB comprimido (antes 366 y 110):
three va dentro (ver «Decisiones»).

## Qué hice

| Pieza | Archivo | Qué |
|---|---|---|
| Lienzo, cámara, escena | `render3d/renderer3d.ts` | Un `WebGLRenderer` con alfa y MSAA, DPR ≤ 2. Todo cuelga de un grupo raíz con escala y = −1: la escena está en coordenadas de página. Cámara ortográfica de frente, movida en `draw()` con el scroll que leyó `DomWorld.update()` en el mismo cuadro. Partes por planta en un mapa por esqueleto; lo que no se usa en 180 cuadros se desarma |
| Luz | `render3d/light.ts` | `sceneLight(palette)`: sol hacia (−0,30; −0,45; 0,84), hemisferio, colores de Catppuccin, intensidades calibradas midiendo contra el 2D; `irradiance()` hace la cuenta en la CPU |
| Sombras y tarjetas | `renderer3d.ts` | Mapa de 2048², PCF. La pared, un plano con `ShadowMaterial`; cada tarjeta que flota, un plano que solo escribe profundidad en su cara de atrás (tapa lo de detrás y da sombra en la pared) y uno que recibe sombra en la de adelante. Cámara de sombras ceñida a la ventana y redondeada a texel |
| Pose | `render3d/pose.ts` | Una `DataTexture` RGBA32F por planta, dos texeles por nodo: posición y el cuaternión del doblado. GLSL compartido (`nodePos`, `nodeRot`, `qrot`) |
| Ramas | `render3d/tubes.ts` | Cadenas (la hija más gruesa sigue a la madre), un anillo por nodo, lados por grosor, marcos por doble reflexión, laterales con su anillo dentro de la madre, el pie ensanchado (`flare`), crecer en el sombreador como en 2D |
| Corteza | `render3d/bark3d.ts` | Una baldosa de 256² por especie y paleta, pintada por familia (las ocho de `render/bark.ts`) como albedo; el sombreador inclina la normal con su luminancia. Las ramitas, con el color de su tono; las ramas reciben 0,72 de la luz de las hojas y menos dentro de la copa |
| Atlas | `render3d/atlas.ts`, `leaves/draw.ts` | Variantes por planta (todas si son ≤ 24; si no, 8 tramos por madurez y edad), de haz y de envés, pintadas con el dibujo de 2D sin la mitad iluminada (`paintAlbedo`), un texel por píxel de dispositivo, color sangrado hacia lo transparente; las flores, una celda por color |
| Hojas | `render3d/leaves3d.ts`, `materials.ts` | Una malla de instancias por planta: la caja de su celda, doblez en V, curvatura, espejo, tinte sobre su variante, oclusión y sol por la copa; la unión y la orientación salen de la física cada cuadro. Haz o envés por `gl_FrontFacing`; normales esféricas con tope; contraluz con la normal propia; luz envolvente a medias. Las agujas, como cintas que giran sobre su eje hacia quien mira. Sombra con el mismo vértice |
| Hojas que caen | `plant3d.ts`, `renderer3d.ts` | Cada hoja suelta encuentra su planta (un mapa geometría → parte) y va a una malla de caídas de esa planta, con su centro, orientación, color secándose y opacidad |
| Maceteros | `render3d/pots3d.ts`, `builtin.ts` | La silueta de 2D (`half`, borde, labio, pared de adentro, tierra) girada: 6 lados el hexágono, 4 el cajón y la bandeja, 40 lo demás; plato, patas y cuerdas del colgado |
| Registro | `render3d/registry.ts`, `builtin.ts` | `registerPlantDrawer`, `registerPotDrawer` (exportados): un dibujo dice qué acepta y arma una parte; si ninguno acepta, la planta entera va al 2D en un lienzo encima |
| Jardín | `garden.ts` | `renderer`, `look3D`, `shadowMap`; `stats()` con `renderer`, `gpuMs`, `drawCalls`, `fallback` |
| Páginas | `demo/comparar.html` (nueva), las demás | El mismo árbol en 2D y en 3D lado a lado, con CPU, GPU y penetración en vivo. Toda página acepta `?renderer=2d\|3d`. `flota.html` (del modelo) ya mostraba la tarjeta que flota con un árbol que pasa por detrás: ahora la tarjeta da sombra |
| Contratos | `ARQUITECTURA-3D.md` | Ejes, el cuadro, qué emite una especie, qué dibuja el 3D de omisión (los atributos), cómo se registra un dibujo nuevo (con el ejemplo de un cactus), luz y sombras, cómo se prueba, lo que falta |

## Cómo se ve contra el 2D

`capturas/` (las ocho, 850 kB): `comparar-mocha.jpg`, `comparar-latte.jpg`, `flota-mocha.jpg`,
`flota-latte.jpg`, `demo-2d-3d-temas.jpg` y `landing-2d-3d-temas.jpg` (arriba latte, abajo mocha;
izquierda 2D, derecha 3D), `gigante-2d-3d.jpg`, `maceteros-mocha.jpg`.

Lo que el 3D hace y el 2D no: el tronco y las ramas tienen volumen y luz (claro arriba a la
izquierda, oscuro abajo a la derecha, más oscuros dentro de la copa), la corteza se lee en relieve
(la secuoya del gigante es lo que más cambia), cada hoja está en otro ángulo y muestra el envés
cuando toca, la planta proyecta su sombra en la página (lo que más la despega del fondo), la
tarjeta que flota da sombra y tapa la rama que pasa por detrás, y los maceteros son cuerpos con
luz. En la landing, la Monstera y su maceta con sombra se ven de verdad delante de la pared.

Lo que no mejoró, medido: **la copa del roble se lee algo más rala que en 2D.** En
`comparar.html` el área cubierta por hojas es el 80 % de la del 2D (mocha 7,7 % contra 9,1 %;
latte 8,1 % contra 10,5 %) y su verde medio algo más oscuro (142 contra 152 en mocha). Las hojas
son las mismas (las del modelo, de 4–8 px en un roble de 300 px), pero el 2D le da a cada una un
ancho mínimo de 8 % aunque se vea de canto, y una mitad más clara; en 3D una hoja de canto es un
filo. Engordarlas en el dibujo no se puede: una hoja dibujada más ancha que sus sondas taparía
texto (el contrato con el DOM). La masa del follaje es de la tanda B de árboles: más hojas por
ramita, o más grandes, en el modelo.

Cómo se llegó ahí (con `medir/hojas.py`: la fracción de píxeles con más verde que rojo en el recuadro de la copa y su color medio, en `lab.html?especie=oak&n=2&viento=0`, mocha):

| Cambio | Hojas cubren | Verde medio |
|---|---|---|
| Primera versión (alfa a cobertura de three, mipmaps) | 6,0 % | 119 |
| Más luz (sol 2,7 → 3,3, cielo 1,75 → 2,5 en mocha) | 6,5 % | 133 |
| El borde de la hoja del nivel 0 del atlas, centrado en 0,5 | 10,2 % | 138 |
| (el 2D, en la misma escena) | 12,5 % | 152 |

El alfa a cobertura de three corta en 0,5 y suaviza hacia afuera: en una hoja de 5 px eso le
sacaba medio píxel por lado, la mitad de su área; y con los mipmaps las hojas chicas se borraban.

## Decisiones, con su porqué

- **La vuelta de la y en un solo lugar.** Un grupo raíz con escala y = −1: la física, el modelo y
  todo lo que se arma para el 3D quedan en coordenadas de página, sin reflejar cuaterniones. three
  invierte el giro de las caras por el determinante negativo. Las luces quedan afuera (en el mundo
  de three).
- **Mallas por planta, no un lote del jardín.** Con atlas y pose por planta, cada planta son 2
  llamadas (4 con sombras); el vivero hace 93 y la GPU tarda 1,6 ms. Un `BatchedMesh` global
  pediría un atlas global; no hizo falta.
- **La orientación de las hojas viene de la física, cada cuadro.** `LeafModel` ya calcula la punta
  y la normal de cada hoja con el aleteo y la colisión: subirlas (6 números por hoja) cuesta
  menos que repetir el aleteo en el sombreador, y lo que se ve es exactamente lo que se probó
  contra los divs. El viento en el sombreador queda para cuando la física deje de girar cada hoja.
- **Variantes con tinte, no un atlas por hoja.** Cada hoja es única, pero pintar miles no se puede:
  hasta 24 hojas, todas; más, 8 por madurez y edad. El color de cada hoja va como tinte (su color
  sobre el de su variante, en lineal), así el verde de cada una se conserva.
- **El borde del nivel 0.** El color sale filtrado con mipmaps; el alfa, del nivel 0, centrado en
  0,5 y con alfa a cobertura (Golus): ni se borran las chicas ni brillan los bordes.
- **La luz calibrada contra el 2D, no contra π.** La receta (sumar π para que una hoja de frente
  salga con su color) dejaba la copa oscura: casi ninguna hoja mira al sol de frente y el interior
  recibe menos. Una hoja de frente al sol sin nada encima devuelve 1,7 veces su color en mocha y
  1,5 en latte. Las ramas reciben 0,72 de eso: con la luz de las hojas la corteza brillaba más que
  el follaje.
- **Las agujas, cintas que miran a quien mira.** Una aguja es redonda: su silueta no depende de su
  giro. Con la normal de la física, las de una secuoya se veían de canto y desaparecían.
- **La tarjeta que flota da sombra.** El plano que tapa lo de atrás también proyecta (con
  `shadowSide: DoubleSide`: three dibuja la cara de atrás de lo que es de un lado, y el plano no
  aparecía en el mapa). Es lo que hace ver que flota.
- **Respaldo 2D por planta entera.** Si ningún dibujo 3D acepta una planta (hoy, un cactus), se
  dibuja toda en 2D en un lienzo encima, con su macetero en 3D. Nada deja de verse mientras se
  porta; `stats().fallback` lo cuenta.
- **three va dentro de `dist/plantas.js`.** La página publicada (`scripts/sitio.mjs`) necesita un
  solo archivo. Para npm convendría dejarlo afuera con una segunda salida: no lo hice.
- **La sombra no se ablanda con la distancia a la pared** (PCSS): PCF de radio 3 a cualquier z.
  Se ve bien en la pared; la de la tarjeta que flota a 90 px queda más dura de lo que sería.

## Medidas

M2, Chrome de `agent-browser` con la GPU (`ANGLE Metal Renderer: Apple M2`), 1440 × 900, DPR 1,
la máquina con carga 6–7 (otros agentes). Tres segundos por página, cada cuadro: CPU = `frameMs`
(física + armar + enviar), GPU = consulta de tiempo (`EXT_disjoint_timer_query_webgl2`).

| Página | 3D: CPU mediana / p90 | 3D: GPU mediana / p90 | Llamadas | 2D: CPU mediana / p90 | Penetración |
|---|---|---|---|---|---|
| Demo (mocha / latte) | 3,5 / 6,6 · 2,7 / 5,0 ms | 2,4 / 2,5 ms | 13 | 6,4 / 8,4 | 0 |
| Vivero | 1,6 / 2,5 | 1,6 / 1,7 | 93 | 2,7 / 3,8 | 0 |
| Landing | 1,2 / 1,9 | 1,7 / 1,9 | 30 | 2,2 / 3,0 | 0 |
| Gigante con scroll de ida y vuelta | 3,3 / 6,1 | 2,0 / 2,7 | 5 | 5,2 / 7,6 | 0 |
| `flota.html` | 2,0 / 3,6 | 2,3 / 2,4 | 16 | 6,0 / 8,6 | 0 |
| Lab, 3 árboles | 1,7 / 2,8 | 2,0 / 2,1 | 13 | — | 0 |
| Maceteros | 2,1 / 4,4 | 1,8 / 1,9 | 111 | — | 0 |
| Cactus (todos al 2D) | 0,7 / 1,0 | 1,4 / 1,5 | 30 | — | 0 |

- **El 3D cuesta menos CPU que el 2D**: dibujar miles de caminos en Canvas2D era la mitad del cuadro;
  ahora es subir la pose y la orientación de las hojas. Todo bajo 8 ms en el p90, también el
  gigante con scroll. La GPU, ~2 ms (la pasada de sombras incluida).
- **Armar una planta** (una vez, al crecer): el arce de la demo, 2.299 nodos y 3.021 hojas, 13,8 ms;
  una Monstera, 15 ms (sus 8 hojas grandes, cada una su variante, pintadas a 256 texeles); el pasto,
  1 ms. Lo de más es pintar el atlas y sangrarlo. Más la primera compilación de los sombreadores.
- La penetración se midió con el mismo jardín que dibuja: 0 en todas, quieta y con scroll.

## Lo que prueba `test/render3d.test.ts`

La luz (una hoja de frente al sol devuelve al menos su color y de espaldas menos de la mitad; la
sombra más discreta en latte), la pose en la textura (dos texeles por nodo en la misma fila), que
cada tramo del esqueleto esté en exactamente una cadena, el grosor de los anillos, las caras hacia
afuera (> 95 % de los triángulos), el pie ensanchado y los lados por grosor, la doble reflexión
(perpendicular, sin giro en un tramo recto), las variantes (todas con pocas hojas; tramos parejos
con muchas, y la que pinta está en su tramo), que las celdas del atlas no se pisen y quepan en
potencias de dos, el sangrado sin tocar el alfa, las instancias (rangos, tinte 1 en la variante,
la orientación y la unión de la física, sin largo las que no nacieron o se soltaron), el camino
del sol por la copa (0 en la cáscara del lado del sol, ~1 al centro, ~2 del otro lado), una copa
con fondo para una planta en un plano, cinco maceteros cerrados con la pared hacia afuera, plato y
patas, la baldosa de corteza de las 15 cortezas (determinista, marcas dentro de la baldosa) y el
registro (un cactus va al 2D; uno exclusivo deja fuera a los demás y se puede quitar).

## Lo que no hice o quedó a medias

- **La copa del roble, más rala que en 2D** (arriba). Es del modelo, tanda B.
- **Cactus y suculentas carnosas**: los cuerpos van al 2D; las hojas carnosas se dibujan planas con
  luz (sin grosor). `ARQUITECTURA-3D.md` §5 dice cómo se registra el cuerpo.
- **Maceteros** sin terminación (esmalte, motas, tablas, mimbre): color plano por vértice. La
  esfera de vidrio y la cúpula de la kokedama no son transparentes.
- **El aspecto 3D de las hojas por genoma** (`LeafLook3D`): sale de tres rasgos del genoma, sin tabla.
- **El viento en el sombreador** y la penumbra por distancia (PCSS): no.
- **Perder el contexto WebGL** no se recupera.
- **Una hoja que cae de una planta que ya volvió a crecer** no se dibuja (su atlas se desarmó).
- **La sombra en el texto.** Es discreta (0,17 en latte, 0,34 en mocha), pero cae sobre párrafos: en
  la demo la del arce pasa sobre el subtítulo. Si molesta, una opción `shadow` en el jardín o
  recibir sombra solo fuera de los sólidos.
- **El tamaño del paquete** con three adentro.
- Leí más imágenes de las que pide el encargo (~25 contra ~20): la mayoría, al principio, buscando
  por qué la copa se veía rala, antes de pasar a medirla con números.

## Para mirar

- `demo/comparar.html?tema=latte` y `?tema=mocha` (`&especie=birch`, `&opts={"height":420}`).
- `demo/flota.html` en los dos temas.
- `demo/index.html` y `?renderer=2d` para comparar; `demo/gigante.html` con scroll;
  `demo/tienda.html`; `demo/macetas.html`; `demo/cactus.html` (el respaldo 2D).
- `medir/muestra.js`: lo que mide la tabla, para pegar en `agent-browser eval` con la página
  abierta (el jardín en `window.jardin` o `window.garden`; `window.__scroll = 2500` antes, para
  medir con scroll de ida y vuelta): tres segundos de `stats()` cuadro a cuadro, mediana y p90 de
  `frameMs` y `gpuMs`, y `penetration()`. `medir/hojas.py captura.png x0,y0,x1,y1`: cuánto cubren
  las hojas y su color medio.
