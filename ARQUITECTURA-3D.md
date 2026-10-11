# Arquitectura del 3D

Los contratos que usan las tandas que portan especies, cuerpos (cactus, suculentas) y maceteros
al renderizador 3D. Lo escribió el agente del renderizador (tanda A, punto 3) y lo puso al día la
integración de la tanda B (11-oct-2026) con lo que trajeron las cuatro pistas: los racimos de los
árboles, el grosor de las hojas, el cuerpo de los cactus y de las suculentas y la piel de los
maceteros. El detalle de cómo se llegó a esto está en `informes/2026-10-08-3d/render/informe.md`
y en los informes de cada pista; el porqué de cada técnica, en `referencias/render-3d.md` (los §
de abajo son de ahí).

Para empezar: `demo/comparar.html` (el mismo árbol en 2D y en 3D), `demo/flota.html` (una tarjeta
que flota con un árbol que pasa por detrás), `demo/flores.html` (el banco de flores, §9) y
`src/render3d/`, que se lee en este orden:
`renderer3d.ts` → `registry.ts` → `builtin.ts` → `plant3d.ts` → `tubes.ts`, `leaves3d.ts`,
`atlas.ts`, `materials.ts`.

## 1. Ejes, cámara y el DOM

| Qué | Cómo |
|---|---|
| Unidades | 1 unidad = 1 px CSS, siempre |
| Coordenadas | Las de página: x →, y ↓, z hacia quien mira; la pared en z = 0. El modelo, la física y **todo lo que se arma para el 3D** usan estas. Nadie da vuelta la y a mano |
| La vuelta de la y | Un solo lugar: `Renderer3D.root`, un `Group` con `scale.y = −1` que contiene todo lo de la escena. three ve el determinante negativo e invierte el giro de las caras solo, así que una malla armada en coordenadas de página, con sus caras hacia afuera en esas coordenadas, se ve bien |
| Cámara | `OrthographicCamera` de frente, del tamaño de la ventana, en (scrollX + w/2, −(scrollY + h/2), 2000). Se mueve en `draw()`, en el mismo cuadro en que `DomWorld.update()` leyó las cajas: no hay retraso con el scroll |
| Luces | Fuera de `root` (en el mundo de three, y hacia arriba): las direcciones de la paleta se pasan como (x, −y, z). Hay dos soles (§6): el `DirectionalLight` de three da la sombra (`toShadow`); el sombreado de todo lo que se dibuja usa `toSun`, en la uniforme compartida `SUN_DIR` |
| Lienzo | Uno, fijo, transparente (`alpha`, `premultipliedAlpha`), `pointer-events: none`, el `zIndex` del jardín, DPR ≤ 2, MSAA |
| Contenido | Ninguna parte de una planta queda delante de un sólido: eso lo garantiza la física (`penetration()` = 0), no el dibujo. **El dibujo no puede agrandar nada respecto de lo que la física probó** (una hoja que se dibuja más ancha que sus sondas taparía texto) |

## 2. El cuadro

`Garden.frame()` avanza la física (`tick`) y llama a `draw()`. Con `renderer: "3d"` (por omisión
si hay WebGL2; el estilo `ink` va siempre al 2D) eso es `Renderer3D.draw(frame)` con:

```ts
interface Frame {
  scrollX: number; scrollY: number;
  solids: readonly Solid[];          // con `back` (tarjetas que flotan) y `ref` (su Tracked, con `front`)
  plants: readonly { view: PlantView; ghost: PlantView | null; pot: PotView | null }[]; // solo las que se ven
  falling: FallingLeaves;
  palette: Palette; time: number; style: Style;
  keep?: ReadonlySet<object>;        // los esqueletos y maceteros de todas las plantas vivas, se vean o no
  warm?: readonly PlantFrame[];      // las vivas que no se ven, de la más cercana a la más lejana
}
```

En cada cuadro el renderizador: ajusta la luz si cambió la paleta, mueve la cámara, arma (la
primera vez) o actualiza las partes de cada planta, las macetas, las hojas que caen y las
tarjetas que flotan, ciñe la cámara de sombras y dibuja. Lo que nadie sabe dibujar en 3D va al
dibujo 2D en un lienzo encima (§5). Una parte que no se usa en 180 cuadros y no está en `keep`
se desarma (`dispose`): una planta que volvió a crecer deja su malla vieja. Una planta viva que
salió de la ventana se conserva (armarla de nuevo al volver con el scroll costaba un cuadro de
14 ms). Las plantas a menos de 200 px de la ventana también se dibujan: su sombra entra.

**Armar de antemano** (integración). Armar una planta al entrar con el scroll costaba un cuadro de
10 a 21 ms en el vivero, casi todo en `render()`: texturas nuevas (atlas, corteza, piel del
macetero) y programas nuevos. Ahora, en un cuadro cuyo dibujo tardó menos de `WARM_UNDER` (4 ms),
el renderizador arma escondida la primera planta (o macetero) de `warm` que no tiene sus partes,
sube sus texturas (`initTexture`) y compila sus programas en paralelo (`compileAsync`). Con eso el
vivero con 3.000 px de scroll pasó de p99 18 ms a 7,3. Los programas de la pasada de sombras
(`customDepthMaterial`) no se compilan así: quedan cuadros de 7 a 9 ms la primera vez que aparece
una especie nueva.

`stats()` agrega `renderer`, `gpuMs` (consulta de tiempo de GPU, `EXT_disjoint_timer_query_webgl2`,
−1 si no hay), `drawCalls` (con la pasada de sombras) y `fallback` (plantas dibujadas en 2D).
`frameMs` sigue siendo la CPU del cuadro: física + armar + enviar a la GPU.

## 3. Qué emite una especie

Una especie no sabe del renderizador: emite un `Skeleton` (`skeleton.ts`) y un `Look`. El dibujo de
omisión (ramas + hojas + flores) dibuja cualquier especie que no sea un cuerpo. Lo que lee:

| Dato | De dónde | Para qué en 3D |
|---|---|---|
| `x, y, z` por nodo | `SkeletonBuilder.node(x, y, parent, birth, radius, tone, z)`; lo que no da z nace en `new SkeletonBuilder(ctx.z)` | El reposo de los tubos; la pose de cada cuadro sale de `BendModel` (`x, y, z, q`) |
| `radius` | Alometría, Leonardo o `given` | El grosor del tubo (mínimo dibujado 0,45 px) |
| `parent` (menor que el hijo) | El invariante de siempre | Las cadenas de los tubos (§4) |
| `birth`, `tone` | Igual que en 2D | Crecer en el sombreador; el color del tallo (`look.stems[tone]`) |
| `leaves.node, length, width, birth, age, maturity` | `leaf()` | La instancia de cada hoja; edad y madurez eligen su variante del atlas |
| `leaves.tip, normal` (reposo) | `leafPose()` | La orientación de la hoja en 3D. Sin ella (NaN), la hoja queda en el plano de su planta, como en 2D: se ve de frente, con luz |
| `crown` | Árbol y arbusto | Normales esféricas, oscurecer el interior, el sol a través de la copa (§2–§3). Sin copa se usa un elipsoide alrededor de las hojas con un fondo mínimo |
| `flowers` | `flower()` (la de siempre) o `bloom()` (con genoma, `look.blooms`) | El motor de flores (§9): cada pieza (sépalo, pétalo, estambre, disco…) en una malla de instancias propia, con su forma, su tiempo y su luz; de lejos, una tarjeta |
| `body` + `look.body` | Cactus | El cuerpo de costillas en estrella, areolas, espinas, lana y flores (`CactusMesh`, §5). Cada parte (tallo, brazo, paleta, eslabón) es rígida y gira con la cuerda de su eje |
| `clusters` (`ClusterSet`) | Árboles, arbusto, conífera (`clusters` en las opciones; `species/twigs.ts`) | Racimos: ramitas de 5 a 24 hojas que viajan rígidas con la pose de su nodo, dibujadas como instancias aparte (`clusters.ts`). No se simulan ni caen; cada racimo cabe en una esfera de radio `radius` que la física mantiene libre de todo prisma (`fitClusters` la ciñe a las hojas vestidas). Son lo que hace que una copa sea una masa (§4) |
| `look.leaf.fleshy` | Suculentas | La hoja carnosa en malla (`succulent3d.ts`, §5): ya no es una lámina |
| `look.bark` | Árboles con corteza | La baldosa de corteza (`bark3d.ts`) y el ensanche del pie (`spec.flare`) |
| `look.leaf` (el genoma) | `leaves/spec.ts` | El atlas y el aspecto 3D de omisión (`leafLook3D`) |
| `look.blades` | Pasto, flores con pasto | Desde qué tono los tallos son hojas planas: cintas dobladas en V en vez de tubos (`grass3d.ts`, abajo) |

