# Render 3D: vegetación creíble en tiempo real con three.js

Para la tanda A del paso a 3D (`informes/2026-10-08-3d/encargo.md`, «Las tandas», punto 1): cómo
se dibuja follaje que se lea como masa, con luz de la paleta, en un lienzo transparente sobre el
DOM. Lo de three.js se verificó en el código instalado (`node_modules/three` 0.186.1; las rutas
`src/…` son de ahí); lo que no tiene fuente dice **derivación** (cuenta mía) u **observación**.
Convenciones: y hacia arriba (y = −y_página), z hacia quien mira, cámara ortográfica hacia −z, así
que V = (0, 0, 1) en todo punto; L es el vector unitario *hacia* el sol. **Lo que cambia:** hoy la
luz va pintada en cada hoja (`leaves/draw.ts` aclara la mitad de arriba), en la corteza y en los
cactus; en 3D la pone el sombreado, así que atlas y corteza tienen que ser **albedo**.

## 1. Escena, color y luz desde la paleta

- **Lienzo.** `new WebGLRenderer({ alpha: true, antialias: true })` (el MSAA lo pide el alfa a
  cobertura, §5); `premultipliedAlpha` ya es `true` (`WebGLRenderer.js` l. 77–79), `setClearColor(0,
  0)`, DPR ≤ 2. Lo transparente mezcla el alfa con `ONE, ONE_MINUS_SRC_ALPHA` (`webgl/WebGLState.js`
  l. 675): el búfer queda premultiplicado, como lo compone el navegador.
- **Color.** `ColorManagement.enabled`, salida `SRGBColorSpace` y `NoToneMapping` son lo de
  omisión (`math/ColorManagement.js` l. 21; `WebGLRenderer.js` l. 277, 312): un hex de Catppuccin
  sale idéntico en un material sin luz. Nada de tone mapping, corre la paleta. Atlas y corteza con
  `colorSpace = SRGBColorSpace`. La luz se calcula en lineal: N·L = 0,5 no es medio tono en sRGB.
