# f2-jardin: plan (11-oct-2026, 04:20)

Pista 3a del encargo de flores: las de jardín y de florista sobre el motor ya fusionado en `main`.
Rama `f2-jardin`, puerto **5392**, sesión de navegador `f2-jardin` (GPU comprobada, una sola,
about:blank después de cada medida, cerrada al final), `nice -n 10` para vite y vitest, vitest con
`--maxWorkers=2`.

## Qué se entrega

Diecisiete especies, cada una con su forma, su inflorescencia, su tiempo y sus variedades de color,
declaradas con el motor (`ARQUITECTURA-3D.md` §9) y con los números de `referencias/flores-especies.md`:

| Especie (función) | Arquetipo | Inflorescencia y orden | Variedades |
|---|---|---|---|
| Rosa (`rose`) | Doble en espiral (pétalos que se achican y se cierran hacia el centro, los de afuera con la punta vuelta), terciopelo | Solitaria o 1–3 en corimbo, en un arbusto de varas leñosas | roja, rosada, amarilla, blanca, mosqueta (sencilla, 5 pétalos) |
| Tulipán (`tulip`) | 3 + 3 tépalos en copa, satín, mancha basal | Solitaria, erguida; 2–3 hojas basales anchas | roja, amarilla, rosada, blanca, púrpura oscuro, flameada (borde) |
| Girasol (`sunflower`) | Capítulo grande: brácteas, lígulas, disco oscuro de Vogel | Solitaria, cabeza pesada que cabecea y mira al sol | clásico, rojo ('Velvet Queen'), limón, de varias cabezas |
| Dalia (`dahlia`) | Doble de lígulas en filas (decorativa), en bola (pompón), enrolladas (cactus) o sencilla | Solitaria en varas ramificadas, capítulo de afuera hacia adentro | decorativa roja, naranja, pompón, cactus rosada, sencilla |
| Peonía (`peony`) | Doble globosa de muchos pétalos en taza; sencilla con su corona de estambres | 1–3 por vara, cabeza pesada que cabecea | rosada doble, blanca doble, roja, coral, sencilla blanca |
| Iris (`iris`) | Tres «falls» caídos con barba, tres «standards» erguidos, tres estilos petaloides | 1–3 por vara; hojas en abanico, como espadas | violeta, blanco, amarillo, bicolor |
| Lirio (`lily`) | Seis tépalos con reflejo y puntos (tigre) o trompeta soldada | Racimo de 3–8 que abre de abajo arriba; colgantes (tigre) o de costado | tigre, oriental rosa, regale blanco, asiático amarillo |
| Hortensia (`hydrangea`) | Flor estéril de 4 sépalos petaloides | Bola de 40–60 flores, color por pH | rosada, azul, blanca, verde al envejecer (y `ph`) |
| Lavanda (`lavender`) | Flor diminuta (tarjeta) | Espiga de verticilos en una mata de muchas varas | lavanda, 'Hidcote' oscura, blanca, rosada |
| Dedalera (`foxglove`, ya del motor) | Tubo con manchas | Racimo de un lado, de abajo arriba; **el ápice apretado** (lo que dejó la revisión) | púrpura, blanca, damasco |
| Lupino (`lupine`) | Papilionácea: estandarte, alas, quilla | Racimo denso que abre de abajo arriba; hoja palmada | azul, púrpura, rosa, bicolor, amarillo |
| Boca de dragón (`snapdragon`) | Bilabiada cerrada (personada) | Racimo compacto de abajo arriba | rosa, amarilla, blanca, roja, bicolor |
| Agapanto (`agapanthus`) | Embudo de 6 tépalos soldados en la base | Umbela de 40–60 sobre un escapo alto, de afuera adentro | azul, blanco, azul oscuro |
| Cala (`calla`) | Espata en embudo con la punta vuelta y espádice amarillo | Una por escapo; hojas sagitadas con pecíolo largo | blanca, amarilla, rosada, púrpura oscura, naranja |
| Clavel (`carnation`) | Doble de pétalos en abanico, de borde aserrado, sobre un cáliz en tubo | Solitaria; hojas angostas gris verde | rosado, rojo, blanco, picotee, amarillo |
| Crisantemo (`chrysanthemum`) | Capítulo doble de lígulas angostas | Ramillete de capítulos en una mata | amarillo, blanco, bronce, morado, rosado |
| Cosmos (`cosmos`) | Capítulo de 8 lígulas anchas dentadas, papel | Capítulos sueltos sobre varas finas ramificadas; hoja plumosa | rosa, magenta, blanco, picotee, naranja (*C. sulphureus*) |

Cada una: una función con `variety` y `scale` (de cerca), la variación de color dentro de la
especie como un genoma por variedad (`{ ...GENOMA, whorls: … }`), y lo que la hace esa especie
de cerca (silueta y cuerpo del pétalo, dibujo, acabado) y en macizo (porte, cuántas varas, hojas).

## Dónde

- `src/flowers/garden.ts` (nuevo): los genomas y las variedades.
- `src/species/garden.ts` (nuevo): las funciones de especie (sobre `flowering()`), con `variety` y
  `scale`, y la tabla `GARDEN_FLOWERS` (nombre, variedades) para la página.
- `demo/jardin.html` + `demo/jardin.ts` (nuevos, míos): `?especie=rose` todas sus variedades de
  cerca; `&vista=macizo` un macizo mezclado; `&vista=etapas` botón → marchita; `&tema=latte`,
  `&renderer=2d`, `&crecer=6`. No toco `demo/flores.*` (son del motor, y f3 puede usarlo).
- `test/jardin.test.ts` (nuevo): cada especie y variedad florece delante de la pared, fuera de los
  sólidos; las cuentas que la hacen esa especie (tépalos 3 + 3, doble con muchas piezas, umbela de
  afuera adentro, racimos de abajo arriba, el ápice apretado de la dedalera, el color por pH).
- `src/index.ts`: una línea por exportación.
- **Motor, lo mínimo y dicho en el informe**: si hace falta, un `crowd` en `InflorescenceSpec` para
  apretar el ápice de un racimo (dedalera, lupino) y, si alguna especie lo pide, una flor por vara
  de otro genoma (la mezcla de colores de una mata). Nada más sin decirlo.

## Cómo, flor por flor

1. La página y el andamio (`garden.ts` ×2, la página, la prueba genérica).
2. Por especie: genoma desde la referencia → prueba → mirar de cerca y en macizo en los dos temas,
   en hojas de contacto (tope de ~20 imágenes en total: una hoja por tanda de especies, mocha y
   latte juntas) → penetración 0 → commit propio («f2-jardin: <flor> lista en 3D») → `telar mensaje
   Plants` con el enlace a `jardin.html?especie=…` y su `&renderer=2d`.
3. Orden: tulipán, rosa, girasol, dalia, peonía, cosmos, crisantemo, clavel (las de pétalos y
   capítulos), después cala, iris, lirio, agapanto, hortensia, lavanda, y los racimos (dedalera,
   lupino, boca de dragón).
4. Al final: medir CPU en la página de macizo (y en la demo, que no cambia), suite completa, check,
   `informe.md`, commit, vite y navegador cerrados.