Portar una especie a 3D es, entonces, **darle profundidad a su esqueleto** (z por nodo y
orientación por hoja), no tocar el renderizador. La física ya trabaja en 3D (dos grados por
segmento) para lo que no está en un plano. Si su aspecto pide algo que el dibujo de omisión no
hace (un cuerpo, una hoja carnosa con grosor), se registra un dibujo (§5).

**El aspecto 3D de las hojas** (`LeafLook3D`, `leaves3d.ts`): `fold` (doblez en V por el nervio,
radianes por mitad), `curl` (giro total de la punta; negativo, cae), `translucency` (0,6 fina,
0,3 de cuero, 0,1 carnosa), `round` (cuánto se mezcla su normal con la de la copa: 0,78 en una
copa, 0,3 en hojas grandes que se leen solas, 0 carnosas), `gloss` (brillo del haz), `sheen`
(terciopelo), `wax` (cera del envés), `thickness` (grosor en el nervio, en fracción del largo, con
tope de `LEAF_THICK_MAX` = 3,2 px) y `cup` (la sección curvada a lo ancho: + taza, − lomo).
`leafLook3D(spec, crowned, meanLength)` da lo de omisión desde el genoma y la tabla por genoma
(`GENOME_LOOK3D`, `leaves/look3d.ts`, b2-hojas); quien usa la librería lo cambia por planta con
`new Garden({ look3D: (view) => ({ fold: 0.1 }) })`.

**Hojas con cuerpo** (b2-hojas, pedido de Nico el 10-oct: «las hojas se ven muy delgadas»). Con
`thickness` > 0 la malla de cada hoja se repite en capas, del haz al envés (`leafGrid(sx, sy,
layers)`, una capa cada ~1,5 px de dispositivo, de 2 a 4), corridas por la normal; de canto, las
de adentro se pintan como canto (la mezcla del haz y el envés, más clara, sin brillo ni
contraluz). En la pasada de sombras y en las hojas de frente (|n·z| > 0,95) las capas de adentro se
juntan en un punto: el grosor casi no cuesta GPU. Las copas de los árboles van sin grosor (hojas de
2 a 20 px), y una hoja sin capas no tiene canto. **El grosor agranda el dibujo hasta 1,6 px por lado
respecto de lo que la física probó**; medido en píxeles no tapó texto, pero si alguna vez se ve, el
arreglo es que las sondas de las hojas con capas usen ese margen.

### Portar una especie, paso a paso

Lo que hay que saber del modelo (está repartido en `README.md` «En 3D: el modelo» y en
`informes/2026-10-08-3d/modelo/informe.md`; aquí, junto):

1. **Dónde nace.** `ctx.z` es la profundidad de la base, ya contada desde la cara de atrás del
   ancla (`ctx.anchor.back`, 0 si no flota). La da la ubicación (`z`), si no `Species.depth`, si no
   `DEFAULT_Z` (16 px); en un macetero, el eje del macetero. `new SkeletonBuilder(ctx.z)` y z por
   nodo en `b.node(x, y, parent, birth, radius, tone, z)`. **Nada detrás de la pared** (z ≥ 0) y el
   fondo proporcional al ancho de la planta (el árbol: 0,6 del ancho, tope de 180 px de medio fondo).
2. **Chocar al crecer, en 3D.** Con `ctx.solids` (prismas con `back`) y las de `core/geom.ts`:
   `segmentHitsAny3`, `insideAny3`, `exit3`, `pushOut3`. Las de 2D (`segmentHitsAny`, …) tratan una
   tarjeta que flota como si llegara a la pared: con ellas nada pasa por detrás.
3. **La física decide sola.** Si algún tramo en reposo tiene componente z, la planta entera va por
   el doblado de dos grados (~2 veces el costo por nodo: 0,22 µs por nodo y paso); si todo está en
   un plano, por el camino de 2D. La colisión del doblado usa `min(radio, 3) + 0,5` por nodo: **un
   tubo más grueso que eso puede entrar en un sólido sin que `penetration()` lo vea** (en el gigante,
   6 px del tronco de r = 49). Una especie de tallos gruesos cerca del contenido lo tiene que mirar.
4. **Hojas con orientación.** `const k = b.leaf(...)` y `b.leafPose(k, tip, normal)`, unitarios y
   perpendiculares, la normal desde el haz. Para elegirlos: `branchDir`, `aimLeaf`, `LEAF_ANGLES` y
   `DIVERGENCE` de `species/phyllotaxis.ts` (los usa `foliate` en `tree.ts`). Sin `leafPose`, la hoja
   queda de frente en el plano de su planta. La física la gira en la página (alrededor de z) hasta
   que sus sondas salen de los sólidos; si ningún giro la saca (una hoja que nace detrás de una
   tarjeta que flota inclinada hacia quien mira entra por la cara de atrás a cualquier giro), la
   voltea en z, hacia la pared (`LeafModel.tuck`, b3-guias). Aun así, mejor no ponerla ahí. Una
   hoja cuya orientación la lleva detrás de la pared (una pinna de una fronda que se va hacia ella,
   una hoja de hiedra pegada al muro que el viento tuerce) se aplasta contra el muro: la z de su
   punta y de su ancho se achica hasta que quede delante (`squash`, en reposo y en cada cuadro).
   **Una hoja se abre en los 0,12 de crecimiento que siguen a su nacimiento**, con el reloj de las
   hojas de la planta (`PlantView.opening`): el crecimiento mientras dura y, al terminar, 0,12 más
   en 0,4 de `growTime` (integración). Antes los dibujos usaban `progress`, que se detiene en 1, y
   una hoja nacida en 1 no se veía nunca (una de cada cinco de la hiedra de `guias.html`; 192 de la
   conífera, cientos a medio abrir en el abedul). La hiedra, el pothos y el helecho, además, no
   pasan de 0,88 (b3-guias).
   **Para que no se vean de canto ni se crucen** (b2-hojas, `species/elastica.ts`): `faceViewer`
   gira la lámina sobre su nervio hacia quien mira, más cuanto más de canto está (la torsión del
   pecíolo); `limitTip` inclina hacia la página una lámina que apunta casi hacia quien mira (desde
   la punta, en una cámara sin perspectiva, era un zigzag); `bladeCrossings` cuenta cuántas láminas
   ya puestas atraviesa una nueva, para probar otras poses. En los racimos hace lo mismo
   `faceViewer` de `species/twigs.ts` (|n·z| ≥ 0,42).
   **Una hoja acorralada se encoge** (integración, `LeafModel.shown`): si ni girando en la página ni
   volteada en z sus sondas quedan libres (una hoja cuyo nodo quedó a 1 px de una letra, entre otras
   dos), se acorta lo justo para no entrar, al instante, y vuelve a abrirse de a poco cuando hay
   lugar. Los dos dibujos multiplican su largo por `shown`, y `penetration()` mide con él. Era el
   pothos de la barra de la landing (3 a 5,5 px dentro del título con scroll).
