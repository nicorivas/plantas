# f2-jardin: informe (11-oct-2026, 04:17–04:50)

Pista 3a del encargo de flores: las de jardín y de florista sobre el motor ya fusionado. Rama
`f2-jardin`, puerto **5392**, sesión de navegador `f2-jardin` con la GPU comprobada («ANGLE Metal
Renderer: Apple M2»), una sola, about:blank después de cada medida o captura; vite y vitest con
`nice -n 10`, vitest con `--maxWorkers=2`. Carga del laptop entre 1,9 y 3,8 mientras trabajaba.

## Lo que hay

Las 17 especies, cada una con su forma, su inflorescencia, su tiempo y de 4 a 6 variedades (86 en
total), declaradas con el motor (`ARQUITECTURA-3D.md` §9) y con las cuentas de
`referencias/flores-especies.md`. Genomas en `src/flowers/garden.ts`; especies en
`src/species/garden.ts`; todas aceptan `variety` y `scale` y traen `.varieties`.

| Especie | Lo que la hace esa especie | Inflorescencia y tiempo | Variedades |
|---|---|---|---|
| Tulipán `tulip` | 3 + 3 tépalos anchos en copa, satinados, mancha basal; 6 estambres de antera negra; hojas glaucas erguidas | Solitaria, erguida; abre en copa y se abre en estrella al envejecer; suelta los tépalos | roja, amarilla, rosada, blanca, púrpura, flameada |
| Rosa `rose` | Híbrida de té: 30 pétalos en tres vueltas (afuera abiertos con la punta enrollada atrás, adentro el centro alto), terciopelo, uña clara; sépalos echados atrás | Una por vara en un arbusto de varas leñosas; botón en punta casi del largo de la flor | roja, rosada, amarilla, blanca, Peace (borde rosado), **mosqueta** (5 pétalos, corimbo de 1–3) |
| Girasol `sunflower` | Brácteas con arista en dos filas, 34 lígulas en espiral áurea, disco de Vogel ancho que abre de afuera adentro | Solitaria, mira al sol de la página; vara gruesa con hojas acorazonadas | clásico, rojo, limón (varias cabezas), anillo de fuego |
| Dalia `dahlia` | Formas de la ADS: decorativa (72 lígulas en seis vueltas), pompón (lígulas en tubo), cactus (enrolladas atrás), sencilla con disco oscuro | Una por vara, de afuera adentro | roja, naranja, pompón, cactus, café au lait, sencilla |
| Peonía `peony` | 8 pétalos de guarda en taza honda y una bola de 60 petaloides ondulados; la sencilla con su corona de 70 estambres y carpelos | Una por vara; cabeza pesada (`load`) | rosada, blanca, roja, coral, sencilla |
| Cosmos `cosmos` | 8 lígulas anchas de papel con la punta dentada, disco amarillo | Corimbo laxo de 2–3 capítulos en varas finas; hoja plumosa | rosa, magenta, blanco, picotee, naranja (semidoble) |
| Crisantemo `chrysanthemum` | 120 lígulas angostas incurvadas que tapan el disco; el sencillo coreano | Ramillete de 2–3 en una mata de 7–10 varas; dura mucho | amarillo, blanco, bronce, morado, rosado jaspeado, sencillo |
| Clavel `carnation` | Cáliz en tubo de 5 sépalos soldados y 40 pétalos en abanico con flecos y ondas; se enrolla al secarse (`curl`) | Solitaria; hojas angostas glaucas | rosado, rojo, blanco, picotee, amarillo, jaspeado |
| Cala `calla` | Espata cerosa en embudo (dos mitades soldadas hasta la mitad: el limbo atrás con la punta vuelta, el labio corto adelante) y espádice amarillo | Una por escapo; hojas sagitadas; verdea y se seca pegada | blanca, amarilla, rosada, negra, naranja (los híbridos más chicos) |
| Iris `iris` | 3 falls caídos con barba amarilla y uña venada, 3 standards en cúpula ondulada, 3 estilos petaloides | Racimo de 2–3 que abre desde arriba; abanico de hojas en espada glaucas | violeta, blanco, amarillo, bicolor (amoena), oscuro |
| Lirio `lily` | 6 tépalos con estambres largos y pistilo: tigre en turbante colgante con puntos, oriental abierto con borde blanco, regio en trompeta soldada, asiático en copa | Racimo de abajo arriba (el asiático, corimbo) | tigre, oriental, regio, asiático |
| Agapanto `agapanthus` | Embudo de 6 tépalos soldados en la base, estambres que asoman | Umbela de 40–55 que abre de afuera adentro sobre un escapo alto | azul, blanco, azul oscuro, celeste |
| Hortensia `hydrangea` | Flor estéril de 4 sépalos orbiculares apenas escotados, con su ojito | Bola de 40–55; el color por pH (`hydrangea({ ph: 4.5 })` azul … 6 rosada) | rosada, azul, morada, blanca, verde |
| Lavanda `lavender` | Flor bilabiada diminuta (siempre tarjeta) sobre su cáliz | Espiga de 18 que abre de abajo arriba; mata de 14–18 varas con hojas glaucas | lavanda, Hidcote, blanca, rosada |
| Dedalera `foxglove` | La del motor (tubos con manchas de halo) | Racimo de un lado de abajo arriba, **ahora con el ápice apretado** (lo que dejó la revisión) | púrpura, blanca (Alba), damasco, rosada |
| Lupino `lupine` | Papilionácea: estandarte erguido y echado atrás (de otro color en los bicolores), alas, quilla | Racimo denso de 32–40, de abajo arriba, ápice apretado; hojas palmadas de 9 folíolos | azul, púrpura, rosa, amarillo, bicolor |
| Boca de dragón `snapdragon` | Bilabiada: tubo hasta la mitad, labio de arriba de dos lóbulos echados atrás, el de abajo de tres con el paladar amarillo | Racimo compacto de 10–15, de abajo arriba | rosa, amarilla, blanca, roja, bronce, púrpura |

