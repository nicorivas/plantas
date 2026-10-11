# f3-silvestres: plan (11-oct-2026, 05:11)

Pista 3b del encargo de flores: las silvestres, las chilenas y los prados mezclados, sobre el motor
ya fusionado en `main`. Rama `f3-silvestres`, puerto **5393**, sesión de navegador `f3-silvestres`
(GPU comprobada, una sola, about:blank después de cada medida, cerrada al terminar). vite y
vitest con `nice -n 10`, vitest con `--maxWorkers=2`.

## Archivos (míos, para no chocar con f2 en la fusión)

- `src/flowers/wild.ts`: los genomas y sus variedades (silvestres y chilenas).
- `src/species/wild.ts`: las especies (`flowering()` con el porte de cada una, `variety`, `scale`,
  `.varieties`), el copihue sobre la enredadera y los prados mezclados.
- `demo/silvestres.html` + `.ts`: de cerca (variedades), etapas, macizo y prado, en los dos temas.
- `test/silvestres.test.ts`.
- Exportaciones en `src/index.ts`, en un lugar lejos de donde f2 agregó las suyas.

## Cambios al motor (lo mínimo, y dicho en el informe)

- **Los mismos de f2, letra por letra** en `species/blooms.ts` (`basalLean`, el desfase entre varas)
  y `flowers/inflorescence.ts` (`crowd`, el corimbo que abre a los lados): los necesito (hojas
  basales erguidas del azulillo y la añañuca, corimbos de milenrama y capachito) y, iguales a los de
  f2, se fusionan sin conflicto.
- `inflorescence.ts`: la punta estéril de cada rama de una panícula (el chagual, la percha de los
  pájaros). Opcional; sin la opción no cambia nada.
- `species/vine.ts`: que una enredadera pueda florecer con un genoma (el copihue: flores colgantes en
  las axilas). Opcional.
- `species/meadow.ts`: exportar los ayudantes del borde (`eachAlongEdge`, `bandOf`, `stalk`) para el
  prado mezclado, sin cambiarlos.

## Las flores, en orden (cada una: genoma, porte, variedades, mirada de cerca y en macizo en los dos
temas, comparada con `referencias/flores-especies.md` §2–§3, penetración 0, prueba, commit y aviso)

| # | Flor | Qué la hace esa especie | Variedades |
|---|---|---|---|
| 1 | Amapola (`poppy`) | La del motor; el rojo de mocha (salmón según las dos revisiones) hacia un escarlata que se lea rojo; varas con pelos no, botón colgante sí | roja, rosada (Shirley), blanca, de ojo blanco |
| 2 | Margarita (`daisy`) | La del motor; variedades de forma | común, shasta (grande), bellis (chica, punta rosada) |
| 3 | Diente de león (`dandelion`) | Capítulo de lígulas solas (sin disco), brácteas de afuera echadas atrás, escapo hueco sin hojas, roseta runcinada; **en la misma mata: botones, cabezas abiertas, cerradas y el reloj** (la esfera de vilanos) | común, el reloj |
| 4 | Campanula (`bellflower`) | La del motor | azul, blanca, lila |
| 5 | Aciano (`cornflower`) | Flores de afuera en embudo dentado y radiantes, centro oscuro, involucro con flecos; planta gris ramificada | azul, rosa, blanco, granate |
| 6 | Trébol (`clover`) | La cabezuela como un objeto: florecitas en globo que de abajo se doblan y se ponen pardas; hojas de tres folíolos | blanco, rojo |
| 7 | Copihue (`copihue`) | Enredadera con campanas colgantes de 6 tépalos cerosos, gruesos, con pintas; hojas acorazonadas coriáceas | rojo, rosado, blanco, pintado |
| 8 | Alstroemeria (`alstroemeria`) | Umbela de trompetas de 6 tépalos, los dos de adentro de arriba angostos y con rayas; hojas del tallo | ligtu rosa, naranja, amarilla, blanca, lila |
| 9 | Añañuca (`ananuca`) | Umbela de 2–6 embudos de tépalos echados atrás, estambres que asoman y se curvan; casi sin hojas al florecer | fucsia, roja, amarilla |
| 10 | Topa-topa (`calceolaria`) | Bilabiada con el labio de abajo en bolsa; corimbos en pisos | amarilla, con puntos, naranja |
| 11 | Chagual (`chagual`) | Roseta de hojas en cinta, espinosas; vara alta con panícula de ramas de punta estéril; flores cerosas amarillo verdosas | chilensis, alpestris (azul verde metálico) |
| 12 | Azulillo (`pasithea`) | Panícula rala de estrellas azul profundo, anteras crema; hojas como pasto | azul |
| 13 | Prados mezclados (`wildMeadow`) | Manchas por especie a lo largo del borde, con la altura de cada una (amapola y aciano arriba, margarita y milenrama al medio, trébol y diente de león abajo) y pasto; un prado chileno (añañuca, azulillo, alstroemeria, capachito) | silvestre, chileno |

Colores: las recetas de la referencia, con lo que aprendió f2 en mocha (rojos hacia un granate o
escarlata, amarillos hacia un dorado: el amarillo de mocha es crema) y variedades que se distingan
(ΔE ≥ 10).

## Medir

`penetration()` en 0 (con `flowers`) en mis páginas, quietas y con viento; CPU p50/p90 bajo 8 ms en
el prado y el macizo; GPU anotada. Las prados de lejos van en tarjeta: si la GPU sube, `lod: "card"`.
