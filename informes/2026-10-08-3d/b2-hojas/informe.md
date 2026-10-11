# Informe de b2-hojas

Rosetas, follaje de interior y la calidad de cada hoja en 3D. Rama `b2-hojas`, puerto 5362. El
trabajo se hizo en tres intentos: el primero se pausó el 8-oct (laptop lento), el segundo dejó
el aspecto por genoma, el follaje, la Monstera y el banano, y se detuvo el 10-oct a las 22:20 para
atender el pedido de Nico; este tercero resolvió ese pedido y cerró las especies que faltaban.

## Lo que pidió Nico y cómo quedó

Nico, el 10-oct a las 22:15, mirando la Monstera: «Las hojas se ven muy delgadas, dales más
grosor». Lo que se vio en la captura: láminas de papel (grosor cero) que de canto eran una línea o
un zigzag, pecíolos de 1 px, y matas que de canto se leían como recortes.

1. **La lámina tiene cuerpo** (`materials.ts`, `leaves3d.ts`, `plant3d.ts`). La malla de cada
   hoja se repite en capas, del haz (z = 1) al envés (z = −1), y cada capa se corre por la normal
   de la lámina la mitad del grosor por su capa. De frente se ve la de afuera. De canto, las capas
   de adentro llenan el borde y se pintan como canto: la mezcla del haz y el envés, más clara y algo
   amarilla, sin brillo ni contraluz, con una normal que mira hacia afuera de la lámina. El grosor
   es mayor en el nervio que en el borde y en la punta. Lo da `LeafLook3D.thickness`, en fracción
   del largo, con tope de 3,2 px (`LEAF_THICK_MAX`). Las capas son una cada ~1,5 px de
   dispositivo, de 2 a 4. Con menos de 1 px de dispositivo, una sola: la lámina de siempre.
2. **De canto, una medialuna y no una línea.** La sección se curva a lo ancho
   (`LeafLook3D.cup`): sigue la V del doblez en arco, en taza (+) o en lomo (−), con algo de
   variación por hoja. La Monstera lleva lomo −0,4 y el banano −0,7 (las mitades caen a los lados
   del nervio).
3. **Pecíolos con el grosor de su hoja** (`rosette.ts`, `foliage.ts`). El radio sale del largo de
   la lámina (`petiole`, por omisión 1/32 del largo; Monstera 1/25, alocasia y begonia 1/22,
   calathea y maranta 1/40, banano 1/36, tradescantia 1/14), con la vaina ancha abajo (`sheath`,
   0,7 más en el primer 30 %) y algo más fino arriba. El pie de una mata sin tallo abraza las
   vainas. El raquis de las palmeras va con el largo de su fronda (Lr/70) y su vaina. Al crecer,
   un pecíolo grueso deja libre su radio junto a un sólido, no 1,5 px.
4. **Las hojas de canto ya no dominan** (`elastica.ts`, `rosette.ts`). Tres cosas:
   - `faceViewer`: la lámina gira sobre su nervio hacia quien mira, más cuanto más de canto está
     (hasta 0,8 rad). Es la torsión del pecíolo: girar una hoja cuesta de 11 a 39 veces menos que
     doblarla (Langer 2021, en `referencias/arquitectura-3d.md` §3).
   - `limitTip`: una lámina que apunta casi hacia quien mira se inclina hacia la página hasta 0,45
     de z en la punta. En una cámara sin perspectiva, una hoja vista desde la punta era un zigzag
     de lóbulos.
   - `bladeCrossings`: una lámina que atraviesa a otra ya puesta prueba otras poses (girada sobre
     el nervio, más o menos caída) y se queda con la que cruza menos. Dos hojas que se cruzan
     dejaban ver una tira de la de atrás sobre la de adelante.

Se avisó «Corregida: Monstera … y banano» al hilo Plants con los enlaces y el antes y el después.

## Medidas

**Hojas de canto** (en node, cuatro semillas, normal de reposo; «de canto» es |n·z| < 0,3,
ponderado por el área):

| Especie | De canto, antes | Después | |n·z| medio, antes → después |
|---|---|---|---|
| Monstera | 11 % | 0 % | 0,54 → 0,76 |
| Alocasia | 16 % | 0 % | 0,59 → 0,76 |
| Anthurium | 20 % | 0 % | 0,61 → 0,76 |
| Ficus lira | 9 % | 0 % | 0,57 → 0,78 |
| Calathea | 5 % | 0 % | 0,61 → 0,78 |
| Banano | 1 % | 0 % | 0,73 → 0,83 |

Una orientación al azar da 0,5 de media. Las pruebas piden menos del 5 % de canto y una media
bajo 0,9, para que no queden todas de frente como en 2D.

**Láminas que se cruzan** (seis semillas): Monstera 3 → 0, calathea 7 → 2, begonia 4 → 1,
syngonium 1 → 0. La fitonia sigue con 13 o 14: es una mata tupida de hojas chicas y casi no se ve.

**Rendimiento** (M2, navegador con GPU, DPR 2):

| | CPU por cuadro | GPU |
|---|---|---|
| Lab, dos Monsteras, antes | 0,4 ms | 4,5–4,7 ms |
| Lab, dos Monsteras, después | 0,3–1,2 ms | 5,0–5,5 ms |
| Vivero quieto (103 plantas), antes | 1,4 ms | 3,6 ms |
| Vivero quieto, después | 1,4 ms | 3,7–4,7 ms (ruido entre corridas) |
| Vivero con scroll, 60 cuadros, después | mediana 4,5–5,0 ms; p90 16,7–18,6 | |