**La página** `demo/jardin.html` (mía, para no chocar con `flores.html` del motor): arriba las
variedades de una especie de cerca, abajo un macizo mezclado. `?especie=rose`, `?especies=a,b,c`
(una de cada una y un macizo de todas), `&cerca=rose:red,dahlia:cactus`, `&escala=4`,
`&vista=cerca|macizo|etapas`, `&tema=latte`, `&renderer=2d`, `&crecer=6`, `&viento=0.6`,
`&opts={…}`.

## Cambios al motor (lo mínimo, dicho)

1. `basalLean` en `flowering()` (`species/blooms.ts`): cuánto se tienden las hojas basales. El valor
   de antes (0,95–1,35 rad) sigue siendo el de omisión; iris, tulipán, cala y agapanto las piden
   erguidas.
2. `crowd` en `InflorescenceSpec` (`flowers/inflorescence.ts`): la posición en el eje se aprieta
   hacia la punta (`1 − (1 − u)^crowd`). Sin la opción, nada cambia. Dedalera 1,7, lupino y boca de
   dragón 1,4, lavanda 1,3.
3. El desfase de apertura entre las varas de una mata (`flowering()`) se acota a `0,36 / varas`
   (antes 0,08 por vara fijo): con 17 varas de lavanda, las últimas abrían a 1,8 del reloj y quedaban
   en botón. Con 4 varas o menos no cambia nada; con 5, pasa de 0,08 a 0,072.
4. `foxglove` se exporta ahora desde `species/garden.ts` (la misma de antes con variedades y el ápice
   apretado). La de `blooms.ts` sigue ahí y sus pruebas no cambian. `flores.html` la usa; con
   `escala` le pasa su propia inflorescencia (sin `crowd`).

En mi archivo, `scaleFlowering` da a la mata una profundidad de al menos `1,6 · size + 6` px: con la de
omisión (0,22 del alto) una cabeza grande nacía más cerca de la pared que su alcance y `placeBloom` la
achicaba (las peonías salían chicas al azar). `§9` de `ARQUITECTURA-3D.md` tiene un párrafo nuevo con
cómo se declara una especie con variedades.

## Mirado

Hojas de contacto en `capturas/` (1 MB), en mocha y latte, de cerca (escala 3–5) y en macizo; las
etapas (botón, abriendo, abierta, marchita) y el 2D. Leí 15 imágenes. Lo que corregí al mirar: los
rojos de mocha (con `base` salían malva; ahora van hacia un granate, `deepRed`), las hojas del
tulipán (tendidas y con agujeros: ahora erguidas y sanas), la profundidad de las cabezas grandes, el
centro de la dalia y la peonía doble (un agujero oscuro: ahora un centro cerrado), las brácteas del
girasol que asomaban entre las lígulas, **la cala** (una espata de una pieza abría un abanico plano,
`cala-antes-iris-lirio-agapanto.jpg`; con dos mitades soldadas es un embudo,
`cala-iris-cerca.jpg`), los racimos del lirio (apretados en columna), la lavanda (casi todas las varas
en botón) y el botón de la rosa (diminuto).

## Medidas (M2, GPU comprobada, 1440 × 900, carga 2,6–3,8)

