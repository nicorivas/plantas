# Arquitectura del 3D

Los contratos que usan las tandas que portan especies, cuerpos (cactus, suculentas) y maceteros
al renderizador 3D. Lo escribió el agente del renderizador (tanda A, punto 3); el detalle de
cómo se llegó a esto está en `informes/2026-10-08-3d/render/informe.md`, y el porqué de cada
técnica en `referencias/render-3d.md` (los § de abajo son de ahí).

Para empezar: `demo/comparar.html` (el mismo árbol en 2D y en 3D), `demo/flota.html` (una tarjeta
que flota con un árbol que pasa por detrás) y `src/render3d/`, que se lee en este orden:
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
}
```

En cada cuadro el renderizador: ajusta la luz si cambió la paleta, mueve la cámara, arma (la
primera vez) o actualiza las partes de cada planta, las macetas, las hojas que caen y las
tarjetas que flotan, ciñe la cámara de sombras y dibuja. Lo que nadie sabe dibujar en 3D va al
dibujo 2D en un lienzo encima (§5). Una parte que no se usa en 180 cuadros y no está en `keep`
se desarma (`dispose`): una planta que volvió a crecer deja su malla vieja. Una planta viva que
salió de la ventana se conserva (armarla de nuevo al volver con el scroll costaba un cuadro de
14 ms). Las plantas a menos de 200 px de la ventana también se dibujan: su sombra entra.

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
| `flowers` | `flower()` | Instancias en el mismo atlas (una celda por color), mirando hacia donde apunta su vara, llevada hacia quien mira; la corola es una taza (doblez 0,3 y curvatura 0,75), no un disco |
| `body` + `look.body` | Cactus | **No hay dibujo 3D todavía**: la planta entera va al 2D (§5) |
| `look.bark` | Árboles con corteza | La baldosa de corteza (`bark3d.ts`) y el ensanche del pie (`spec.flare`) |
| `look.leaf` (el genoma) | `leaves/spec.ts` | El atlas y el aspecto 3D de omisión (`leafLook3D`) |
| `look.blades` | Pasto, flores con pasto | Desde qué tono los tallos son hojas planas: cintas dobladas en V en vez de tubos (`grass3d.ts`, abajo) |

Portar una especie a 3D es, entonces, **darle profundidad a su esqueleto** (z por nodo y
orientación por hoja), no tocar el renderizador. La física ya trabaja en 3D (dos grados por
segmento) para lo que no está en un plano. Si su aspecto pide algo que el dibujo de omisión no
hace (un cuerpo, una hoja carnosa con grosor), se registra un dibujo (§5).

**El aspecto 3D de las hojas** (`LeafLook3D`, `leaves3d.ts`): `fold` (doblez en V por el nervio,
radianes por mitad), `curl` (giro total de la punta; negativo, cae), `translucency` (0,6 fina,
0,3 de cuero, 0,1 carnosa) y `round` (cuánto se mezcla su normal con la de la copa: 0,78 en una
copa, 0,3 en hojas grandes que se leen solas, 0 carnosas). `leafLook3D(spec, crowned, meanLength)`
da lo de omisión desde el genoma; quien usa la librería lo cambia por planta con
`new Garden({ look3D: (view) => ({ fold: 0.1 }) })`. Una tabla por genoma es de la tanda B (el
lugar natural es un campo opcional en `LeafSpec`, leído por `leafLook3D`).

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
   **El nacimiento de una hoja no pasa de 0,88**: los dos dibujos la abren en los 0,12 de
   crecimiento que siguen, y una nacida en 1 no se ve nunca (en `guias.html`, una de cada cinco
   hojas de la hiedra).
5. **Copa.** Si la especie es una masa (un arbusto, una mata densa), que llene `skeleton.crown`:
   de ahí salen las normales esféricas, el interior oscuro y el sol a través de la copa.
6. **Aspecto.** `LeafLook3D` (abajo): hoy sale de tres rasgos del genoma; la tabla por genoma es
   de la tanda B.
7. **Cuánta hoja.** El 3D solo se ve más real que el 2D cuando el follaje es una masa. Con poca
   hoja la luz no tiene qué modelar: el roble de `comparar.html` con `leafSize` 10 cubría el 30 %
   de la elipse de su copa y se veía igual que en 2D; con 18, el 48 %, y ahí se lee el lado del sol,
   el interior y la sombra (`informes/2026-10-08-3d/revision-base/revision.md`). Medir la cobertura
   con `medir/` del renderizador y mirarla de frente y de costado.
8. **Pruebas.** Las de `test/tres-d.test.ts` son el molde: la planta delante de la pared, con
   fondo, dentro de su volumen; nada dentro de un prisma; si pasa por detrás de una tarjeta que
   flota, más de N nodos detrás y 0 dentro.
9. **Mirar.** `lab.html?especie=…&renderer=3d` (y `&renderer=2d`, que tiene que seguir dibujando),
   `&lado=1` para verla de costado, `comparar.html?especie=…` en los dos temas, y `penetration()` en
   0 quieta y con scroll.

## 4. Lo que dibuja el 3D de omisión

Una planta son tres mallas (`PlantMesh`, `plant3d.ts`): ramas, hojas y flores (instancias) y
las hojas que cayeron de ella; cuatro llamadas de dibujo con la pasada de sombras (las caídas,
solo cuando hay). Todo lo que se arma es **puro** (arreglos, sin three.js) y se prueba en node;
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
Así nada deja de verse mientras se porta: hoy los cactus van por ahí.

Un cuerpo de cactus, en la tanda B, sería:

```ts
registerPlantDrawer({
  name: "cactus", exclusive: true,
  accepts: (v) => !!(v.look.body && v.sk.body),
  build: (v, ctx) => new CactusMesh(v, ctx),   // costillas en estrella por sección, areolas y espinas por instancias
});
```

con `CactusMesh` que lee la pose igual que las ramas (`POSE_GLSL`, `nodePos`, `nodeRot`) y arma su
malla en reposo con una función pura probada en node. Para que reciba y dé sombra:
`castShadow`, `receiveShadow` y un `customDepthMaterial` con el mismo vértice si el vértice se
mueve en el sombreador. Sus flores y frutos pueden ser otra parte (`exclusive: false`) o ir dentro.

**Maceteros.** Lo mismo con `registerPotDrawer({ name, accepts(pv), build(pv, palette, ctx) })` y
una `PotPart` (`object`, `update(pv, f)`, `dispose`). El de omisión (`builtin.ts`) gira la silueta
de 2D (`potProfile`: `geom.half` de la boca al fondo, el borde con `rimH`/`rimOut`, el labio, la
pared de adentro y la tierra hundida) con `lathe` (6 lados el hexágono, 4 el cajón y la bandeja,
40 lo demás), con color por vértice desde `potColors`, más el plato y las patas (`potBase`) y las
cuerdas de un macetero colgado. Se coloca con el eje en (centro de `pv.box`, `pv.z`) y la boca en
`pv.box.y`. Una terminación con dibujo (esmalte, motas, tablas, mimbre) es un `PotDrawer` que
acepta su `finish` y pinta una textura sobre las mismas uv.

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
  (un cactus cae al 2D; uno exclusivo deja fuera a los demás). Un dibujo nuevo trae lo mismo para
  lo suyo: una función pura que arma la malla y su prueba.
- **En el navegador, con la GPU real**: `agent-browser --session <s> --args
  "--use-gl=angle,--use-angle=metal,--enable-gpu,--ignore-gpu-blocklist" open URL` (sin eso no hay
  WebGL). Toda página acepta `?renderer=2d|3d`. Mirar en los dos temas (`set media dark|light`, o
  `?tema=latte` donde está). `comparar.html?especie=oak&tema=latte` pone el mismo árbol en 2D y 3D
  lado a lado; `flota.html`, la tarjeta que flota; `lab.html?especies=…&renderer=3d` cualquier
  especie.
- **Medir**: `stats()` (`frameMs` CPU, `gpuMs`, `drawCalls`, `fallback`) y `penetration()` en 0,
  quieta y con scroll. Presupuesto: bajo ~8 ms de CPU por cuadro en el M2 en la demo, el vivero, la
  landing y el gigante con scroll. El informe del renderizador tiene la tabla de hoy y el script
  que la saca.

## 8. Lo que todavía no está

- Cuerpos de cactus y suculentas carnosas con grosor (van al 2D o como hojas planas con luz).
- Terminaciones de maceteros (esmalte, motas, tablas): hoy el color plano de su terminación.
- Una tabla `LeafLook3D` por genoma; hoy sale de tres rasgos del genoma.
- El viento en el sombreador (el aleteo lo hace la física, en la CPU) y la penumbra que crece con
  la distancia a la pared (PCSS, §9): la sombra es igual de suave a cualquier z.
- Perder el contexto WebGL no se recupera (el jardín deja de dibujar).
- `three` va dentro de `dist/plantas.js` (1.040 kB, 266 kB comprimido): la página publicada
  necesita un archivo solo. Para npm convendría dejarlo afuera (`external`) con una segunda salida.
- **La masa del follaje, por especie.** Solo el roble se recalibró (`leafSize` 10 → 18) para que
  `comparar.html` muestre lo que el 3D hace con una copa llena. Los otros árboles con hojas chicas
  (abedul 8, quillay 8, peumo 9, haya 9) y `tree()` sin preset (`H/34`) siguen ralos: copas de
  confeti en las que la luz no tiene masa que modelar. Es de la pista de árboles.
- Los tubos gruesos pueden entrar en un sólido más de lo que la física ve (paso 3 de «Portar una
  especie»).