El p90 con scroll es igual antes (16 ms) y después: son las plantas que se arman al entrar en la
ventana, no las hojas. Con las capas en todo, el vivero subía a 5,2 ms de GPU. Lo bajaron dos
cosas: en la pasada de sombras las capas de adentro se juntan en un punto, y en una hoja de frente
(|n·z| > 0,95) también, porque no muestra canto.

**Penetración**: 0 en todas las páginas que miré (`lab.html` con cada especie, quieta y con viento)
y en el vivero durante 60 cuadros de scroll.

## Antes y después

En `capturas/` (430 kB):
- `monstera-grosor-antes-despues.jpg`: la Monstera antes y después, y debajo una prueba que pone
  todas las hojas de canto (el jardín detenido, cada normal en el plano de la página). Antes son
  líneas y plumas de 1 px. Después son láminas curvas con cuerpo.
- `banano-grosor-antes-despues.jpg`: el banano antes, después y de canto.
- `rosetas-3d-mocha-latte.jpg`, `follaje-3d-mocha-latte.jpg`, `rosetas-2d.jpg`: las especies de
  la pista en los dos temas, y las rosetas en 2D para comparar.

## Decisiones y su porqué

- **Capas y no una malla con borde.** La silueta de la hoja está en el atlas (alfa), no en la
  geometría. Un borde de verdad pediría el contorno de cada variante por instancia. Las capas usan
  la misma silueta y el mismo atlas, el canto sale solo y se apagan donde no se ven.
- **El grosor está exagerado, a propósito.** Una hoja real tiene de 0,2 a 0,8 mm en 10 a 50 cm,
  y eso no se vería. Se dibuja en orden: las de cuero (gomero 0,028, zamioculca, ficus lira) más
  gruesas que las de papel (caladio 0,011, banano 0,012).
- **En una copa de árbol, sin grosor por omisión.** Son miles de hojas de 2 a 20 px en las que el
  canto no se ve y las capas costarían. El mecanismo vale para cualquier hoja: b1 lo activa con
  `thickness` en el genoma (`leaves/look3d.ts`) si una especie lo pide.
- **El grosor no crece lo que la física probó.** Son a lo más 1,6 px por lado, por la normal. Las
  sondas de las hojas (`physics/leaves.ts`, de b3) usan 0,5 px de margen. Lo dejé así y lo digo
  aquí: el contrato dice que el dibujo no agranda nada respecto de la física, y esto lo agranda
  como mucho 1,6 px.
- **Girar sobre el nervio y no cambiar el azimut.** La punta y el pecíolo no se mueven, así que
  el choque con los sólidos (`clearPose`) sigue valiendo. Y es lo que hace una hoja real.

## Qué tomé de cada referencia

- `referencias/arquitectura-3d.md` §3: la torsión del pecíolo (`faceViewer`). El cuarto de cielo
  que deja la pared, arriba y adelante (`toward`, ya estaba). Las hojas de sombra, más planas.
- `referencias/render-3d.md` §2–§4: normales esféricas y contraluz, que el canto no recibe (no
  tiene luz que pase). La luz envolvente para que una hoja de canto no quede dura.
- `referencias/hojas-y-nervaduras.md`: las proporciones de los pecíolos por especie, junto con lo
  que dijo el orquestador (1/25 en la Monstera).

## El trabajo de los intentos anteriores (ya commiteado)

- `bf0c935`: el aspecto 3D por genoma (`leaves/look3d.ts`: doblez, curva, translucidez, brillo,
  terciopelo, cera). El brillo iba a `directSpecular`, que Lambert no suma; ahora va a lo difuso.
- `6647acb`, `38d7dd6`: el follaje de interior en 3D (brotes a lo hondo, tallos en su plano,
  folíolos orientados) y ninguna lámina apoyada dentro de un sólido.
- `8ce65e0`: el banano.

## Archivos que no son de b2 y toqué

- `render3d/plant3d.ts` (de la base, sin dueño en la tabla): `leafGrid(sx, sy, layers)` y el
  número de capas por planta; las hojas que caen usan las mismas capas. Son tres líneas.
- `species/foliage.ts` sí es mío. `render3d/renderer3d.ts`, `light.ts`, `physics/*`: no los toqué.

## Pendientes

- **Las manchas café en S de la Monstera son puntas secas del genoma** (`leaves/build.ts`, «punta
  seca»), no el canto: se ven igual en 2D. En una lámina en escorzo el frente del daño queda como
  una S. Si a Nico le molestan, bajar `defects` de la Monstera o la probabilidad de punta seca en
  las aráceas de interior (cambia el 2D también).
- **No commiteé cada planta por separado.** Las rosetas, las de hoja de color y el follaje
  comparten el mismo cambio (`968625e`, `172a1e3`, `5000700`), así que no había código propio de
  cada una que commitear. Las avisé en tres mensajes, uno por grupo, cada planta una vez.
- La fitonia tiene hojas cruzadas (13 en seis semillas). Por su tamaño casi no se ve.
- La tradescantia sube en vez de colgar sobre el borde, igual que en 2D: es su preset, no el 3D.
- `ARQUITECTURA-3D.md` no menciona `thickness`, `cup`, las capas ni `faceViewer`/`limitTip`/
  `bladeCrossings`. Le corresponde a la integración; lo de arriba basta para escribirlo.
- El grosor de los pecíolos también se ve en 2D, porque el radio del esqueleto es uno solo.
- En el repo principal hay una carpeta `antes/` sin seguimiento con capturas de flota y guías. Es
  de b3, no mía, y no la toqué.