5. **Copa.** Si la especie es una masa (un arbusto, una mata densa), que llene `skeleton.crown`:
   de ahí salen las normales esféricas, el interior oscuro y el sol a través de la copa.
6. **Aspecto.** `LeafLook3D` (arriba): sale del genoma y de la tabla `GENOME_LOOK3D`; una especie
   nueva con un genoma nuevo agrega ahí su fila (brillo, terciopelo, cera, grosor, taza).
7. **Cuánta hoja.** El 3D solo se ve más real que el 2D cuando el follaje es una masa. Con poca
   hoja la luz no tiene qué modelar: el roble de `comparar.html` con `leafSize` 10 cubría el 30 %
   de la elipse de su copa y se veía igual que en 2D; con 18, el 48 %, y ahí se lee el lado del sol,
   el interior y la sombra (`informes/2026-10-08-3d/revision-base/revision.md`). En un árbol eso lo
   dan los racimos (`clusters.fullness`: el área de hojas sobre la elipse de la copa; 5 da ~70 %).
   Medir la cobertura
   con `medir/` del renderizador y mirarla de frente y de costado.
8. **Pruebas.** Las de `test/tres-d.test.ts` son el molde: la planta delante de la pared, con
   fondo, dentro de su volumen; nada dentro de un prisma; si pasa por detrás de una tarjeta que
   flota, más de N nodos detrás y 0 dentro.
9. **Mirar.** `lab.html?especie=…&renderer=3d` (y `&renderer=2d`, que tiene que seguir dibujando),
   `&lado=1` para verla de costado, `comparar.html?especie=…` en los dos temas, y `penetration()` en
   0 quieta y con scroll.

## 4. Lo que dibuja el 3D de omisión

Una planta son tres mallas (`PlantMesh`, `plant3d.ts`): ramas, hojas (instancias) y
las hojas que cayeron de ella; cuatro llamadas de dibujo con la pasada de sombras (las caídas,
solo cuando hay). Si tiene flores, una más con su sombra (`FlowerMesh`, §9). Un árbol con racimos suma una cuarta malla (`clusterMesh`, dos llamadas más). Todo lo que se arma es **puro** (arreglos, sin three.js) y se prueba en node;
`plant3d.ts` solo lo sube.

**La pose en una textura** (`pose.ts`). Una `DataTexture` RGBA32F por planta, `POSE_W` = 512
texeles de ancho, dos por nodo en la misma fila: (x, y, z, 1) y el cuaternión `q` del doblado (de
`BendModel.q`: lleva un vector del reposo a ahora). `POSE_GLSL` trae `nodePos(i)`, `nodeRot(i)` y
`qrot(q, v)`. Se sube entera en cada cuadro (`packPose`): 9.000 nodos son 288 KB.

**Ramas** (`tubes.ts`, `buildTubes(sk, { dpr, flare })`). El esqueleto se parte en cadenas (en cada
nodo sigue la hija más gruesa; las demás empiezan una cadena con un anillo propio dentro de su
madre). Un anillo por nodo, los lados por el grosor al nacer la cadena (`ringSides`: 3 bajo 1,2 px
de dispositivo, hasta 14), marcos por doble reflexión (`reflect2`), u da la vuelta una vez y v
avanza el largo en vueltas. Atributos por vértice:

| Atributo | Qué |
|---|---|
| `position` | Desplazamiento en reposo desde el centro del anillo (radio incluido) |
| `normal` | Normal en reposo |
| `aNodes` | (a, b, rot): el anillo va de `nodePos(a)` a `nodePos(b)` mientras crece; gira con `nodeRot(rot)` |
| `aGrow` | (nacimiento de a, de b, cuánta corteza: 0 bajo 1,6 px de radio, 1 sobre 2,6) |
| `uv`, `aTone`, `aAO` | La baldosa de corteza; el tono del tallo; la luz que le llega dentro de la copa |

El vértice: `pos = mix(P_a, P_b, f) + qrot(Q_rot, position · growth(birth_b))`, con `f` y
`growth` iguales a los del dibujo 2D. La corteza (`bark3d.ts`): una baldosa de 256² por especie y
paleta, pintada por familia (fisuras, placas, parches, lenticelas, lisa, hélice, fibras, tiras)
desde `BarkSpec` y `BarkColors`, solo albedo; el sombreador inclina la normal con su luminancia.
Las ramitas sin corteza llevan su color de tono. Las ramas reciben 0,72 de la luz de las hojas
(`BRANCH_LIGHT`) y menos dentro de la copa.

**Hojas** (`atlas.ts`, `leaves3d.ts`, `materials.ts`).

1. *Variantes* (`pickVariants`): con 24 hojas o menos cada una es la suya; si no, 8 tramos por
   madurez y edad, y cada tramo pinta su hoja del medio.
2. *Atlas* (`paintAtlas`): cada variante, de haz y de envés, en una celda de 16 a 128 texeles de
   largo (256 si es detallada), un texel por píxel de dispositivo, con 4 de margen; las flores, una
   celda de 64² por color. Se pinta con `paintAlbedo` de `leaves/draw.ts` (el mismo dibujo del 2D
   sin la mitad iluminada: la luz la pone la escena), y el color se sangra hacia lo transparente
   (`bleed`) para que el filtrado no deje bordes negros. RGBA8 sRGB con mipmaps y anisotropía.
3. *Instancias* (`buildLeafInstances`, `updateLeafInstances`): una por hoja, más una por flor.

| Atributo | Fijo / por cuadro | Qué |
|---|---|---|
| `aBase` | cuadro | x, y, z de la unión; largo en px con lo que creció (0 = no se ve: sin nacer o suelta) |
| `aTip`, `aNorm` | cuadro | Punta y normal del haz: `LeafModel.tip`, `.normal`, de la física |
| `aBox` | fijo | Caja de la celda en unidades de la hoja (x0, x1, y0, y1), con el margen |
| `aShape` | fijo | Doblez (−1 = aguja: la cinta gira sobre su eje hacia quien mira), curvatura, espejo (±1), translucidez |
| `aCellF`, `aCellB` | fijo | Celdas del haz y del envés en el atlas (u0, v0, du, dv) |
| `aTint` | fijo | Color de la hoja sobre el de su variante, en lineal |
| `aMisc` | fijo | Cielo que le llega (interior y fondo de la copa más oscuros), sol que le llega por la copa (`pathToSun`), redondez, opacidad |

