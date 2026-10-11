# Render de flores: pétalos creíbles en tiempo real con three.js

Para la tanda de flores (`informes/2026-10-flores/encargo.md`, pista 1): cómo se dibuja una flor
que de cerca se lea como su especie y de lejos como prado, sin costo por cuadro. No repite
`render-3d.md` (luz, atlas con alfa a cobertura, contraluz, sombras, viento), que sigue valiendo,
con sus convenciones: cámara ortográfica hacia −z, V = (0, 0, 1). three.js, verificado en
`node_modules/three` 0.186.1; sin fuente dice **derivación** (cuenta mía) u **observación**.
**De dónde se parte:** el material de hojas (`render3d/materials.ts`) ya tiene doblez, curvatura,
taza, grosor en capas, brillo, terciopelo, cera y contraluz; la flor es una celda de 64 px del atlas
(`paintFlower`) en una instancia en taza; los racimos (`render3d/clusters.ts`) ya van sin CPU por
cuadro: instancias fijas en el marco de su nodo, llevadas a la pose con `nodePos` y `nodeRot`.

## 1. Qué es un pétalo para la luz

- **Una pila de capas.** El color es pigmento que filtra la luz «backscattered by structures inside
  the petals»; el pétalo, «a stack of differently pigmented and structured layers», refleja según
  «the petal's thickness and the inhomogeneity of its interior» (van der Kooi, Elzenga, Staal y
  Stavenga, Proc. R. Soc. B 2016, https://doi.org/10.1098/rspb.2016.0429, resumen en
  https://europepmc.org/article/MED/27170723). En *Nolana paradoxa*, epidermis pigmentada y mesófilo
  incoloro de ~40 µm cada uno, reflexión de superficie ~3 % (Planta 2015, https://pmc.ncbi.nlm.nih.gov/articles/PMC4698304/).
- **Dónde está el pigmento decide cada cara.** En *Nolana* el haz es violeta intenso y el envés «a
  rather unsaturated violet» (misma fuente); «the strongest visual signal occurs with deposition of
  pigments only on the side of viewing» (2016). «Anthocyanins generally occur in epidermal layers,
  whereas carotenoids are often more evenly distributed» (van der Kooi, Dyer, Kevan y Lunau, Ann.
  Bot. 2019, https://pmc.ncbi.nlm.nih.gov/articles/PMC6344213).
- **Un pétalo deja pasar mucha más luz que una hoja.** «Flowers reflect between 20 % and 50 % of
  the incident light» donde el pigmento no absorbe, y lo que no vuelve «is transmitted through
  the flower» (van der Kooi 2019). La amapola (*Papaver rhoeas*): reflectancia ≈ 0,35 y
  transmitancia ≈ 0,65 donde no absorbe (medido sobre 900 nm), grosor medio 108 µm (56–266), tres
  capas de células: epidermis de arriba y de abajo pigmentadas y mesófilo con aire en medio;
  *Argemone* 266 µm (van der Kooi y Stavenga 2019, https://pmc.ncbi.nlm.nih.gov/articles/PMC6579775).
  Una hoja mide 0,2–0,8 mm (`leaves/look3d.ts`) y la clorofila se come casi todo el visible:
  **derivación**, la translucidez de un pétalo va en 0,6–0,85, sobre la de casi toda hoja.
- **La superficie.** Hay células cónicas en el 75–80 % de los pétalos: lentes hacia el pigmento,
  «a brighter sheen or velvety texture»; la boca de dragón *mixta*, de células planas, sale
  «slightly paler and less velvety» (Whitney y otros, Ann. Bot. 2011, https://pmc.ncbi.nlm.nih.gov/articles/PMC3170151).
  De frente refleja «<5 %»; los conos dan «a matt visual signal» (van der Kooi 2019).
- **El brillo del ranúnculo.** Epidermis plana de 2,7 µm sobre una capa de aire y una de almidón
  de ~38 µm que refleja difuso; el espejo da ~5 % de frente y «considerably increases with an
  increasing angle of incidence»; la taza manda la luz «towards the central flower area» (van der
  Kooi y otros, J. R. Soc. Interface 2017, https://pmc.ncbi.nlm.nih.gov/articles/PMC5332578).
  Los tulipanes tienen estrías sin orden que los hacen brillantes, no iridiscentes; la
  iridiscencia es rarísima en flores silvestres (*Hibiscus trionum*) (van der Kooi 2019).
- **Arrugas y ondas.** En las papaveráceas «the petals are often crumpled in bud» (Carr, Univ.
  de Hawái, https://manoa.hawaii.edu/lifesciences/faculty/carr/apg_papaver.htm): la amapola abre
  con los pliegues marcados. El lirio abre en 4,5 días; el borde crece 20 % en la base y casi 50 %
  en la punta contra ~10 % del nervio, y se ondula con longitud de onda ~1,5 cm (Liang y
  Mahadevan, PNAS 2011, https://pmc.ncbi.nlm.nih.gov/articles/PMC3078366).
- **El final.** Marchitarse o soltar los pétalos turgentes, con o sin etileno; en el tulipán, «the
  petals wilted and then fell» (van Doorn 2001, https://research.wur.nl/en/publications/categories-of-petal-senescence-and-abscission-a-re-evaluation).

## 2. Un color, tres caras: haz, envés y contraluz

**Derivación** (Kubelka–Munk de dos capas, como en §1, sin la dispersión de vuelta en la capa
pigmentada). Sea D(λ) la profundidad óptica del pigmento y s la parte que está en la epidermis
del haz (1 − s en la del envés). El haz devuelve luz que cruzó su pigmento dos veces; lo que
atraviesa el pétalo cruza todo una vez:

    haz       A_h = exp(−2·s·D)          (el hex de la especie, sobre el blanco de referencia W)
    envés     A_e = A_h^((1 − s)/s)
    contraluz A_t = A_h^(1/(2s))          (tinte; la intensidad la da τ)

Por canal, en lineal, con A_h = albedo/W (W ≈ 0,8, un pétalo blanco). s = 0,5 (pigmento en las dos
epidermis, la amapola; carotenoides repartidos) da las tres caras iguales; s = 0,8 (antocianinas
en el haz, *Nolana*) da un envés pálido y un contraluz más claro que el haz. Ejemplos (contraluz
normalizado a su canal mayor; en mocha, los canales sobre W se recortan a W):

| Haz | s | Envés | Contraluz |
|---|---|---|---|
| mocha pink `#f5c2e7` | 0,8 | `#e7dde7` | `#ffe5ff` |
| mocha red `#f38ba8` | 0,8 | `#e7ccd6` | `#ffbad1` |
| mocha peach `#fab387` | 0,5 | `#e7b387` | `#ffc696` |
| latte mauve `#8839ef` | 0,8 | `#cba6e7` | `#b86eff` |
| latte red `#d20f39` | 0,65 | `#dc4070` | `#ff2a61` |
| latte pink `#ea76cb` | 0,8 | `#e7c4e0` | `#ffa9eb` |
| amapola `#d8261c` | 0,5 | `#d8261c` | `#ff2f23` |

Así el genoma de la flor guarda un hex y una s, y el atlas pinta el envés con esta cuenta (no
hace falta una segunda celda salvo que el dibujo difiera). El botón muestra el envés: una flor
blanca de botón rosado (el manzano, «bud blushing», clase 3 de Ringham, §4) es s alto más un
rubor propio del botón. En el sombreador, el contraluz de `RE_Direct_Leaf` usa A_t donde hoy
usa `diffuseColor · mix(1, uTransmit, 0,3)`, con τ = 0,6–0,85.

**La taza encendida** (derivación). En una flor en copa (tulipán, amapola, azafrán) la cara de
adentro recibe la luz que atraviesa las paredes del lado del sol. Aproximación: cuando se ve el
haz de un pétalo de copa (la cara de adentro), sumar al ambiente E_in ≈ τ·f_sol·I_sol·A_t, con
f_sol ≈ 0,3–0,5 la fracción de paredes al sol, calculada una vez por flor al crecer y guardada en
la instancia. Es lo que hace brillar de adentro una copa de tulipán.

## 3. Acabados: terciopelo, satín, brillo, cera y papel

Lo que pidió el encargo (el terciopelo de la rosa, el satín del tulipán, el papel de la amapola)
sale de cinco acabados. La causa viene de §1; los números del sombreador son **derivación** sobre
los rangos que ya usa `leaves/look3d.ts`, y las especies de cada fila son **observación**.

| Acabado | Causa | Parámetros | Especies |
|---|---|---|---|
| Terciopelo | células cónicas: mate, color hondo | gloss 0; sheen 0,5–0,8 (Charlie, rugosidad 0,35–0,5); albedo ×(1 − 0,25·sheen) | rosa, pensamiento, boca de dragón, dalia, clavel |
| Satín | estrías sin orden | gloss 0,25–0,4, lóbulo ancho (exponente 12–24) | tulipán, lirio, alstroemeria, cala |
| Brillo de espejo | epidermis plana sobre aire | Schlick F0 0,05, exponente 120–200, blanco | ranúnculo, botón de oro |
| Cera o laca | cutícula gruesa, pétalo carnoso | τ 0,15–0,3; grosor de hoja de cuero; gloss 0,5–0,7; envolvente 0,5 | copihue, espata del anthurium, cala, camelia |
| Papel | pétalo fino (108 µm), arrugado en el botón | τ 0,75–0,85; gloss 0,15; relieve de arrugas | amapola, cosmos, eschscholzia, jara |
| Polvo | sin brillo | gloss 0, sheen 0,15–0,25 | hortensia, lavanda, aciano, agapanto |

- **Terciopelo con el lóbulo de three.** El borde de hoy, `uSheen·(1 − n·v)²`, sirve en hojas; en
  pétalos, el de Charlie cambia con la luz. three lo trae para `MeshPhysicalMaterial`
  (`ShaderChunk/lights_physical_pars_fragment.glsl.js` l. 326–360; Estevez y Kulla 2017,
  https://blog.selfshadow.com/publications/s2017-shading-course/imageworks/s2017_pbs_imageworks_sheen.pdf); al parche de Lambert:

```glsl
float sheenD(float r, float nh) { float ia = 1.0 / (r * r); float s2 = max(1.0 - nh * nh, 0.0078125);
  return (2.0 + ia) * pow(s2, 0.5 * ia) / (2.0 * PI); }                     // D_Charlie
float sheenV(float nv, float nl) { return saturate(1.0 / (4.0 * (nl + nv - nl * nv))); } // V_Neubelt
reflectedLight.directDiffuse += light * saturate(nl) * uSheenCol * sheenD(uSheenR, nh) * sheenV(nv, nl);
```

  uSheenCol = mix(haz, blanco, 0,3)·sheen; la base ×(1 − max3(sheenColor)·E(N·V)), con E =
  `IBLSheenBRDF` (l. 366), como KHR_materials_sheen (https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_sheen/README.md).
- **Brillo de ranúnculo.** `F = 0.05 + 0.95·(1 − h·v)⁵` por un lóbulo agudo con la normal propia
  del pétalo: casi nada de frente, una chispa en los pétalos inclinados de la copa (van der Kooi 2017).
- **Arrugas de papel.** Infinigen (`nodegroup_flower_petal` en https://github.com/princeton-vl/infinigen/blob/main/src/infinigen/assets/objects/grassland/flower.py)
  desplaza el pétalo con ruido 2D de escala 7,9 y la coordenada a lo largo ×0,05 (arrugas que
  corren a lo largo), amplitud (ruido − 0,5)·arruga, arruga 0,003–0,02 del radio; ancho 1 − |2y|^6,8.
  Su `shader_petal` mezcla 30 % de translúcido del mismo color con especular 0,6 y rugosidad 0,4.
  En plantas (derivación): la arruga, pintada en un canal de relieve del atlas; normal por `dFdx`/`dFdy`.
- **Satín anisótropo** (opcional, derivación): estrías a lo largo dan un reflejo estirado a lo
  ancho; con la tangente t del nervio, lóbulo de Kajiya–Kay `pow(sqrt(1 − (t·h)²), e)` a 0,3 del total.
- **Los oscuros sobre mocha.** Un tulipán casi negro o una cala negra se pierden sobre `#1e1e2e`:
  el lóbulo de satín o de terciopelo es lo que los separa del fondo (derivación, a mirar).

## 4. El dibujo del pétalo: capas del atlas

Ringham, Owens, Cieslak, Harder y Prusinkiewicz (ACM TOG 40(6), 2021,
https://algorithmicbotany.org/papers/pigmentation_patterns.sigasia2021.html): siete clases. (1) Por
órgano (pétalos distintos en una flor bilateral, sépalos, labelo); (2) por edad; (3) por luz, el «bud
blushing» del manzano; (4) por las venas; (5) por posición, gradual o en salto, centro de otro color,
manchas regulares, «landing platforms»; (6) reacción-difusión (*Mimulus*, *Fritillaria*); (7) al azar
(sectores de la boca de dragón). Su dedalera: manchas púrpura «surrounded by white halos, which can
merge», de 83 semillas «located primarily at the bottom of the corolla tube», un estado transitorio.

**Receta** (derivación). Celda del pétalo con u ∈ [−0,5; 0,5] a lo ancho y v ∈ [0; 1] de la uña a
la punta; d = distancia al borde, de una transformada de distancia del alfa. Celdas de 64 × 128, y
128 × 256 para pétalos de más de ~60 px de dispositivo (un texel por píxel, como en `render-3d.md`
§5). Capas en orden, cada una un parámetro del genoma del pétalo:

1. **Degradado** (clase 5): `mix(uña, haz, smoothstep(v0, v1, v))`; uña amarilla, blanca o verde.
2. **Venas** (clase 4): 5–9 desde la uña, que se parten 1–2 veces hacia el borde (abanico
   dicotómico); 1 px a 64 px; ×(0,7–0,85) en flores de antocianina, hacia blanco o verde en las
   blancas. La misma máscara suma grosor en el canal de relieve: a contraluz se ven oscuras, como
   en las hojas (`render-3d.md` §4).
3. **Borde de otro color** (picotee): `mix(haz, borde, 1 − smoothstep(0, w, d))`, w = 4–12 % del
   ancho; clavel, petunia, tulipanes de borde.
4. **Ojo o mancha basal**: v < v_b con borde suave; la amapola, la jara, el pensamiento.
5. **Puntos** (clases 5–6): muestreo por rechazo con densidad ρ(u, v) del prepatrón; radio
   0,02–0,04 del largo; halo claro de 1,8 radios que se funde con los vecinos (dedalera); estirados
   3–5 veces a lo largo de la vena, rayas (alstroemeria); más densos hacia la garganta.
6. **Llamas y sectores** (clase 7): ruido estirado por las venas (tulipanes «rotos») o cuñas
   delgadas desde la uña.

Nada de reacción-difusión en vivo: el atlas se pinta una vez por variedad.

## 5. El pétalo con cuerpo

El vértice de la hoja (`leafPose`, `materials.ts`) ya dobla en V, curva a lo largo, ahueca a lo
ancho y reparte el grosor en capas. Al pétalo le falta esto (derivación):

- **Reflejo**: curvatura que cambia de signo a lo largo, k(v) = k₀ + (k₁ − k₀)·smoothstep(0,4; 1; v):
  la copa en la base y la punta echada atrás (lirio, ciclamen, azucena turca).
- **Ondas de borde**: δ = A·(|y|/w)²·sin(2π·x/λ + φ) por la normal; en el lirio λ ≈ 1,5 cm
  (Liang y Mahadevan): con tépalos de ~10 cm (observación), λ ≈ 0,15 del largo; A = 0,03–0,06. Hacen
  falta ≥ 4 vértices por onda en el borde: rejilla de 7 × 10 en el detalle mayor, 3 × 5 en un
  pétalo liso, 2 × 3 si es chico. Los flecos (clavel) no son ondas: van en el alfa del atlas.
- **Torsión** (hélice de la vinca y la plumeria): la sección gira sobre el nervio con v.
- **Grosor**: nunca cero (lo pidió Nico para las hojas, y vale igual aquí). Con la escala de
  `look3d.ts` (0,011 caladio, 0,028 cuero): papel 0,008–0,012; pétalo común 0,012–0,016; carnoso
  (copihue, cala, anthurium) 0,022–0,03. El canto, más claro, ya lo pinta el material de hojas.
- **Corolas soldadas** (campanula, dedalera, copihue, petunia): un tubo de revolución r(v) con la
  boca en lóbulos; la sección en estrella de los cactus, r(θ) = R·(1 − d·(1 − |cos(Nθ/2)|^q))
  (`render3d/body3d.ts`), da los lóbulos en las crestas. Afuera el color del envés, adentro el del
  haz con sus puntos, y adentro una oclusión por hondura, ao = mix(0,35; 1; smoothstep(0; 0,6; v)).
- **Verticilos que se tapan**: cada uno girado π/n o el ángulo áureo respecto del anterior y
  separado medio grosor hacia afuera, para que no peleen en profundidad.

## 6. Instancias y tiempo sin CPU por cuadro

`clusters.ts` dice por qué: con 20.000 hojas por árbol, actualizarlas en la CPU y subirlas en cada
cuadro costaba ~2 ms. Un prado con miles de flores de 5–20 pétalos no cabe en 8 ms si cada pétalo
se toca por cuadro. **Receta** (derivación): cada pétalo es una instancia fija en el marco de su
cabeza (el nodo de la flor), con su verticilo, azimut, forma, celdas y cuatro tiempos (abre,
dura, marchita, cae); el vértice lee la cabeza con `nodePos`/`nodeRot` y calcula la apertura:

```glsl
float e = smoothstep(0.0, 1.0, clamp((uClock - aTime.x) / aTime.y, 0.0, 1.0)); // de botón a abierta
float w = clamp((uClock - aTime.z) / aTime.y, 0.0, 1.0);                     // marchitez
float ang = mix(aAng.x, aAng.y, e) + w * aAng.z;  // se abre y después cae hacia afuera (+20–40°)
float curl = aShape.y + w * aShape.w;             // y se enrolla
```

`uClock`: `growTime` mientras crece, después el ciclo lento si la especie lo pide. Al marchitar,
grosor ×0,6, τ +0,1 y color hacia el marchito de §9. La caída es un evento: la CPU pasa el pétalo a
las hojas que caen (`physics/leaves.ts`, tope 700) y lo esconde. El orden de apertura llega en
`aTime.x` desde la inflorescencia (`flores-morfologia.md`). Malla (derivación, a medir): 300 flores
en detalle × 12 pétalos × 35 vértices × 2 capas ≈ 250.000 vértices, poco para el M2 si no se rehacen.

## 7. Niveles de detalle: de la malla al punto

- **Con cámara ortográfica la distancia no existe**: una flor mide en pantalla lo mismo hasta que
  cambian el DPR o el ancho, así que el nivel se decide al crecer o al redimensionar (derivación).
  `THREE.LOD` elige por distancia: no sirve. Una `BatchedMesh` con `perObjectFrustumCulled` o
  `sortObjects` recorre todas sus instancias en cada cuadro (`objects/BatchedMesh.js` l. 1527–1660).
- **Umbrales** (derivación, a medir; D = diámetro de la cabeza en px de dispositivo): D ≥ 28,
  pétalos de malla; 5 ≤ D < 28, una tarjeta; D < 5, un punto. El prado de hoy (`size` 5 px CSS ×
  0,8–1,3, DPR 2 ≈ 8–13 px) queda en tarjetas; una rosa en maceta (40–60 px), en malla.
- **La tarjeta sabe de qué lado se mira.** Una flor de simetría radial se ve según una sola
  inclinación θ (entre su eje y +z) más un giro en el plano de la imagen, que en ortográfica es
  rotar la tarjeta. Basta hornear 7 vistas, θ = 0°, 30°, 55°, 75°, 90°, 120° y 160° (las dos últimas
  para las que cuelgan: copihue, campanula, dedalera), y elegir la más cercana; bajo 28 px el salto
  no se nota. Las bilaterales (orquídea, iris, boca de dragón, pensamiento) suman 4 azimuts; bajo
  3 px por flor, una tarjeta por espiga (lavanda, lupino). Es el impostor octaédrico de Brucks
  (https://shaderbits.com/blog/octahedral-impostors; en three, https://github.com/Ctrlmonster/three-octahedral-impostor/)
  recortado a una cámara fija. Hoy la tarjeta es una flor plana en taza: de perfil, una raya.
- **Horneado**: la malla de detalle se dibuja una vez por variedad y tema en un `WebGLRenderTarget`
  con `count: 2` (albedo y normal; `core/RenderTarget.js` l. 41 y 148) y la tarjeta se ilumina con
  esa normal por el mismo `RE_Direct`: la luz no salta entre niveles. 64² por vista: 7 × 16 KB × 2 ≈
  230 KB por variedad; hornear solo las que hay en la página.
- **El punto** (Deussen y otros, IEEE Vis 2002, plantas como puntos y líneas, https://graphics.uni-konstanz.de/publikationen/Deussen2002Interactivevisualizationcomplex/index.html):
  color del mip de 1 × 1 de la vista, diámetro D·√cobertura, en la misma malla de instancias, sin sombra.
- **Silueta sin atlas** (si las variedades son demasiadas): la superfórmula de Gielis (Am. J. Bot.
  90(3):333–338, 2003; https://en.wikipedia.org/wiki/Superformula),
  r(φ) = (|cos(mφ/4)/a|^n₂ + |sin(mφ/4)/b|^n₃)^(−1/n₁), m = número de pétalos, en el fragmento.
- **Que de lejos sea un prado.** Horizon Zero Dawn reparte capas con un solo patrón de puntos
  («even spread thresholds», «maximize 2D distance») y mapas de densidad con «two values» y un
  «two-sided threshold test», para que capas del mismo tamaño no choquen (van Muijden, GDC 2017,
  https://www.guerrilla-games.com/media/News/Files/GDC2017_VanMuijden_GPUBasedProceduralPlacementInHorizonZeroDawn.pdf).
  En plantas (derivación): cada punto lleva t ∈ [0; 1) y va la especie k con Σ_{j<k} d_j(x) ≤ t <
  Σ_{j≤k} d_j(x), d_j de ruido lento por especie: manchas de una flor y pasto entre ellas, una vez.

## 8. El centro: estambres, discos y polen

- **Estambres y anteras**: las instancias de `body3d.ts` (esferas `blobs`/`dots` y cintas
  `ribbons`, que ya hacen los estambres de los cactus); en la tarjeta van horneados.
- **Disco de una compuesta**: Vogel, φ = n·137,5° y r = c·√n (ABOP cap. 4,
  https://algorithmicbotany.org/papers/abop/abop-ch4.pdf), pintado en la celda del disco con un
  relieve en domo (plano en el girasol, cono en la rudbeckia) del que sale la normal. Las flores
  del disco con n > n_abiertas(t) van cerradas y oscuras; las abiertas, con polen: un anillo que
  avanza al centro (derivación). Sobre ~128 px, el vecino más cercano en el fragmento con la
  inversa de Keinert y otros (2015, https://doi.org/10.1145/2816795.2818131), opcional.
- Infinigen pinta el centro con una rampa por oclusión, en sRGB `#1e1509` → `#521302` → `#ffcf5c`
  (de sus lineales 0,0127/0,0075/0,0026, 0,0848/0,0066/0,0007 y 1/0,6228/0,1069; `shader_flower_center`).

## 9. Colores de las partes

Mezclas de Catppuccin (`core/color.ts`, `mix` en sRGB; paleta oficial en
https://github.com/catppuccin/palette). Los de la flor misma son de `flores-especies.md`; estos
son los que la rodean (derivación, a mirar en los dos temas).

| Parte | Mocha | Latte | Receta |
|---|---|---|---|
| Antera y polen | `#f9d2a1` | `#e78418` | yellow → peach 0,35 / 0,25 |
| Antera oscura (amapola, tulipán, anémona) | `#493e5d` | `#5e4891` | crust → mauve 0,3 / text → mauve 0,3 |
| Filamento | `#e1e1cd` | `#d9ecd5` | rosewater → green 0,25 / blanco → green 0,2 |
| Disco: centro, borde, flor abierta | `#5b4442`, `#916a56`, `#faca9b` | `#61403a`, `#ae5b35`, `#e88118` | peach hacia crust o text |
| Sépalo, receptáculo | `#709473`, `#bfe3a5` | `#63b053`, `#789a26` | green hacia base; green → yellow |
| Botón verde | `#85a07c` | `#76ab4b` | sépalo → yellow 0,15 |
| Uña amarilla | `#e0e2ab` | `#b79220` | yellow → green 0,3 / 0,25 |
| Ojo negro | `#2c202c` | `#2a2b3a` | crust → red 0,12 / text → negro 0,45 |
| Pétalo blanco | `#f8e9e6` | `#f2edd7` | rosewater → blanco 0,3 / el `cream` de latte |
| Marchito | `#887270` | `#bb856f` | peach → overlay0 0,55 → base 0,25 / → subtext0 |

El blanco puro sobre `#eff1f5` desaparece: en latte un pétalo blanco vive de su sombra, sus venas y
la oclusión de la uña, con albedo ≤ 0,85 para que el lado al sol no se queme (derivación).

## Qué tomar para plantas

Por prioridad; entre paréntesis, el archivo (los nombres nuevos son propuesta: el motor los fija).

1. **Pétalos como instancias fijas en el marco de su cabeza** (`render3d/petals3d.ts`, nuevo, como
   `clusters.ts`): apertura, marchitez y caída en el vértice con `uClock` (§6). La base de todo.
2. **El genoma del pétalo y su vértice** (`leaves/spec.ts` o `flowers/petal.ts`; `leafPose` en
   `render3d/materials.ts`): reflejo, ondas, torsión, grosor por acabado, corolas soldadas con la
   sección en estrella de `body3d.ts` (§5).
3. **Haz, envés y contraluz desde un hex y una s** (atlas en `render3d/atlas.ts`; el término de
   contraluz en `materials.ts`): τ 0,6–0,85, la taza encendida (§2).
4. **El dibujo en capas** (`render3d/atlas.ts`, que hoy pinta `paintFlower`): degradado, venas con
   su grosor, borde, ojo, puntos con halo, llamas; celdas de 64 × 128 y 128 × 256 (§4).
5. **Tarjetas que saben de qué lado se mira** (`render3d/impostor.ts`, nuevo, en lugar de la flor
   en taza de `leaves3d.ts`): 7 inclinaciones con albedo y normal, nivel al crecer; el punto (§7).
6. **Acabados** (`materials.ts`; valores por especie junto a `leaves/look3d.ts`): Charlie para el
   terciopelo, Schlick para el ranúnculo, relieve de arrugas para el papel (§3).
7. **El centro** (`render3d/body3d.ts` para estambres; el disco en `atlas.ts`): Vogel pintado, el
   anillo de flores abiertas que avanza (§8).
8. **Prados mezclados por umbrales** (`species/meadow.ts`): un patrón de puntos, densidades por
   especie de ruido de baja frecuencia (§7).
9. **Colores de las partes** (`render/palette.ts`, junto a `flowers` y `pollen`): la tabla de §9.

No tomar: `transmission` de `MeshPhysicalMaterial` ni dispersión bajo la superficie de verdad
(`render-3d.md` §4), `THREE.LOD`, reacción-difusión en vivo, iridiscencia (casi no existe en flores
silvestres, §1) ni impostores octaédricos completos: la cámara no gira.