- **Cuánta luz da cuánto color.** Lambert: salida = albedo·(Σ Iₖ·cₖ·max(N·L, 0)·sombra + E)/π
  (`BRDF_Lambert`, `ShaderChunk/common.glsl.js` l. 103; `lights_lambert_pars_fragment.glsl.js`
  l. 11–16), con el hemisferio E = mix(suelo, cielo, 0,5·N·arriba + 0,5)·I
  (`lights_pars_begin.glsl.js` l. 222–227), la misma cuenta que Crysis (GPU Gems 3, cap. 16,
  https://developer.nvidia.com/gpugems/gpugems3/part-iii-rendering/chapter-16-vegetation-procedural-animation-and-shading-crysis).
  **Derivación:** para que una hoja de frente al sol salga con el color de la paleta, la luz debe
  sumar ≈ π. Con L = normalize(−0,30; 0,45; 0,84), sol 2,4 y hemisferio 1,6 (cielo blanco, suelo a
  la mitad): 2,4·0,84 + 1,6·0,75 ≈ 1,02π; la misma hoja en sombra y con oclusión 0,5 queda en 0,19
  lineal (≈ 0,47 en sRGB). Colores: sol = mix(blanco, rosewater o peach, 0,1–0,2), cielo =
  mix(blanco, sky, 0,2–0,3), suelo = mix(base de la página, verde, 0,2). Punto de partida, no resultado.
- **Luz envolvente.** Half-Lambert, (0,5·N·L + 0,5)², «to pull the light all the way around» (Valve,
  SIGGRAPH 2006, https://advances.realtimerendering.com/s2006/Mitchell-ShadingInValvesSourceEngine.pdf),
  a medias con Lambert si las hojas de canto quedan duras; en pleno se pierde el lado oscuro.
- **El fondo más apagado.** `new Fog(colorDePágina, near, far)` sirve con la ortográfica (`vFogDepth =
  −mvPosition.z`, `fog_vertex.glsl.js` l. 4): con la cámara en z_c, near = z_c − z_frente y far ≈ z_c +
  2·profundidad de copa, 20–35 % en lo de atrás (derivación). En `ShadowMaterial`, `fog: false`.
- **Sol de sombreado y sol de sombra.** La sombra en la pared de un punto a profundidad z se corre
  −z·(Lx/Lz, Ly/Lz): con L = (−0,45; 0,65; 0,60), que modela bien, un punto a 40 px cae 30 px a la
  derecha y 43 abajo; con (−0,30; 0,45; 0,84), 14 y 21. Si una dirección no sirve para las dos,
  una `DirectionalLight` con `intensity = 0` y `castShadow` da la sombra de la pared: `getShadowMask()`
  multiplica las de todas las direccionales sin mirar su intensidad (`shadowmask_pars_fragment.glsl.js`
  l. 25–33). Cuesta una pasada más (derivación).

## 2. El follaje como masa: normales esféricas

Con la normal de cada hoja la copa es confeti; los motores la mezclan con la de una forma envolvente.

- **EZ-Tree** (three.js, https://github.com/dgreenheck/ez-tree, `src/lib/tree.js`, commit dcf309b):
  con `roundedNormals` (por omisión) cada vértice lleva `normalize(n + v_i − origin)`, «a nice
  rounded shape while maintaining the canopy shape», y el fragmento se salta `normal *=
  faceDirection`: si no, el envés invierte la normal redondeada y la copa se raja.
- **SpeedTree** (https://docs.unity3d.com/speedtree-modeler/manual/leaf-generator-properties.html):
  «Global» y «Local Smoothing» interpolan entre normales suavizadas en todo el modelo, localmente y
  por nodo; «Puffiness» «sphere-izes normals around the pivot point»; ajustes de «Tiny» a «Huge».
- **Blender**, Normal Edit radial: las normales «radiate from the given center point, as if they
  were emitted from an ellipsoid surface», para «low-poly tree foliage»; «Max Angle» pone tope al
  giro para no invertir caras (https://docs.blender.org/manual/en/latest/modeling/modifiers/normals/normal_edit.html).
- **Horizon Zero Dawn** (HZD; G. Sanders, GDC 2018, https://www.youtube.com/watch?v=wavnKZNSYqU, min. ~31):
  normales de una isosuperficie que envuelve la copa, transferidas a los vértices, y el valor
  absoluto de su z de vista, «to ensure we never render normals facing away from our camera».
- **Ghost of Tsushima** (E. Wohllaib, GDC 2021, https://www.youtube.com/watch?v=Ibe1JBF5i5Y): inclinan
  hacia afuera la normal de cada hoja de pasto, más barato que sumar vértices; lejos la llevan
  hacia la normal de la mata y bajan el brillo, porque el pasto terminaba «glittering».

**Receta** (derivación). Al crecer, cada planta da el centro c y los semiejes R de su copa (el
volumen de atractores del árbol, la caja de hojas en las demás). En el fragmento de la hoja:

```glsl
vec3 nShape = normalize((wPos - uCrownC) / (uCrownR * uCrownR)); // gradiente del elipsoide
vec3 n = normalize(mix(nLeaf, nShape, uRound) + vec3(0.0, uUp, 0.0)); // nLeaf ya volteada
if (dot(n, nLeaf) < cos(uMaxAngle)) n = normalize(nLeaf + n);         // tope, como Blender
n.z = max(n.z, 0.0);                                                   // HZD: nunca de espaldas
```

El gradiente (x/a², y/b², z/c²) y no p − c: en un ciprés columnar o una copa chata manda el
elipsoide. De partida: `uRound` 0,6–0,75 en árboles y arbustos, 0,3–0,45 en matas de hoja grande
(Monstera, banano: ahí se lee cada hoja), 0 en cactus y suculentas; `uUp` 0,15; tope 70°. Con
hojas de menos de ~6 px en pantalla, `uRound` hacia 0,9, como Ghost of Tsushima.

## 3. El interior de la copa: oclusión y el lado del sol

- **Reeves y Blau, SIGGRAPH 1985** (https://doi.org/10.1145/325334.325250): en sus árboles de
  partículas el ambiente decrece exponencialmente con la profundidad dentro del árbol y la difusa
  depende de cuánto árbol hay hacia la luz. Oscurecer por profundidad, no por oclusión exacta.
- Crysis y HZD guardan la oclusión en el alfa del color de vértice. SpeedTree la remapea,
  AO' = ((AO + Brightness − 0,5)·Contrast + 0,5)·(Max − Min) + Min, con Min de piso
  (https://docs.unity3d.com/speedtree-modeler/manual/light-object-reference.html).

**Receta** (derivación): en la CPU, una vez al crecer, por hoja y como atributo de instancia. Una
grilla de densidad de 16³–24³ celdas sobre la caja de la copa, donde cada hoja suma su área; por
hoja, dos marchas con transmitancia T = exp(−σ·Σρ·Δs): hacia arriba (`ao`, multiplica el ambiente)
y hacia L (`sol`, multiplica la directa). El lado del sol queda claro y el interior oscuro aunque el
mapa de sombras sea grueso. σ tal que el centro de una copa densa quede en ~0,25 y la cáscara en
~0,9, y el remapeo con Min 0,3; las ramas, por vértice. Más barato: ao = exp(−k·(1 − |(p − c)/R|)),
k ≈ 1,5.

## 4. Translucidez

- **Crysis**: la cara de atrás con un Lambert «wrapped slightly» sobre −N·L, por una textura de grosor
  «relatively low-res, 128 × 128». **HZD**: translucidez por textura, difusión fija, refuerzo artístico.
- **Barré-Brisebois y Bouchard, GDC 2011** (https://colinbarrebrisebois.com/2011/03/07/gdc-2011-approximating-translucency-for-a-fast-cheap-and-convincing-subsurface-scattering-look/;
  fórmula en https://www.alanzucconi.com/2017/08/30/fast-subsurface-scattering-1/): I = saturate(V·−normalize(L + N·δ))^p·s.
- **Por qué esa no sirve aquí** (derivación): con V = (0, 0, 1) y el sol algo de frente (Lz > 0),
  V·(−L) = −Lz < 0 en toda la página: no se prende nunca. Lo que sí pasa es ver la cara de una hoja
  que el sol ilumina por detrás, N·L < 0 con N volteada hacia quien mira: el término de Crysis, que
  entra por `RE_Direct` ya sombreado (`lights_fragment_begin.glsl.js` l. 196–199):

```glsl
// onBeforeCompile de MeshLambertMaterial, después de #include <lights_lambert_pars_fragment>
uniform vec3 uTrans;  // color transmitido, lineal, por el grosor τ
void RE_Direct_Leaf(const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V,
                    const in vec3 Nc, const in LambertMaterial m, inout ReflectedLight r) {
  float nl = dot(N, L.direction);                  // vSun: transmitancia hacia el sol (§3)
  r.directDiffuse += L.color * vSun * BRDF_Lambert(m.diffuseColor) * saturate(nl);
  r.directDiffuse += L.color * vSun * BRDF_Lambert(uTrans) * saturate(-nl);
}
#undef RE_Direct
#define RE_Direct RE_Direct_Leaf
```

Color transmitido (observación de fotos a contraluz): más amarillo, `mix(lámina, yellow, 0,25)`; las
venas, más gruesas, oscuras sobre la lámina encendida (grosor en un canal del atlas). τ: 0,5–0,7 en
hojas finas (arce, banano, abedul), 0,3 en las de cuero (gomero), 0,1 en carnosas. `transmission`
de `MeshPhysicalMaterial` no sirve: es refracción, con otra pasada (`WebGLRenderer.js` l. 2002).

## 5. Atlas de hojas: mipmaps, prueba alfa y alfa a cobertura

- **El problema.** Con mipmaps normales una hoja con prueba alfa adelgaza y desaparece al achicarse.
  Castaño (The Witness, 2010, http://the-witness.net/news/2010/09/computing-alpha-mipmaps/):
  cobertura = Σ(aᵢ > A_r)/N en el nivel 0; en cada nivel, buscar el a_r que da esa cobertura y
  escalar el alfa por A_r/a_r (con alfa a cobertura, A_r cerca de 1). Horizon Zero Dawn hace lo
  mismo con un histograma y corte 0,5, y su pasada de sombras bajó casi 2 % del cuadro.
- **En el sombreador** (Ben Golus, https://bgolus.medium.com/anti-aliased-alpha-test-the-esoteric-alpha-to-coverage-8b177335ae4f):
  `a *= 1 + max(0, 0.5 * log2(max(dot(dx,dx), dot(dy,dy)))) * 0.25` (dx, dy: derivadas de uv·tamaño)
  y el borde a un píxel, `a = (a - cutoff) / max(fwidth(a), 1e-4) + 0.5`; sin MSAA cae a prueba alfa.
- **three.js.** `alphaToCoverage = true` ya afila con `smoothstep(alphaTest, alphaTest + fwidth(a),
  a)` (`alphatest_fragment.glsl.js`) y en la sombra usa `alphaTest = 0.5` (`WebGLShadowMap.js`
  l. 495). Ojo: con `alphaToCoverage` three no define `OPAQUE` (`WebGLPrograms.js` l. 264) y escribe
  ese alfa fraccionario sin mezclar en el lienzo transparente; con `premultipliedAlpha: true` en el
  material el borde compone bien (derivación, a medir). Mipmaps propios: `texture.mipmaps = [c0,
  c1, …]` apaga `generateMipmaps` (`WebGLTextures.js` l. 1326–1360): ahí va el Castaño en la CPU.
- **Borde oscuro.** Lo transparente queda negro y el bilineal lo arrastra al borde: sangrar el color
  hacia afuera, o subir con `premultiplyAlpha = true` y dividir por alfa en el sombreador (Castaño).
- **Atlas o arreglo.** Un atlas pide margen de 2^niveles px entre celdas. Un `DataArrayTexture`
  (TEXTURE_2D_ARRAY, `WebGLTextures.js` l. 904) no: una capa por variante, todas del mismo tamaño,
  con sombreador propio. Tamaño (derivación): un texel por píxel de dispositivo en el tamaño mayor;
  capas de 128² hasta ~60 px de hoja a DPR 2, de 256² hasta ~120; las grandes (banano, Monstera,
  las ~60 detalladas de la demo) aparte. Un 2048² RGBA8 con mipmaps ocupa ~21 MB. Y `anisotropy` al
  máximo: en el post de Castaño, un comentario la nota «a huge difference to alpha-tested transparencies».
- **Desvanecer** (rebrote): `alphaHash`, umbral por hash estable (Wyman y McGuire, I3D 2017,
  https://research.nvidia.com/labs/rtr/publication/wyman2017hashed); sin TAA, grano: solo transiciones cortas.

## 6. La hoja como malla: instancias, doblez y envés

- **Forma.** SpeedTree deforma la hoja con «Fold: folds both sides of the leaf lengthwise along the
  y-axis», «Curl: curls the leaf around the mesh's x-axis» y «Twist»
  (https://docs.unity3d.com/speedtree-modeler/manual/leaf-mesh-generator-properties.html). Basta un
  cuadro de 2 × 4 segmentos (3 × 6 en las grandes), u ∈ [−0,5; 0,5], v ∈ [0; 1].
- **Instancias.** Una `InstancedMesh` para todas las hojas del jardín, con `InstancedBufferAttribute`
  propios, como el ejemplo que orienta cada instancia con un cuaternión (https://github.com/mrdoob/three.js/blob/r186/examples/webgl_buffergeometry_instancing.html,
  l. 30–43). El sombreador las mueve: `frustumCulled = false` o `computeBoundingSphere()` con margen.

```glsl
// aNode: x = índice de nodo, yzw = anclaje en reposo; aRest: cuaternión de reposo;
// aShape: largo, ancho, doblez, curvatura (rad). pose, qrot, qmul en §7; flutter en §8.
vec4 P = pose(2 * int(aNode.x)), Q = pose(2 * int(aNode.x) + 1);
float s = sign(position.x), a = aShape.z, th = aShape.w * position.y;
float fx = position.x * aShape.y * cos(a), fz = abs(position.x) * aShape.y * sin(a);
vec2 arc = abs(aShape.w) < 1e-3 ? vec2(position.y * aShape.x, 0.0)
                                : vec2(sin(th), 1.0 - cos(th)) * aShape.x / aShape.w;
vec3 p = vec3(fx, arc.x - fz * sin(th), arc.y + fz * cos(th));       // doblez en V + curvatura
vec3 n = vec3(-s * sin(a), -cos(a) * sin(th), cos(a) * cos(th));     // su normal local
vec4 q = qmul(Q, qmul(aRest, flutter(aNode.x, uTime)));
vec3 world = P.xyz + qrot(Q, aNode.yzw) + qrot(q, p);   // y la normal, qrot(q, n)
```

- **Envés.** `side: DoubleSide`; `gl_FrontFacing` elige el color del haz o el del envés (`under`
  del genoma), y el volteo de la normal va antes de la mezcla esférica (§2).
- **Hojas chicas** (agujas, folíolos, menos de ~6 px): silueta por fórmula en el sombreador, sin
  atlas. **Las que caen**: otra `InstancedMesh` con `setMatrixAt` por cuadro (700 a lo más, 45 KB).
- **La sombra no ve el sombreador.** La pasada de sombra usa `customDepthMaterial` o un
  `MeshDepthMaterial` genérico (`WebGLShadowMap.js` l. 429–440): hace falta uno con el mismo vértice
  (pose, doblez, aleteo), `map` y `alphaTest`, o la sombra queda quieta y plana.

## 7. Ramas: tubos que siguen la pose

- **Cilindros generalizados**: Bloomenthal, SIGGRAPH 1985 (https://doi.org/10.1145/325165.325249):
  ramas de eje curvo, superficie libre en las horquetas, la corteza como mapa de relieve.
- **Marcos sin giro.** `Curve.computeFrenetFrames` de three es transporte paralelo (Hanson y Ma 1995,
  TR425, `extras/core/Curve.js` l. 340). Más exacta e igual de barata, la doble reflexión de Wang et al.
  (ACM TOG 27(1), 2008, tabla I, https://www.microsoft.com/en-us/research/wp-content/uploads/2016/12/Computation-of-rotation-minimizing-frames.pdf),
  error O(h⁴) contra O(h²). De (x0, r0, t0) a x1 con tangente t1:

```ts
const v1 = sub(x1, x0), c1 = dot(v1, v1);
const rL = sub(r0, mul(v1, 2 * dot(v1, r0) / c1)), tL = sub(t0, mul(v1, 2 * dot(v1, t0) / c1));
const v2 = sub(t1, tL), c2 = dot(v2, v2);
const r1 = c2 < 1e-12 ? rL : sub(rL, mul(v2, 2 * dot(v2, rL) / c2)), s1 = cross(t1, r1);
```

- **Anillos y UV.** Un anillo por nodo; lados (derivación): 3 bajo 1 px de radio, si no
  `clamp(round(2π·r·dpr/5), 4, 14)`. EZ-Tree fija las vueltas de textura por rama, «so tapered
  sections share a wrap count and don't twist the texture» (`tree.js` l. 759–767); v por largo de
  arco. La hija nace un radio de la madre hacia adentro y el collar de `bark.ts` tapa la unión.
- **La pose en una textura.** El skinning de three lee los huesos con `texelFetch` de
  `boneTexture` (`skinning_pars_vertex.glsl.js`) y `BatchedMesh` sus matrices igual. Pivot Painter 2
  de Unreal guarda pivote, eje e índice del padre por elemento en texturas y aplica primero la
  rotación de los padres (https://dev.epicgames.com/documentation/unreal-engine/pivot-painter-tool-2.0-in-unreal-engine).
  Para plantas (derivación): una `DataTexture` RGBA32F del jardín, dos texeles por nodo, (posición,
  escala de radio) y Q = `setFromUnitVectors(t_reposo, t_ahora)` (sin torsión). Cada vértice guarda
  su nodo y su desplazamiento en reposo; la malla se arma al crecer. Subida con `addUpdateRange`
  (`textures/Texture.js` l. 442): 9.000 nodos, 288 KB por cuadro.

```glsl
uniform highp sampler2D uPose;
vec4 pose(int i) { int w = textureSize(uPose, 0).x; return texelFetch(uPose, ivec2(i % w, i / w), 0); }
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec4 qmul(vec4 a, vec4 b) {
  return vec4(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz)); }
// rama: transformed = P.xyz + qrot(Q, aOffset * P.w); objectNormal = qrot(Q, normal);
```

- **Corteza.** `render/bark.ts` pintada en una baldosa por especie, solo albedo, y su luminancia como
  `bumpMap` (`MeshLambertMaterial` l. 158): con luz de lado la fisura se lee sin pintarla.

## 8. Viento en el sombreador

Las ramas se doblan en la CPU y llegan por la pose; el sombreador agrega el aleteo y el temblor de
las ramitas. HZD usa tres escalas: árbol por altura, ramas por distancia al tronco, hojas por
distancia a la rama con un índice de fase. Crysis, con R = rigidez del borde, G = fase, B = rigidez:

```glsl
vec4 SmoothTriangleWave(vec4 x) { x = abs(fract(x + 0.5) * 2.0 - 1.0); return x * x * (3.0 - 2.0 * x); }
vec4 w = SmoothTriangleWave((fract((uTime + vec2(vtxPhase, branchPhase)).xxyy
         * vec4(1.975, 0.793, 0.375, 0.193)) * 2.0 - 1.0) * uSpeed * uDetailFreq);
vec2 sum = w.xz + w.yw; // x: aleteo del borde (por la normal), y: la rama sube y baja
```

Ghost of Tsushima: sinusoide con fase de un hash por hoja y de la posición a lo largo, sobre
Perlin 2D que corre con el viento. EZ-Tree: 0,5·sin(ωt + φ) + 0,3·sin(2ωt + 1,3φ) + 0,2·sin(5ωt +
1,5φ), φ = 2π·simplex(p/70). En plantas, `flutter()` gira la hoja sobre su pecíolo con `LeafParams`
(0,5 rad, 9 rad/s, por `gain`) y el viento como uniforme; lo mismo en el `customDepthMaterial`.

## 9. Sombras sobre la página y tarjetas que flotan

- **Receptores.** `ShadowMaterial` escribe `vec4(color, opacity * (1.0 - getShadowMask()))`
  (`ShaderLib/shadow.glsl.js` l. 50): negro con alfa sobre el DOM. Un plano en z = 0 que sigue a la
  cámara y uno en la cara de delante de cada tarjeta que flota, sin `castShadow` ni `depthWrite`.
  Opacidad de partida (derivación): 0,12–0,18 en latte, 0,25–0,35 en mocha. **Tarjeta que tapa**:
  un plano en su cara de atrás con `colorWrite: false`, `depthWrite: true`, `renderOrder = −1`: lo
  que pasa por detrás pierde la prueba de profundidad y ahí se ve la tarjeta del DOM.
- **Filtro en r186.** `PCFSoftShadowMap` se quitó y cae a `PCFShadowMap` (`WebGLShadowMap.js`
  l. 99–102): 5 muestras en disco de Vogel giradas por píxel con ruido de gradiente intercalado, de
  radio `shadow.radius` texeles (`shadowmap_pars_fragment.glsl.js` l. 160–176). Con VSM todo receptor
  proyecta (`constants.js` l. 79).
- **Penumbra.** PCSS (Fernando, NVIDIA 2005, https://developer.download.nvidia.com/shaderlibrary/docs/shadow_PCSS.pdf):
  w = (d_receptor − d_bloqueador)·w_luz/d_bloqueador; con luz direccional, w ≈ Δz·tan(radio
  angular). El sol real (0,27°) da 0,3 px a 60 px de la pared, un filo; para «suaves y discretas»,
  8–12° (w ≈ 0,15–0,2·Δz), luz de ventana (derivación). El receptor es un plano de z conocida: basta
  un PCSS en el `ShadowMaterial` o el ejemplo de sombras de contacto (silueta desde la luz en 512²,
  oscura por profundidad y desenfocada, https://github.com/mrdoob/three.js/blob/r186/examples/webgl_shadow_contact.html).
- **Cámara de sombra.** Ventana más z_máx·|L_xy/L_z| de margen, near y far ceñidos a [0, z_frente];
  con scroll, mover luz y blanco redondeando a texel (`floor(min / unidadesPorTexel) * …`, igual con
  `max`) o el borde tiembla (https://learn.microsoft.com/en-us/windows/win32/dxtecharts/common-techniques-to-improve-shadow-depth-maps).
  2048 texeles sobre 1440 px son ~0,7 px por texel.

## 10. Rendimiento y medida

- **Llamadas por jardín, no por planta** (derivación): hojas, ramas, hojas que caen, cuerpos y
  maceteros en una `BatchedMesh` (varias geometrías, un material, recorte por objeto,
  `BatchedMesh.js` l. 211), tapas de tarjeta y receptores; la sombra repite las cuatro primeras.
- **Escala.** Ghost of Tsushima dibuja ~83.000 hojas de pasto de 15 vértices en 2,5 ms en PS4: las
  4.300 de la demo son poco; el costo está en la CPU y en el relleno de las hojas grandes. GPU:
  `TIME_ELAPSED_EXT` (https://registry.khronos.org/webgl/extensions/EXT_disjoint_timer_query_webgl2/).

## Qué tomar para plantas

Por prioridad; entre paréntesis, el archivo (`render3d/` es propuesta: la base fija los nombres).

1. **Escena y luz calibradas** (`render3d/scene.ts`, colores en `render/palette.ts`): alfa con MSAA, sRGB
   sin tone mapping, luces que sumen ≈ π, niebla de la página (§1). Primero: sin eso no hay comparación.
2. **Pose en textura** (`render3d/pose.ts`, desde `skeleton.ts` y `physics/bend.ts`): `DataTexture`
   global, dos texeles por nodo, `pose`, `qrot`, `qmul` compartidos (§7). Ramas y hojas la leen.
3. **Ramas** (`render3d/branches.ts`): doble reflexión, un anillo por nodo, vueltas de UV fijas por
   rama; corteza de `render/bark.ts` pintada a baldosa de albedo más `bumpMap`.
4. **Hojas instanciadas** (`render3d/leaves.ts`): una malla global, doblez y curvatura en el vértice,
   envés por `gl_FrontFacing`, `customDepthMaterial` con el mismo vértice (§6).
5. **Atlas de albedo** (`render3d/atlas.ts`; `leaves/draw.ts` gana un modo sin luz): mipmaps de
   cobertura, premultiplicado, `alphaToCoverage`, anisotropía; las grandes aparte (§5).
6. **Masa y profundidad** (`render3d/leaves.ts`; las especies emiten c y R de la copa): normales
   esféricas con tope y z ≥ 0 (§2); grilla de densidad a `ao` y `sol` por instancia (§3).
7. **Contraluz** (`render3d/leaves.ts`, τ por genoma en `leaves/spec.ts`): `RE_Direct_Leaf` (§4).
8. **Sombras** (`render3d/shadows.ts`): pared y tarjetas con `ShadowMaterial`, tapas de tarjeta,
   cámara ceñida y redondeada a texel, PCF; penumbra por z si la uniforme se ve de cartón (§9).
9. **Aleteo en la GPU** (`render3d/leaves.ts`; `physics/leaves.ts` deja de girar cada hoja): §8.
10. **Medir** (`stats()`): consulta de tiempo de GPU (§10).

No tomar: `transmission` de `MeshPhysicalMaterial` (§4), tone mapping, `PCFSoftShadowMap`, el
`SunLight` de los addons (sombras en cascada, para perspectiva) ni TSL o WebGPU: el encargo fija WebGL2.