El vértice (`leafPose` en `materials.ts`) lleva el cuadro de [0, 1]² a la caja, lo dobla en V y lo
curva, y lo orienta con (t, w = flip·(n × t), n). El fragmento elige haz o envés con
`gl_FrontFacing` y el espejo, toma el borde del nivel 0 del atlas (los mipmaps borraban las hojas
chicas) centrado en 0,5 con alfa a cobertura, mezcla la normal con la de la copa (con tope, nunca
de espaldas) y suma el contraluz con la normal propia de la hoja. La pasada de sombras usa
`customDepthMaterial` con el mismo vértice y el atlas con prueba alfa.

**Racimos** (`clusters.ts`, b1-arboles). Una instancia por hoja de racimo, con la unión, la punta y
la normal en el marco de su nodo; `patchRig` agrega al vértice del material de las hojas un paso
que las lleva con `nodePos`/`nodeRot` (la pose de la textura), así que no cuestan CPU por cuadro. Se
abren con el reloj de las hojas (`uOpening`). Usan las uniformes de las hojas de su planta con una
sola capa (sin grosor) y un poco más de redondez de copa (`round` + 0,08). 30.500 hojas de racimo
en los cuatro árboles de `comparar.html` cuestan ~0,8 ms de GPU.

**Pasto** (`grass3d.ts`, `buildBlades(sk, from)`). Si `look.blades` existe, `plant3d.ts` arma las
ramas con `buildBlades` en vez de `buildTubes`: los mismos atributos y el mismo sombreador (de dos
caras), con anillos de tres vértices. Una cadena cuyo primer tramo tiene tono `from` o más es una
hoja de pasto: borde, nervio, borde, doblada en V, con la cara en el plano de su curva (una hoja
se dobla por su eje débil), girada al azar y torcida hacia la punta; su luz (`aAO`) sube de la base
a la punta y baja hacia el fondo de la mata. Las demás (la vara de una flor) van como medio tubo
vuelto hacia quien mira: con la cámara siempre de frente, la mitad de atrás no se ve.

**Las que caen.** `ctx.own(geom, part, variant)` registra cada hoja de una planta; en cada cuadro
`Renderer3D.fallingLeaves` busca la de cada hoja suelta (`FallingLeaves.geom`) y la agrega a la
malla de caídas de su planta, con su centro y orientación de la física, su color secándose y su
opacidad. Una hoja cuya planta ya se desarmó no se dibuja (pasa al volver a crecer con hojas en el
aire: raro y breve). La lámina de una que cae se flexiona con su vaivén (doblez y curva siguen a
`sin 2·fase`) y la que se seca en el suelo se ahueca: no es papel plano.

## 5. Registrar un dibujo nuevo

`registry.ts`. Un dibujo de planta dice qué plantas sabe dibujar y arma una parte por planta:

```ts
interface PlantDrawer {
  name: string;
  accepts(v: PlantView): boolean;
  build(v: PlantView, ctx: BuildContext3D): Part3D | null;
  exclusive?: boolean;              // el único para las plantas que acepta
}
interface Part3D {
  readonly object: Object3D;        // en coordenadas de página; se agrega a `root`
  update(v: PlantView, f: Frame3D): void;   // cada cuadro, antes de dibujar
  dispose(): void;
}
interface BuildContext3D {
  dpr: number; toSun: readonly number[]; anisotropy: number;
  bark(v: PlantView): Texture | null;        // la baldosa de corteza, cacheada
  own(g: LeafGeom, part: unknown, variant: number): void;
  look3D?: (v: PlantView) => Partial<LeafLook3D> | undefined;
}
registerPlantDrawer(d): () => void;          // devuelve cómo quitarlo
```

Reglas: los registrados después van primero; si uno es `exclusive`, es el único; si ninguno acepta,
**la planta entera se dibuja en 2D** en un lienzo encima del 3D (`stats().fallback` las cuenta).
Desde la tanda B ninguna especie de la librería va por ahí: `fallback` da 0 en todas las páginas.

`Frame3D` lleva además los sólidos del cuadro (`solids`, b4-volumenes), para un dibujo que tenga que
ceñirse a ellos (abajo).

Los dibujos registrados (`builtin.ts`):

| Dibujo | Acepta | Qué arma |
|---|---|---|
| `CactusMesh` (`bodies.ts`, armado puro en `body3d.ts`) | `v.look.body && v.sk.body`, exclusivo | Cada parte rígida (tallo, brazo, paleta, eslabón) una vez en reposo: sección en estrella `r(θ) = R·(1 − d·(1 − |cos(Nθ/2)|^q))` con oclusión en los valles, areolas, lana y pelo como esferas por instancias, espinas como cintas que miran a quien mira, flores en embudo. En cada cuadro solo gira con la cuerda de su eje y crece desde su base (`poseParts`, una textura de partes que lee el sombreador, `rigid.ts`) |
| `FleshyPart` (`succulent3d.ts`) | `isFleshy(v)`: hojas carnosas y no cuerpo | La hoja carnosa como malla por instancias: la silueta del genoma a lo largo, la cara de arriba casi plana y la quilla abajo, grosor `thick` × ancho (redonda desde 0,7: perla, cola de burro, Lithops). Pruina, punta roja, borde del jade, ventanas, bandas y manchas en el sombreador. Los tallos, la vara y las flores van con el dibujo de omisión, sin las hojas |
| El de omisión (`plant3d.ts`) | Todo lo demás | Ramas, hojas, flores, racimos y las caídas (§4) |

**Un dibujo que agranda la hoja más allá de sus sondas tiene que ceñirse** a los sólidos. La física
prueba cada hoja como una lámina recta; el agave le suma grosor y la curva del nervio, y una hoja
casi horizontal sobre una repisa entraba 11 px en ella con `penetration()` en 0. `fitFleshy` mide en
la CPU, contra `Frame3D.solids`, cuánto entrarían el grosor y la curva de cada hoja cercana a un
sólido y los achata hacia el plano probado lo justo (por bisección); las demás no cambian. Es el
ejemplo a seguir.

Para que una parte reciba y dé sombra: `castShadow`, `receiveShadow` y un `customDepthMaterial` con
el mismo vértice si el vértice se mueve en el sombreador.

**Maceteros.** Lo mismo con `registerPotDrawer({ name, accepts(pv), build(pv, palette, ctx) })` y
una `PotPart` (`object`, `update(pv, f)`, `dispose`). El de la librería (`PotMesh`, `potmesh.ts`, de
b4-volumenes) gira la silueta de 2D (`potProfile`: `geom.half` de la boca al fondo, el borde con
`rimH`/`rimOut`, el labio, la pared de adentro y la tierra) con `lathe` (6 lados el hexágono, 4 el
cajón y la bandeja, 40 lo demás), más el plato y las patas (`potBase`), los 22 canales del
acanalado en la geometría, y la red, el nudo y la borla de un macetero colgado. Se coloca con el eje
en (centro de `pv.box`, `pv.z`) y la boca en `pv.box.y`.

- **La piel es el dibujo del 2D**: `paintPotSkin` (`pot.ts`) es `paintPot` sin las franjas de luz ni
  la boca, proyectada de frente sobre el cuerpo (u, v son la x y la y del vértice en el dibujo). Así
  las 16 terminaciones salen idénticas a las del 2D y la luz la pone la escena.