| Página | CPU p50 / p90 / p99 (ms) | GPU p50 / p90 | Penetración (con flores) |
|---|---|---|---|
| Macizo de las 17, 34 matas, 4.820 nodos, viento 0,6, mocha | 2,7 / 5,2 / 6,3 | 7,3 / 8,2 | 0 |
| El mismo en latte | 3,1 / 5,5 / 6,6 | 7,0 / 8,1 | 0 |
| Las 17 de cerca (escala 1,5) + macizo, con scroll | 2,1 / 3,5 / 4,3 | 6,2 / 6,7 | 0 |
| `flores.html` (el banco del motor, con mi `foxglove`) | 1,9 / 3,3 / 4,3 | 3,1 / 3,2 | 0 |
| Demo `/`, scroll 1.200 px (no la toqué) | 4,4 / 8,1 / 10 | 4,3 / 7,5 | 0 |
| Macizo en 2D | 2,4 / 2,9 / 3,2 | — | 0 |

La CPU queda bajo los 8 ms en mis páginas. La demo con scroll pasa de 8 en el p90 como pasaba en
`main` con la máquina cargada (la revisión del motor midió 9,3–9,7). **La GPU del macizo grande es
alta (7–8 ms)**: son las cabezas dobles en malla (una peonía doble tiene ~80 piezas, un crisantemo
~130). Para un prado de verdad (f3, la integración) conviene bajar `MESH_MIN_PX` para las dobles o
forzar `lod: "card"` en las matas lejanas.

## Pruebas

`test/jardin.test.ts` (52): por especie, todas sus variedades florecen delante de la pared y fuera de
los sólidos (en una tarjeta y en el suelo), cada variedad tiene otro color o forma, y `scale`
agranda vara y flor; el tulipán tiene 3 + 3 tépalos alternos en copa. Suite completa: **590 pasan, 1
omitida** (la sonda); `npm run check` sin errores.

## Commits y avisos

| Commit | Qué |
|---|---|
| `8444728` | tulipán (y el andamio: genomas, especies, página, pruebas, `basalLean`) |
| `f6bbd58` | rosa, girasol, dalia y peonía |
| `2b5de65` | cosmos, crisantemo y clavel |
| `d57590c` | cala, iris, lirio y agapanto |
| `63366f4` | hortensia, lavanda, dedalera, lupino y boca de dragón (`crowd`, el desfase entre varas) |
| `f6b4762` | el botón de la rosa |

**Desvío: los commits van por tanda de 3–5 flores, no uno por flor** (salvo el tulipán): las de una
tanda comparten archivos y las miré juntas en una hoja de contacto. Los avisos sí fueron uno por flor.

**Avisos a Plants.** Llegaron 8: tulipán, rosa, girasol, dalia, peonía, cosmos, crisantemo, clavel.
Los 4 de cala, iris, lirio y agapanto **quedaron retenidos** por telar («cadena de 7 mensajes entre
hilos sin que hablara la persona, tope 6»; ids `20261011043618-c0c47f57`, `…043620-960f7042`,
`…043622-2cc56754`, `…043624-b25a0de1`, los suelta Nico con `telar mensaje --soltar <id>`). No mandé
los 5 últimos (hortensia, lavanda, dedalera, lupino, boca de dragón) para no apilar más retenidos.
Lo que dirían: «Lista: <flor> en 3D, rama f2-jardin. Ver:
http://localhost:5392/jardin.html?especie=<función> · en 2D: la misma con `&renderer=2d`» y la fila de
la tabla de arriba. Al terminar bajé el vite del 5392 y cerré el navegador, como pide el encargo:
para abrir los enlaces hay que levantarlo de nuevo desde el worktree
(`nohup nice -n 10 npx vite demo --port 5392 --strictPort > /tmp/vite-5392.log 2>&1 &`) o mirarlas en
`main` cuando la rama se fusione.

## Lo que queda

- **El 2D de las flores grandes**: la tarjeta del 2D pinta cada pieza como una malla de cuadros sin
  su silueta, y el pistilo y los estambres (piezas en anillo) salen como cuadros claros en el lirio y
  la dalia (`etapas-y-2d.jpg`). Es `flowers/paint.ts` (`paintCard`), del motor; no lo toqué.
- La boca de dragón se ve con la boca algo abierta (el labio de abajo no llega a cerrar contra el de
  arriba): una flor personada pide una pieza que se curve hacia el eje desde la boca del tubo.
- Lo que el motor todavía no tiene y estas especies pedirían: la termonastia del tulipán (abre de día,
  cierra de noche), el girasol que sigue al sol en el tiempo, el color que vira con la edad (la
  hortensia de verde a rosado, la rosa que se apaga), varias variedades en una misma mata (una mata de
  hortensia con cabezas de dos tonos), los pétalos que caen al suelo.
- No hice: los aguijones y la hoja compuesta de la rosa (los folíolos van como hojas sueltas), las
  orejas de la lavanda francesa (*L. stoechas*), la hortensia «lacecap». En mocha los rojos siguen
  siendo un granate claro: la paleta no tiene un rojo oscuro (la misma duda de criterio que la amapola).
- Los macizos de la página son de una franja; la sección de flores de la demo, el vivero y la landing
  son de la integración.
