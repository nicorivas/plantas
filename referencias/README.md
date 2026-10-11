# referencias

Lo que se investigó antes de la noche del 7 al 8 de octubre de 2026, cuando la librería ganó
cortezas, árboles con nombre y gigantes, hojas de color, tallos curvos, especies de interior,
cactus, suculentas y maceteros. Son material para implementar, no ensayos: cada forma o
especie trae lo que se vuelve parámetro (proporciones, ángulos, cuentas, colores en hex que
conviven con Catppuccin, cómo varía dentro de una misma planta) con la fuente y su URL, y al
final una sección «Qué tomar para plantas» con ideas por prioridad y el archivo al que van.

Se leen, no se editan: si un número cambia en el código, el código dice por qué. Lo que no
tiene fuente está marcado como observación o derivación de quien lo escribió.

| Archivo | Qué trae | Dónde terminó |
|---|---|---|
| `arboles-y-tallos.md` | §1 alometría (esbeltez por especie, Weber y Penn, la regla de Leonardo y el modelo de tubos); §2 el pie: ensanche de raíces, contrafuertes, collares y nudos; §3 corteza por especie, con colores; §4 arquitectura del ramaje (Hallé y Oldeman, excurrente o decurrente, ángulos por orden, verticilos, colonización de Runions, Palubicki); §5 árboles gigantes (secuoya, *E. regnans*, alerce, araucaria); §6 la curvatura de los tallos (Bastien, Jirasek–Prusinkiewicz–Moulia, `M/EI`) | `species/architecture.ts`, `species/trees.ts`, `render/bark.ts`, `demo/gigante.html` (t1); `species/elastica.ts` (t3) |
| `hojas-y-nervaduras.md` | Jerarquía de las venas (Murray, Runions 2005, el reticulado barato); por especie, las venas de contraste de la fitonia, la maranta, la alocasia Polly y Frydek, el anthurium clarinervium, el Philodendron gloriosum y Birkin, el caladio, la begonia rex, las calatheas, la peperomia sandía, la Tradescantia, el coleus y el syngonium; recetas Catppuccin lámina/vena con su contraste; el color dentro de una planta (brotes, vejez, haz y envés, sol y sombra). Los colores salen de patentes en códigos RHS, fotos medidas y recetas | `leaves/spec.ts`, `leaves/build.ts`, `leaves/draw.ts`, `render/palette.ts` (`leafTone`), los presets al final de `species/rosette.ts` (t2) |
| `cactus-y-suculentas.md` | §1 el cuerpo con costillas visto de perfil (cresta y valle, tonos por la normal, areolas y espinas proyectadas); §2 columnares (saguaro, quisco, viejito); §3 globosos, paletas, candelabro y colgante (barril, Mammillaria, Copiapoa, Opuntia, trigona, Schlumbergera); §4 suculentas en roseta 3D proyectada y la hoja carnosa (Echeveria, aloe, Haworthia, agave, jade, cola de burro, collar de perlas, Lithops); §5 colores en mocha y latte; §6 cómo lo hacen otros generadores (Infinigen); §7 qué tomar | `species/cactus.ts`, `render/body.ts` (t4); `species/succulent.ts`, `leaves/fleshy.ts` (t5) |
| `especies-y-maceteros.md` | Parte 1, especies vistas de perfil con sus cuentas y colores: Sansevieria, cinta, areca, kentia, Strelitzia, gomero, zamioculca, espatifilo, orquídea, helecho de Boston, olivo, bonsái y arce japonés. Parte 2, maceteros: formas (hexagonal, acanalado, urna de Anduze, jardinera alta, bandeja de bonsái, kokedama, cajón, autorriego, esfera de vidrio) y terminaciones (esmalte reactivo, gres moteado, concreto, negro mate, terrazo, cobre, pintado, sumergido) | `species/foliage.ts` (t3); `pot.ts` y la sección de maceteros de `render/palette.ts` (t6); las parejas de planta y macetero del vivero (`demo/index.html`) |
| `render-3d.md` | Para el paso a 3D (tanda A, 8-oct): escena y luz calibradas con la paleta en three.js r186, normales esféricas del follaje, oclusión del interior de la copa, contraluz, atlas de hojas con mipmaps de cobertura y alfa a cobertura, hojas instanciadas que se doblan, ramas como tubos que leen la pose de una textura, viento en el sombreador, sombras sobre el lienzo transparente y tarjetas que tapan; con EZ-Tree, SpeedTree, Crysis, Ghost of Tsushima y Horizon Zero Dawn | La base 3D (`render3d/`, propuesta) |
| `tabla-de-arboles.md` | La tabla de árboles legible, generada desde `src/species/tree-table.ts` (no se edita a mano): por especie, su modelo de Hallé y Oldeman con la página de Hallé, Oldeman y Tomlinson 1978, los rasgos del modelo, la forma que mueve el generador, y de dónde sale cada valor (medido, de la literatura, del género o estimado) | `species/tree-table.ts`, `species/trees.ts` (11-oct) |
| `arquitectura-3d.md` | Para el paso a 3D (tanda A, 8-oct): filotaxis y divergencia por especie, ejes ortótropos y plagiótropos, el giro de las ramas alrededor de la madre con un marco de transporte paralelo (Honda, `$`, tropismo), la inclinación de las hojas medida por especie (138 especies, Chianucci 2018) y la torsión del pecíolo, la luz de una página con pared, copas en volumen apartadas de la pared, verticilos y araucarias, abanicos, palmeras y pasto, enredaderas volubles (mano, grosor del soporte, pasar por detrás de una tarjeta), cactus en estrella, y cómo cae una hoja (aleteo, tumbo y precesión, con el modelo de Andersen 2005) | `skeleton.ts`, `species/` (`architecture.ts`, `colonize.ts`, `light.ts`, `trees.ts`, `conifer.ts`, `rosette.ts`, `vine.ts`, `cactus.ts`), `physics/leaves.ts` (propuesta) |

## Lo que se tomó y lo que no

Cada pista dejó en su sección del `README.md` del proyecto qué números salen de qué
referencia y dónde se apartó, con su razón (por ejemplo: el cobre de mocha de la referencia se
leía como barro y se oscureció; la orbifolia se apagó porque la receta era muy dura en plano;
el agave se ensanchó a 0,17 porque más angosto parecía pasto).

Ideas de las secciones «Qué tomar» que quedaron sin hacer:

- Árboles: la memoria de tubos (ramas caídas que siguen contando en el grosor), los troncos
  reiterados de la secuoya, las ramas desprendidas con muñón, la luz repartida por rama de
  Palubicki para que la copa deje de tener algo de peine.
- Hojas: la Aglaonema, los coleus en anillos, el caladio blanco al sol y rosado a la sombra,
  la Birkin que revierte a blanca o cobriza.
- Cactus: las costillas que se agregan al engordar (la dislocación en Y), la Copiapoa de
  vivero sin cera, los tubérculos de Fowler 1992, los brazos que vienen hacia quien mira.
- Suculentas: la Kalanchoe tomentosa y la flor acampanada de la echeveria.
- Especies: el bonsái como especie propia (hoy es un árbol chico en la bandeja).