- **La boca a la vista**: con la cámara de frente una boca horizontal se ve de canto. El macetero se
  deforma como el 2D lo dibuja, `y' = y + k·z·(1 − y/H)` (lo de adelante baja, lo de atrás sube, el
  fondo queda en su repisa), y la tierra se inclina 0,6 de eso para que nada de lo que nace en ella
  flote.
- **Brillo** de Blinn hacia la cámara (`potGloss`): esmaltes, cobre (del color de la piel) y algo la
  piedra. **El vidrio** es una cáscara aparte, transparente, sin escribir profundidad y sin sombra,
  con la tierra por capas adentro (`paintGlassInside`) y el labio de la abertura.

## 6. Luz, sombras y tarjetas que flotan

- **La luz** (`light.ts`, `sceneLight(palette)`): dos soles. El que sombrea, hacia `toSun` =
  (−0,50; −0,62; 0,60) normalizado (arriba a la izquierda y de costado), y el que da la sombra,
  hacia `toShadow` = (−0,30; −0,45; 0,84) (más de frente: la sombra de una copa a 300 px de la pared
  cae a ~190 px, no a 400). Con uno solo, o la copa sale plana o la sombra se va lejos
  (`referencias/render-3d.md` §1). En three hay un solo `DirectionalLight`, en `toShadow`, que trae
  su color ya multiplicado por el mapa de sombras; los materiales de las plantas y los maceteros
  calculan n·L con `SUN_DIR` (`materials.ts`), la uniforme compartida con `toSun`. **Un dibujo nuevo
  con un `MeshLambertMaterial` lo pasa por `withSun(material)`**: si no, lo sombrea el sol de la
  sombra y queda más plano que lo que crece en él. Más el hemisferio cielo/suelo, colores mezclados
  de Catppuccin. Lambert de three (salida = albedo/π · luz): sin copa que la tape, una hoja de
  frente al sol devuelve 1,9 veces su color de paleta en mocha y 1,6 en latte, una de frente a quien
  mira 1,3 y 1,2, una que mira al suelo 0,45 y 0,6; el lado de arriba a la izquierda de una esfera,
  3,3 y 2,3 veces el de abajo a la derecha. Dentro de la copa, el cielo y el sol que le llegan
  (`aMisc`, con `toSun`) bajan eso hasta la mitad. `irradiance()` hace la cuenta en la CPU. Sin tone
  mapping, salida sRGB.
- **Sombras**: un `DirectionalLight` con mapa de 2048² (`shadowMap` del jardín), PCF de radio 3.
  Su cámara se ciñe a la ventana (con 160 px de margen) y a lo más adelante de las plantas, de tamaño
  fijo por ventana y centrada en la grilla de texeles: no tiembla con el scroll.
- **La pared** es un plano en z = 0 con `ShadowMaterial` (opacidad 0,34 en mocha, 0,17 en latte;
  el color, el fondo oscurecido) que sigue a la cámara. `new Garden({ shadow })` la multiplica (y la
  de las tarjetas): 0,5 la mitad; 0 apaga la pasada de sombras (en `flota.html`, la GPU de 2,5 a 1,3 ms).
- **La sombra no cae sobre el contenido.** Cada sólido pegado a la pared (`data-solid`, cada letra
  de `data-letters`; no los maceteros) pone un rectángulo medio px delante de la pared que solo
  escribe profundidad (`maskQuads`, una malla para todos): ahí la pared no dibuja sombra. Un sólido
  es un prisma hasta quien mira y ninguna planta está delante de él; una sombra sobre su texto diría
  lo contrario. Lo que no es sólido (un párrafo sin `data-solid`) sí la recibe. **Ni bajo el sólido en
  que se apoya** (b3-guias): con el prisma hasta quien mira, una hoja caída puede quedar a 200 px de la
  pared sobre un suelo de 20, y su sombra caía 100 px bajo él, como una mancha. `shadowBelow` mira lo
  que se apoya en cada sólido (plantas por su raíz o su maceta, hojas caídas por su soporte) y cuánto
  bajaría su sombra; `maskQuads` agrega bajo ese sólido el paralelogramo que barre su borde de abajo
  en la dirección de la sombra. Es la sombra que el prisma le haría a esa franja. Lo que cuelga por
  debajo (las guías de un pothos) no cuenta: da su sombra donde cae.
- **Una tarjeta que flota** (`data-depth`) agrega dos planos: uno en su cara de atrás que solo
  escribe profundidad (`colorWrite: false`, `renderOrder −1`) y da sombra en la pared
  (`shadowSide: DoubleSide`, si no three dibuja la cara de atrás del plano y no se ve); lo que pasa
  por detrás pierde la prueba de profundidad y ahí se ve la tarjeta del DOM. Y uno en su cara de
  adelante (`Tracked.front`) que recibe la sombra de las plantas. Una hoja que cae y se echa sobre
  ella queda a lo sumo en esa cara (`FallingLeaves.land`): más adelante, su sombra caía sobre el texto
  de la tarjeta, y el prisma se lo taparía. De frente y sin perspectiva, cambiar su z no la mueve.
  Una hoja que cae choca con su lámina y no solo con su centro (`FallingLeaves.probes`: la base, la
  punta y lo más ancho de cada lado, y `penetration()` las mide): de canto, su punta asomaba 5 px
  por delante de una tarjeta, sobre su texto. En 2D, la que cae por el hueco de una tarjeta que
  flota se recorta con ella (antes se dibujaba encima).

## 7. Cómo se prueba

- **En node** (`test/render3d.test.ts`): todo lo que arma es puro y se prueba sin WebGL: la luz
  (una hoja de frente devuelve al menos su color), la pose en la textura, que cada tramo esté en
  una cadena, los anillos con su grosor y las caras hacia afuera, la doble reflexión, las
  variantes y que las celdas no se pisen, el sangrado, las instancias (rangos, tinte 1 en la
  variante, la orientación de la física, crecer y soltarse), el camino del sol por la copa, los
  maceteros cerrados con normales hacia afuera, la baldosa de corteza determinista y el registro
  (lo que nadie sabe dibujar cae al 2D; uno exclusivo deja fuera a los demás). Un dibujo nuevo trae
  lo mismo para lo suyo: una función pura que arma la malla y su prueba. Los de la tanda B:
  `racimos.test.ts` (b1), `hojas3d.test.ts` y `cuerpo-hoja.test.ts` (b2), `guias.test.ts` y
  `revision-b3.test.ts` (b3), `cuerpos3d.test.ts`, `macetas3d.test.ts` y `suculentas3d.test.ts` (b4),
  e `integracion3d.test.ts` (el reloj de las hojas y la hoja acorralada).
- **En el navegador, con la GPU real**: `agent-browser --session <s> --args
  "--use-gl=angle,--use-angle=metal,--enable-gpu,--ignore-gpu-blocklist" open URL` (sin eso no hay
  WebGL). Toda página acepta `?renderer=2d|3d`. Mirar en los dos temas (`set media dark|light`, o
  `?tema=latte` donde está). `comparar.html?especie=oak&tema=latte` pone el mismo árbol en 2D y 3D
  lado a lado; `flota.html`, la tarjeta que flota; `lab.html?especies=…&renderer=3d` cualquier
  especie.
- **Medir**: `stats()` (`frameMs` CPU, `gpuMs`, `drawCalls`, `fallback`) y `penetration()` en 0,
  quieta y con scroll. Presupuesto: bajo ~8 ms de CPU por cuadro en el M2 en la demo, el vivero, la
  landing y el gigante con scroll. La tabla de hoy está en `informes/2026-10-08-3d/integracion/
  integracion.md`, con los scripts que la sacan (`integracion/medir/medir.sh`, y `cpu.sh` para la
  CPU sin el costo de llamar a `penetration()` entre cuadros, que tarda de 1 a 30 ms y hace que el
  cuadro siguiente pague dos pasos de física).

## 8. Lo que todavía no está

- El viento en el sombreador (el aleteo lo hace la física, en la CPU) y la penumbra que crece con
  la distancia a la pared (PCSS, §9): la sombra es igual de suave a cualquier z.
- Perder el contexto WebGL no se recupera (el jardín deja de dibujar).
- `three` va dentro de `dist/plantas.js` (1.168 kB, 306 kB comprimido): la página publicada
  necesita un archivo solo. Para npm convendría dejarlo afuera (`external`) con una segunda salida.
- Los tubos gruesos pueden entrar en un sólido más de lo que la física ve (paso 3 de «Portar una
  especie»). b1 midió los anillos dibujados contra cada prisma (`b1-arboles/medir/anillos.js`) y da
  0 en el gigante, la demo, la landing y `flota.html`, pero la garantía no existe.
- **El doblado 3D cede lo mismo que el plano** (b4 había escrito ~0,6). La revisión final lo midió con la
  misma cadena por los dos caminos (recta, en arco, en zigzag, con ramitas, inclinada hacia quien
  mira, y la Schlumbergera aplanada): ceden lo mismo, ±1 % (`test/revision-final.test.ts`). La
  Schlumbergera conserva su `bend` 0,35: con su unión nueva, 0,22 la deja mecerse menos que el
  doble de un saguaro (`test/cactus.test.ts`).
- Las hojas de los racimos no responden al puntero ni caen (se mueven con su rama).
- Las espinas de la base de un cactus y las flores de la Schlumbergera pueden dibujarse 1 a 3 px
  sobre el sólido en que se apoyan (igual que en 2D): les falta ceñirse como `fitFleshy`.
- La compilación de los programas de sombras (`customDepthMaterial`) al armar de antemano (§2).

## 9. Flores

El motor de flores (f1-motor, 11-oct-2026; el detalle en `informes/2026-10-flores/f1-motor/informe.md`,
el porqué en `referencias/flores-morfologia.md`, `flores-especies.md` y `flores-render.md`). Una
flor ya no es una imagen sobre una instancia: es un **genoma de flor** (verticilos de piezas con su
**genoma de pétalo**), puesto en una **inflorescencia**, con su **tiempo** (botón, apertura, flor,
marchitez, caída), que el 3D arma pieza por pieza o, si se ve chica, como una tarjeta.

| Archivo | Qué |
|---|---|
| `flowers/petal.ts` | `PetalSpec`: silueta (`aspect`, `widest`, `claw`, `tip`, `notch`, `teeth`), cuerpo (`cup`, `curl`, `reflex`, `wave`, `thickness`), `finish`, `translucency`, `pigment` y el dibujo (`pattern`: uña, mancha basal, venas, borde, puntos con halo, rayas, punta) |
| `flowers/spec.ts` | `FlowerSpec` y `Whorl`; piezas de uso común (`sepals`, `stamens`, `pistil`) y `simpleFlower` (la flor de siempre) |
| `flowers/colors.ts` | `Hue` (un hex, o uno por paleta), `cat()` para recetas sobre Catppuccin entera, `PARTS` (sépalo, polen, discos, blanco de pétalo, marchito) |
| `flowers/geometry.ts` | La forma de cada pieza en TS (la misma cuenta que el sombreador): `layoutFlower`, `pieceNow`, `piecePoint`, `headReach`, `facingAxis` |
| `flowers/phenology.ts` | El reloj y las etapas (`flowerStage`), en TS y en GLSL |
| `flowers/inflorescence.ts` | `growInflorescence` (solitaria, racimo, espiga, umbela, corimbo, panícula, bola), `placeBloom`, `scape` (una vara), `unitReach` |
| `flowers/catalog.ts` | Los genomas del motor: amapola, campanula, margarita, dedalera, cerezo, orquídea, espata, las cinco del prado |
| `flowers/paint.ts`, `flowers/cards2d.ts` | El dibujo en lienzo: cada pieza en su celda, el disco de Vogel, la tarjeta (la flor proyectada desde una inclinación); y las flores en el 2D |
| `flowers/probes.ts` | Las piezas en este cuadro, para `penetration().flowers` |
| `species/blooms.ts` | `flowering()`: cómo se declara una especie de flor; `cycling()` (el genoma que vuelve a empezar); las cuatro de prueba del motor, que ya no se exportan (salen de `garden.ts` y `wild.ts`) |
| `flowers/garden.ts`, `species/garden.ts` | Las 17 de jardín y de florista: genomas con variedades y especies (f2-jardin) |
| `flowers/wild.ts`, `species/wild.ts` | Las silvestres, las chilenas, el copihue y `wildMeadow()` (f3-silvestres) |
| `render3d/flowers3d.ts`, `render3d/petalmat.ts` | El plan (genoma, eje, malla o tarjeta), el atlas, las instancias y el material |

### Cómo se declara una especie de flor

Casi siempre es un genoma y un llamado a `flowering()`:

```ts
import { flowering, sepals, stamens, cat, PARTS, type FlowerSpec } from "plantas";

const TULIP: FlowerSpec = {
  name: "tulipán", face: "up", open: 0.12, last: 0.5, wilt: 0.15, fate: "wither",
  whorls: [
    // dos verticilos de tres tépalos; el de adentro girado 60° (el giro por omisión es media pieza)
    { organ: "tepal", count: 3, color: cat((c) => c.red), length: 1, radius: 0.1, angle: [0.1, 0.45, 0.4],
      petal: { aspect: 0.62, widest: 0.6, claw: 0.4, tip: 0.3, cup: 0.9, curl: 0.25, finish: "satin", pigment: 0.6,
        pattern: { eye: PARTS.discDark, eyeTo: 0.15 } } },
    { organ: "tepal", count: 3, color: cat((c) => c.red), length: 0.95, radius: 0.08, angle: [0.08, 0.38, 0.4], petal: { /* … */ aspect: 0.6 } },
    stamens(6, { anther: PARTS.anther }),
  ],
};
export const tulip = (o = {}) => flowering({ flower: TULIP, stems: [1, 3], height: 110, size: 16, leaf: "lanceolate", basal: 3, ...o });
```

- **El tamaño** (`size`) es el largo de la pieza mayor en px; todo largo del genoma va en fracción de él.
- **Los ángulos** son con el eje de la flor: 0 a lo largo del eje, π/2 abierto en plano, más de π/2
  echado atrás. `angle: [botón, abierta, lo que agrega marchita]`. La curva (`curl`) se suma a lo
  largo; el reflejo (`reflex`), en la punta y solo al abrir.
- **Soldadas** (`fuse` de 0 a 1): hasta esa fracción del largo, las piezas del verticilo cierran un
  tubo (el ancho pasa a ser un ángulo alrededor del eje: cada pieza cubre su sector); de ahí sale el
  lóbulo libre. Campana: `fuse` 0,7 con un ángulo chico y curva hacia afuera; tubo: 0,85. Una pieza
  sola con `fuse: 1` da la vuelta entera: un disco (`organ: "disc"`, con `angle` cerca de π/2 y
  curva, un domo), un espádice (ángulo 0, reflejo negativo: la punta cierra), una cápsula.
- **Compuestas**: lígulas con `spiral: true` (filotaxis de 137,5°) insertas en el borde del disco
  (`radius`) y un disco `organ: "disc"` con `color` (las flores abiertas) y `back` (las cerradas):
  abren de afuera hacia adentro mientras la flor dura. **Dobles**: `spiral` con `rows` (las de adentro
  más chicas y erguidas). **Zigomorfas**: `zygo` por pieza desde la de arriba (largo, ángulo, color).
- **Hacia dónde mira** (`face`): `stalk` (su pedicelo, algo hacia quien mira), `up`, `out`, `down`
  (cuelga; `droop` dice cuánto hacia abajo y no hacia afuera), `viewer`, `sun` (al sol de la página).
  Una especie puede dar el eje de cada flor (`placeBloom(…, axis)` o `b.bloom(…, axis)`).
- **El tiempo**, en el reloj de flores de la planta (`PlantView.bloom`: el de las hojas mientras
  crece, de 0 a 1,12): cada flor nace como botón (`birth`), abre en `open` durante `spec.open`, dura
  `last` y se marchita en `wilt`; `fate` dice cómo termina (`drop` suelta los pétalos, `wither` se
  seca pegada, `curl` se enrolla; un verticilo puede tener el suyo: los sépalos de la amapola, `open`,
  caen al abrir). Una flor que abre después de 1,12 queda en botón al terminar de crecer (las de
  arriba de un racimo). `budNod` cuelga el botón de un gancho del pedicelo que se endereza al abrir.
  Con `bloomSpeed` en la especie el reloj sigue después de crecer y cada flor vuelve a empezar
  (`period`).
- **La inflorescencia** (`InflorescenceSpec`): tipo, cuántas, largo del eje, pedicelo, ángulo y
  tamaño abajo y arriba (interpolados), `divergence`, `secund` (todas hacia un lado: el que mira a
  quien mira), `order` (`up`, `down`, `out`, `random`) y `span` (cuánto reloj entre la primera y la
  última en abrir), `sterileTip`, `branches` (panícula), `cap` (umbela), `rise` (el eje se endereza).
- **Una especie que no es una mata** (un árbol con flores, una enredadera, una roseta con varas):
  pone sus genomas en `look.blooms` y llama a `b.bloom(node, genome, size, birth, open, reach, axis?)`
  o, para una inflorescencia entera, a `growInflorescence(b, cx, top, dir, I, target, rng)`. `reach`
  es `unitReach(spec) * size`: la esfera de la cabeza que la física deja libre (`setClearance`).
- **La mata** (`FloweringOptions`): `stems` (varas, o un rango), `height` (hasta la
  inflorescencia), `size`, `lean`; el cabeceo por peso con `sag` (cuánto cede la vara), `load`
  (cuánto pesa la cabeza, en pesos de la vara; por omisión crece con el área de la flor) y `lift`
  (cuánto vuelve la punta hacia la luz): un girasol es `load` alto y `lift` bajo. Las hojas, con
  `leaf` (un `LeafSpec` o un nombre de `LEAVES`: `elliptic`, `ovate`, `obovate`, `lanceolate`,
  `cordate`, `orbicular`, `serrate`, `willow`, `pinna`, `strap`, `needle`… no hay `linear`: para una
  hoja angosta, `strap` o `willow`), `basal` (roseta) y `stemLeaves` con `stemLeafSize`. Una
  variedad de color es el mismo genoma con otro `color` en sus verticilos
  (`{ ...TULIP, whorls: TULIP.whorls.map(…) }`); en mocha cuidar que no salga rosado lo que es
  rojo (la paleta no tiene rojo oscuro), ni crema lo que es amarillo (el amarillo de mocha es pastel:
  llevarlo hacia un dorado, como `GOLD` en `flowers/garden.ts`).
- **El orden de apertura** sale de la posición: 0 es abajo en un eje (racimo, espiga, panícula,
  corimbo: lo de abajo es también lo de afuera del techo) y el borde en una umbela; `order: "up"` u
  `"out"` abren eso primero, `"down"` al revés. Los botones aparecen con su tramo del eje (el ápice
  los arma mientras se alarga) y abren cuando les toca. Lo prueba `flores-revision.test.ts`. En un
  corimbo las dos primeras cabezas salen a uno y otro lado de quien mira (con la cámara de frente,
  una que apunta a la cámara tapa a la de atrás: un cosmos se veía como un ramo apretado).
- **La flor de siempre** (`b.flower(node, size, petals, tone, birth)`) sigue andando: el motor la
  traduce a `simpleFlower(petals, look.flowers[tone], look.pollen)`, que abre rápido y no se marchita.

- **Las de jardín** (f2-jardin: `flowers/garden.ts`, `species/garden.ts`). Una especie con variedades
  es `gardenSpecies({ flower: { roja: GENOMA, blanca: … }, base: { …opciones de flowering() }, per, leaves })`:
  devuelve una función que acepta `variety` y `scale` (todo más grande, para mirarla de cerca) y trae
  `.varieties`. Una variedad de color sale de `recolor(genoma, nombre, (verticilo) => cambios)`.
  Opciones que agregó la pista: `basalLean` en la mata (hojas basales erguidas: iris, tulipán) y `crowd`
  en la inflorescencia (el ápice apretado de un racimo: dedalera, lupino). La mata nace tan lejos de la
  pared como pide su cabeza (si no, `placeBloom` la achica). Las 17 se ven en `demo/jardin.html`.

### Cómo se dibuja

| Qué | Cómo |
|---|---|
| Una malla por planta | `FlowerMesh` (dentro de `PlantMesh`): una instancia por pieza, por gancho y por tarjeta, sobre un cuadro de 8 × 4 tramos en dos capas (el grosor, nunca cero); 1 × 1 si la planta es solo tarjetas (un prado). Dos llamadas de dibujo (con la sombra) |
| Nada por cuadro | Las instancias son fijas en el marco de su nodo; el vértice lee la pose (`nodePos`, `nodeRot`, la textura de las ramas) y el reloj (`uClock`). Arma el meridiano en 8 pasos, la soldadura, la taza, las ondas (crecen con la apertura: Liang y Mahadevan 2011), la normal de las derivadas, y gira el botón por su gancho |
| Atributos | `aRig` (nodo, nacimiento, largo del gancho), `aAxis`, `aRho`, `aBase` (r0, h0, largo, medio ancho), `aBend` (ángulos y curva), `aBody` (reflejo, taza, ondas, piezas del tubo + soldadura), `aTime`, `aTime2` (período, destino + curva del botón, cabeceo, largo en botón), `aCellF`, `aCellB`, `aLook` (translucidez, acabado, pigmento, tipo: 0 pieza, 1 disco, 2 tarjeta, 3 gancho), `aMisc`. Lo empacado se prueba contra lo que desempaca el sombreador (`flores3d.test.ts`) |
| El atlas | Por planta: cada verticilo de cada genoma en su celda, de adentro y de afuera (el envés sale del pigmento, A^((1−s)/s), si el verticilo no da `back`); el disco de frente en filotaxis de Vogel, abierto y cerrado; las tarjetas de 64² |
| La luz | Lambert con el sol de las plantas (`SUN_DIR`), envolvente; contraluz con el color que cruza el pigmento (A^(1/2s)); la taza que se enciende por dentro; acabados: terciopelo (lóbulo de Charlie), satín y cera (reflejo ancho), espejo (Schlick), papel (arrugas en relieve), polvo; el adentro de un tubo más oscuro hacia el fondo; la marchitez hacia `PARTS.wilted` |
| Nivel de detalle | Al crecer, por el tamaño en pantalla (la cámara es ortográfica: no cambia con la distancia): una cabeza de `MESH_MIN_PX` = 28 px de dispositivo o más va pieza por pieza; menos, una tarjeta: la flor pintada desde la inclinación más cercana a la suya (0°, 45°, 90°, 135°, 180°), abierta y en botón, girada en la imagen hacia donde apunta su eje. `spec.lod` lo fuerza |
| 2D | Las flores con genoma se estampan con su tarjeta (`cards2d.ts`), con el mismo tiempo; las de siempre y la tinta, como antes |
| Contra el DOM | La cabeza es una esfera de radio `reach` alrededor de su nodo que la física deja libre; `penetration().flowers` mide las piezas de las flores cercanas a un sólido (en botón colgante, su nodo). Las piezas no salen de esa esfera (la prueban `flores.test.ts` y `flores3d.test.ts`) |

### Las silvestres, las chilenas y los prados (f3-silvestres)

`flowers/wild.ts` (genomas y variedades) y `species/wild.ts` (las especies): amapola, margarita,
diente de león, campanula, aciano, trébol, copihue, alstroemeria, añañuca, capachito, chagual,
azulillo, y `wildMeadow({ mix: "wild" | "chilean" | [...] })`. Cada una acepta `variety` y `scale` y
trae `.varieties` (`wildSpecies`, la misma forma que `gardenSpecies` de f2). Se ven en
`demo/silvestres.html` (`?especie=`, `&vista=cerca|macizo|etapas|prado`). Lo que agregó la pista:

- **Varias cabezas en una mata** (`flowering({ alternates: [{ flower, share, height, open }] })`):
  cada vara lleva, con probabilidad `share`, otro genoma (otro índice de `look.blooms`) en una vara
  `height` veces más alta. El diente de león pone así sus relojes entre las flores.
- **Una cabezuela como un objeto**: cuando las flores miden 2–4 px (el trébol), la cabezuela es un
  genoma cuyas piezas son las florecitas, nacidas en la superficie de una bola (radio y altura de
  cada vuelta) y con su propio destino: solo la vuelta de abajo se marchita.
- **Una esfera de piezas** (el reloj del diente de león): vueltas de piezas finas a ángulos de 0,1 a
  2,85 rad del eje, con `fate: "drop"`: al final se van. **Una bolsa** (el capachito): una pieza
  soldada (`fuse: 1`) con ángulo π/2 y `curl: −π` es una bola cerrada.
- **La marchitez colorea solo lo que tiene destino** (`petalmat.ts`): lo que queda (`never`: el
  disco, la cápsula, los sépalos, las florecitas de arriba del trébol) no se pone pardo, igual que
  en el 2D.
- `InflorescenceSpec.branchTip`: la punta de cada rama de una panícula sin flores (el chagual).
- `vine({ flower, flowerSize })`: una enredadera que florece con un genoma; cada flor cuelga de un
  pedicelo que sale del borde hacia afuera, abajo y hacia quien mira (el copihue). Sin genoma, la
  flor de siempre. El pedicelo va en tres tramos: **la física solo choca los nodos a tres tramos o
  más de uno fijo** (`BendModel`, `depth > 2`), y una flor colgada de un tramo de un borde clavado
  se mece dentro del sólido (la revisión midió 32 px con viento). Vale para toda especie que ponga
  una flor cerca de un nodo fijo.
- `PetalPattern.outside`: los puntos también en el envés. En una pieza que se cierra en bola (la
  bolsa del capachito) lo que se ve es el envés: ahí van su `back` del color de la flor y los puntos.
- `meadow.ts` exporta `eachAlongEdge`, `bandOf` y `stalk` para los prados.

### En las páginas (integración de las flores)

- **El vivero** (`demo/index.html#vivero`) tiene la familia «flores»: cada especie es una entrada con
  `escala: ["scale"]` (la mata entera se escala con `scale`, no con `height`), su `mini` (la escala en la
  celda del catálogo, para que quepa) y sus variedades, que salen de `.varieties` de la especie: no hay
  lista aparte que mantener. Una especie nueva con `variety` y `.varieties` aparece con sus botones de
  variedad sin tocar nada más que su entrada en `PLANTAS` (y su nombre en `VARIEDADES`, si no está).
- **La demo** tiene una sección de flores (un macizo y un prado chileno con una tarjeta que se arrastra
  encima) y la landing una de flores en maceta; el prado de «Estira el borde» y el de la franja de la
  landing son `wildMeadow` con `bloomSpeed`.
- **`bloomSpeed` en un prado**: `wildMeadow` no les daba `period` a sus genomas, y el prado se
  marchitaba entero después de crecer. Ahora usa `cycling()` como `flowering()` (lo prueba
  `integracion.test.ts`).
- **Una sola forma de declarar una especie con variedades**: `gardenSpecies`/`scaleFlowering` (f2) y
  `wildSpecies`/`scaleWild` (f3) eran el mismo código, igual que `recolor` y `repaint`. Quedan los de f2;
  los de f3 son alias (se siguen exportando). Las 239 combinaciones de especie, variedad y escala (1 y 2)
  dan el mismo esqueleto y el mismo aspecto antes y después (una huella sha1 de cada una).
- **Una enredadera con flores sobre algo que se mueve rápido**: las hojas del copihue entraron hasta
  19 px en su propia tarjeta mientras se arrastraba (0 quieta). Es la física de la enredadera (§3), no el
  motor de flores; la demo lo evita con la tarjeta fija.

### Lo que falta (para las pistas de especies y la integración)

- Las tarjetas se iluminan con una normal de domo, no con una normal horneada (flores-render.md §7).
- Un pétalo que cae se desvanece en su lugar: todavía no pasa a las hojas que caen.
- No hay nutación ni cierre de noche, ni color que vira con la edad (la hortensia, el lupino) más
  allá de la marchitez; ni girasoles que sigan al sol en el tiempo (`face: "sun"` es fijo).
- El racimo pone una flor por nodo: una espiga de lavanda de 100 flores son 100 nodos (aguanta, pero
  la física paga: en el macizo de la demo la lavanda tiene 685 nodos, la que más). Para inflorescencias
  de flores de 1 a 3 px, mejor la tarjeta de la inflorescencia entera (flores-especies.md §5.6).
- De la revisión final: un árbol con `blossoms` y genoma (el cerezo) florece en corimbos de 2 a 5
  flores en su pedicelo, pero con la copa entera de hojas adultas no se ve en flor: falta una fase
  (flor antes que hoja, la hoja joven y bronceada). El anthurium de flor no está; los cactus siguen
  con sus flores de `body3d.ts`. Las hojas de la vara (`flowering()`) nacen detrás del ápice, con su
  nudo, para que la vara no suba pelada.
- De las pistas de especies: la boca de dragón se ve abierta; el capachito es una bola con capucha;
  la rosa, la dalia y la peonía con folíolos sueltos, la cala sin hoja sagitada; el trébol y el diente
  de león del prado con hojas de pasto; en 2D, los estambres y el pistilo de las flores grandes como
  cuadros claros (`flowers/paint.ts`).
