# Encargo nocturno: plantas, 7 al 8 de octubre de 2026

La librería `plantas` (TypeScript) hace crecer plantas procedurales sobre una página web y las
hace chocar con el DOM. Esta noche se mejora en varias pistas que corren en ramas separadas y se
fusionan al final. Este archivo es lo que todos los agentes necesitan saber; tu prompt te dice
qué parte es tuya.

## Lo que pidió Nico (textual)

> 1. Mejora los troncos y ramas. Me parece que en los árboles podría haber más detalle en los
>    troncos, podrían tener tamaños más realistas, y ramaje también más realista.
> 2. Agrega más variedad de colores a las hojas, dependiendo de la planta.
> 3. Mejora las hojas. Algunas hojas reales son muy bonitas porque las venas son de color
>    distinto que el resto, lo que agrega un hermoso contraste.
> 4. Prueba árboles gigantes, de más de una pantalla de alto.
> 5. Los tallos a veces tienen curvaturas hermosas.
> 6. Agrega cactus.
> 7. Considera suculentas.
> 8. Agrega más variedad de todo: hojas, tallos, troncos, maceteros, especies.
> 9. Busca referencias como inspiración.

## Dónde se trabaja

`W` = `/private/tmp/claude-501/-Users-nico-Life/550c8f5d-242d-4a39-b330-fb6bbc1e5627/scratchpad/taller`

- **El original, `~/Life/nico/proyectos/plantas`, NO SE TOCA.** Se sincroniza a la mañana.
- Taller: `W/plantas`, un repo git propio (rama `main`, commit `base`). Respaldo del original en
  `W/respaldo-original.tgz`.
- Cada pista trabaja en su worktree `W/ramas/<pista>` (rama `<pista>`), que ya trae su
  `node_modules`. Si tu worktree no existe, créalo:
  `git -C W/plantas worktree add W/ramas/<pista> -b <pista> && cp -cR W/plantas/node_modules W/ramas/<pista>/`.
- Notas de cada agente: `W/notas/<pista>/` (`plan.md`, `informe.md`, `revision.md`, `capturas/`).
- Referencias: `W/plantas/referencias/*.md`, las escriben los investigadores al comienzo. Son
  para leer, no para editar (salvo el agente de integración).

## Cómo se corre

- Entrada al proyecto: `README.md` (sobre todo «Decisiones», «Lo medido» y «Archivos»).
- `npm test` (vitest; 65 pruebas al empezar la noche) y `npm run check` (tsc).
- Servidor propio, en tu puerto y en segundo plano, desde tu worktree:
  `nohup npx vite demo --port <puerto> --strictPort > W/notas/<pista>/vite.log 2>&1 &`.
  Al terminar: `lsof -ti :<puerto> | xargs kill`.
- Páginas: `index.html` (demo; el vivero en `#vivero`), `lab.html`
  (`?especie=tree&n=3&opts={"crown":"round"}`, `?especies=monstera,alocasia,banana`,
  `&macetas=cone,bowl` o `&maceta=terracotta`, `&viento=0`, `&seed=2`), `hojas.html` (herbario:
  `?solo=monstera,maple&size=140&tema=latte`) y `tienda.html` (una landing de ejemplo).
  El lab toma la especie por su nombre exportado en `src/index.ts`: lo nuevo hay que exportarlo.
- Navegador: `agent-browser` con una sesión propia (`--session <pista>`):
  `set viewport 1440 900`, `open URL`, `screenshot ruta.png`, `eval 'js'`, `mouse move x y`,
  `set media dark`. Al terminar: `agent-browser --session <pista> close`.
- Medir: en `index.html` el jardín es `window.jardin`; en `lab.html`, `window.garden`.
  `penetration()` tiene que dar 0 en ramas, hojas y caídas; `stats().frameMs` es lo que cuesta
  un cuadro (física y dibujo).
- **Leer imágenes tiene tope: unas 20 por agente.** Arma hojas de contacto (el lab con `n=4` o
  con `especies=a,b,c,d`) en vez de una captura por planta. Guarda las capturas en tus notas.

## Reglas

- Código en el estilo que ya hay: TS, API en inglés, comentarios en español, breves y del porqué.
  Las opciones nuevas son opcionales y lo que existe sigue funcionando: la demo, el vivero y la
  landing usan la API actual.
- Medir antes de afirmar: penetración 0, pruebas verdes y el cuadro dentro del presupuesto. La
  demo corre hoy en unos 4–5 ms por cuadro sin cabeza; ninguna página debería pasar de ~8 ms.
- Agrega pruebas para lo nuevo (`test/`; `test/helpers.ts` tiene mundos falsos para probar sin
  DOM). Si cambias una prueba existente, di por qué en tu informe.
- Lo detallado (corteza, cuerpos de cactus, hojas grandes, maceteros) se pinta una vez como
  sprite o `Path2D` cacheado y se rehace solo cuando la planta crece. Nada de texturas por cuadro.
- Lo que Nico ya corrigió y no debe volver:
  - ramas que bordean una pared en ángulo recto (el tronco anticipa y se va hacia la luz);
  - plantas en maceta con todo saliendo de un punto (son matas, con brotes repartidos en la tierra);
  - tallos doblados en exceso (una calathea real es casi derecha);
  - el puntero empujando fuerte.
- Estética: color plano, paletas Catppuccin (mocha oscura, latte clara), formas realistas con
  defectos. Que se vea bien en los dos temas.
- Realismo con referencias: cuando elijas una forma o un color, que salga de una planta real
  (las referencias de `W/plantas/referencias/` o tu propia búsqueda) y dilo en el informe.
- **No escribas archivos enormes de una sola vez: edita por partes.** Tu respuesta final es un
  resumen de 10 a 15 líneas; el detalle va en tu informe.
- Commits solo en el repo del taller, en tu rama. Nunca en `~/Life` ni en el original.
- Al terminar: `npm test` y `npm run check` en verde, commit en tu rama, informe escrito, y el
  servidor y la sesión de navegador cerrados.

## Archivos por pista (para no pisarse en las fusiones)

| Pista | Es dueña de | Puede tocar con cuidado | No toca |
|---|---|---|---|
| t1-troncos | `species/tree.ts`, `species/colonize.ts`, `species/light.ts`, `skeleton.ts`, el dibujo de ramas en `render/canvas.ts`, `demo/gigante.html` (nueva) | `plant.ts` y `garden.ts` (recorte de lo que no se ve), `render/palette.ts` (colores de corteza) | `leaves/*`, `pot.ts` |
| t2-hojas | `leaves/spec.ts`, `leaves/build.ts`, `leaves/draw.ts` | `plant.ts` (`leafColor`, `dressLeaves`), `render/palette.ts` (tonos de hoja), presets nuevos al final de `species/rosette.ts` | `species/tree.ts`, `pot.ts` |
| t6-macetas | `pot.ts`, `test/pots.test.ts` | `render/palette.ts` (sección de maceteros) | `leaves/*`, `species/*` |
| t3-tallos | `species/rosette.ts`, `species/meadow.ts`, `species/vine.ts`, `species/conifer.ts`, archivos nuevos de especies con hojas | genomas nuevos en `leaves/spec.ts`, en un bloque propio al final de `LEAVES` | `species/cactus.ts`, `species/succulent.ts` |
| t4-cactus | `species/cactus.ts` (nuevo), el dibujo de cuerpos en `render/` (archivo nuevo si se puede) | `render/canvas.ts`, `physics/bend.ts` (rigidez) | `leaves/*` salvo lo mínimo |
| t5-suculentas | `species/succulent.ts` (nuevo), la forma «carnosa» de hoja en `leaves/` | genomas nuevos en `leaves/spec.ts`, en un bloque propio al final de `LEAVES` | `species/rosette.ts`, `species/vine.ts`, `species/cactus.ts` |

Todas agregan sus exportaciones a `src/index.ts`, cada una en su propia línea. Los genomas nuevos
van en un bloque con un comentario de cabecera propio (`// — t3: … —`) para que la fusión sea fácil.
Cada pista documenta lo suyo en el `README.md` del proyecto, en la sección que le corresponde.

## Referencias (los investigadores)

Cada investigador escribe un archivo en `W/plantas/referencias/`, de 150 a 300 líneas, en
español. No es un ensayo: es material para implementar. Para cada forma o especie, lo que se
puede convertir en parámetros (proporciones, ángulos, cuentas, colores en hex que convivan con
Catppuccin, cómo varía dentro de una misma planta), la fuente con su URL y una sección final,
«Qué tomar para plantas», con ideas priorizadas y el archivo de la librería al que van. Antes de
buscar, leer el `README.md` del proyecto para no proponer lo que ya existe.

- `arboles-y-tallos.md`: corteza por especie (abedul, roble, pino, plátano oriental, eucalipto,
  olivo, haya, ficus), alometría real (diámetro contra altura, la regla de Leonardo y el modelo
  de tubos), arquitectura de ramificación (modelos de Hallé–Oldeman, dominancia apical, ángulos
  por orden, caída de ramas largas, zigzag simpodial), raíces y contrafuertes, árboles gigantes
  (secuoya, alerce, araucaria, ceibo, eucalyptus regnans), literatura procedural (Weber y Penn
  1995, colonización de espacio de Runions 2007, Palubicki 2009, The Algorithmic Beauty of
  Plants) y la curvatura de los tallos (elástica, gravitropismo y fototropismo, frondas que se
  arquean, pecíolos en S, varas florales).
- `hojas-y-nervaduras.md`: hojas con nervaduras de color contrastante (Fittonia blanca y roja,
  Maranta de nervio rojo, Alocasia «Polly» y «Frydek», Anthurium clarinervium, Philodendron
  gloriosum y «Birkin», Caladium, Begonia rex, Calathea ornata y orbifolia, Peperomia sandía,
  Tradescantia zebrina, Coleus, Aglaonema, Syngonium), jerarquía de venas (primaria, secundaria,
  reticulado), y el color por especie y dentro de una planta (brotes bronce o claros, hojas
  viejas oscuras o amarillas, haz y envés, sol y sombra, variegados).
- `cactus-y-suculentas.md`: cactus columnares con costillas y brazos (saguaro, quisco chileno
  Echinopsis chiloensis, Cereus), globosos (Echinocactus grusonii, Mammillaria, Copiapoa), de
  paletas (Opuntia), Euphorbia trigona, cactus de pelo blanco, Schlumbergera; areolas, espinas,
  flores. Suculentas: Echeveria (filotaxis de ángulo áureo, pruina, puntas rosadas), Aloe,
  Haworthia, Crassula ovata (jade), Sedum morganianum, Senecio rowleyanus, Agave, Kalanchoe,
  Lithops. Cómo se ven de perfil, que es como las dibuja la librería.
- `especies-y-maceteros.md`: especies de interior y jardín que falten (Sansevieria, cinta
  Chlorophytum, palmeras areca y kentia, Strelitzia, Ficus elastica, Zamioculcas, Spathiphyllum,
  orquídea Phalaenopsis, helecho de Boston, olivo, bonsái, arces japoneses) con su forma vista de
  perfil; y maceteros: formas (hexagonal, acanalado, ánfora con pie, jardinera alta de concreto,
  bandeja de bonsái, kokedama, cajón de madera, esfera de vidrio colgante) y terminaciones
  (esmalte reactivo con chorreado, gres moteado, concreto, negro mate, terrazo, cobre con
  pátina, rayas o lunares pintados, esmalte sumergido a dos tonos).

## Las pistas

### t1-troncos: troncos, ramas y árboles gigantes (pedidos 1, 4 y parte del 8)

- **Detalle del tronco.** Corteza dibujada sobre los segmentos gruesos, distinta por especie:
  fisuras (roble, pino), placas que se desprenden (plátano oriental, eucalipto), lenticelas y
  marcas negras (abedul), lisa y gris (haya, ficus). Color que varía a lo largo: base más
  oscura, ramitas más claras y brotes verdes. Ensanche de raíces en la base, collares donde
  sale una rama, algún nudo. Cacheado: se rehace al crecer, no en cada cuadro.
- **Tamaños realistas.** Grosor del tronco según la altura con alometría real; grosor de cada
  rama según el modelo de tubos (la suma de las áreas de las hijas cerca de la de la madre, con
  el exponente que digan las referencias); ramitas finales con un mínimo creíble; altura de la
  primera rama según la especie.
- **Ramaje realista.** Ángulos que se abren con el orden de la rama, dominancia apical
  (excurrente en coníferas, decurrente en frondosas), caída de las ramas largas por su peso,
  puntas que suben hacia la luz, quiebres simpodiales. Que deje de parecer «una nube de
  colonización». Presets nuevos de árbol con su corteza y su hoja (roble, abedul, olivo
  retorcido, pino piñonero, ciprés columnar, araucaria, alguno chileno como quillay o peumo).
  Los genomas de hoja que falten se pasan como `LeafSpec` en el preset, sin tocar `leaves/`.
- **Árboles gigantes.** Más de una pantalla de alto (2.000 a 3.000 px). Que el paso de
  crecimiento escale con el tamaño para que los nodos no se multipliquen, que no se dibuje lo
  que está fuera de la ventana y que el cuadro se mantenga en presupuesto mientras se hace
  scroll. Una página nueva, `demo/gigante.html`: un artículo largo, de varias pantallas, con un
  árbol gigante que crece a su lado y esquiva los párrafos. Medir el cuadro mientras se hace
  scroll y la penetración.
- Pruebas: el número de nodos acotado en un gigante, la alometría del grosor y que la corteza
  sea determinista con la semilla. Las pruebas de crecimiento que ya existen siguen pasando.

### t2-hojas: color por planta y nervaduras de contraste (pedidos 2, 3 y parte del 8)

- **Color por planta.** Cada genoma o especie tiene su propio rango de color en vez del mismo
  verde de la paleta: verde oscuro brillante (Zamioculcas, Ficus elastica), verde azulado
  glauco (eucalipto), lima (pothos neón), plateado (bandas de la orbifolia), envés morado,
  brotes rojos o bronce. Dentro de una planta: hojas nuevas más claras o bronceadas, viejas más
  oscuras y alguna amarilla, el lado de la luz más claro. La paleta da la base y el genoma la
  corrige, para que siga funcionando en mocha y latte.
- **Nervaduras de contraste.** Venas de un color distinto del limbo, con jerarquía: nervio
  central, secundarias y un reticulado fino en las hojas grandes. Blancas o plateadas (Alocasia
  «Polly», Fittonia blanca, Anthurium clarinervium, Philodendron «Birkin» en rayas), rojas o
  rosadas (Fittonia roja, Maranta en espina de pescado, Caladium, Calathea ornata en pares),
  oscuras sobre claro (algunas begonias). En las hojas detalladas, completo; en las chicas en
  lote, al menos el nervio central en el color de contraste si el genoma lo pide.
- **Genomas nuevos** (al menos 8): fittonia (blanca y roja), maranta, alocasia polly,
  anthurium clarinervium, caladium, begonia rex, philodendron birkin, coleus, tradescantia
  zebrina, peperomia sandía, calathea ornata, calathea orbifolia. Presets de especie para los
  que tengan sentido (al final de `rosette.ts`).
- El herbario (`demo/hojas.html`) los muestra todos. Pruebas: geometría válida de cada genoma
  nuevo (sin autointersecciones, como las que ya hay) y colores distintos entre especies.

### t6-macetas: más maceteros (parte del pedido 8)

- **Formas nuevas** (al menos 6): hexagonal facetado, acanalado, ánfora o urna con pie,
  jardinera alta de concreto, bandeja de bonsái con patas, kokedama (bola de musgo con hilo),
  cajón de madera, autorriego, esfera de vidrio colgante (con la tierra visible por dentro).
- **Terminaciones nuevas** (al menos 6): esmalte reactivo con chorreado, gres moteado, concreto
  con poros, negro mate, terrazo, cobre con pátina, rayas o lunares pintados, esmalte sumergido
  a dos tonos.
- Se respetan las reglas de hoy: el borde de arriba de la caja es la tierra, el macetero es
  sólido para las hojas que caen y se pinta como sprite. Pruebas de caja y de colisión para
  cada forma nueva. Verlas con el lab (`&macetas=…`) en los dos temas.

### t3-tallos: curvaturas hermosas y especies nuevas (pedido 5 y parte del 8)

- **Curvatura.** Tallos y pecíolos como curvas elásticas: arcos que ceden bajo su peso y una
  punta que vuelve hacia la luz, curvas en S suaves, variedad entre los brotes de una misma
  planta (unos más derechos, otros más arqueados). En pecíolos de rosetas, varas florales,
  frondas de helecho, guías de enredadera y hojas de pasto. Sin volver a los tallos demasiado
  doblados: las plantas que en la realidad son erguidas siguen erguidas.
- **Especies nuevas con hojas** (al menos 6): Sansevieria, cinta (Chlorophytum, con estolones y
  plantitas que cuelgan), palmera areca o kentia (frondas pinnadas que se arquean), Strelitzia,
  Ficus elastica, Zamioculcas, Spathiphyllum (con espatas blancas), orquídea Phalaenopsis (vara
  arqueada con flores), helecho de Boston. Usa los genomas de t2, que ya estarán en `main`.

### t4-cactus: cactus (pedido 6)

- **Cuerpos de cactus**: no son ramas con hojas, son volúmenes. Segmentos gruesos con costillas
  que siguen la curva, areolas con espinas (trazos radiales cortos), flores y frutos opcionales,
  sombreado lateral plano. Cacheado como sprite.
- **Formas** (al menos 5): columnar con brazos (saguaro, quisco chileno), globoso (Echinocactus
  dorado, Mammillaria en grupo con lana blanca, Copiapoa), de paletas (Opuntia, con gloquidios),
  Euphorbia trigona (candelabro de tres costillas con hojitas), cactus de pelo blanco,
  Schlumbergera colgante (segmentos planos y flores en las puntas).
- Casi rígidos con el viento. Los brazos esquivan los divs como las ramas de las demás
  especies. Que vayan bien en maceteros (el de barro es el clásico). Pruebas de penetración.

### t5-suculentas: suculentas (pedido 7)

- **Hoja carnosa**: una forma nueva de hoja con grosor (dos tonos y un borde de luz, en plano),
  pruina (un velo azulado claro), puntas rojizas por estrés, ventanas translúcidas (Haworthia),
  dientes en el margen (Agave, Aloe), manchas blancas (Aloe).
- **Especies** (al menos 6), en `species/succulent.ts`, con sus propios generadores: Echeveria
  (roseta compacta de ángulo áureo vista de perfil, hojas que se solapan), Aloe, Haworthia
  (bandas blancas), Agave, Crassula ovata (un arbolito de tallos gruesos y hojas carnosas de
  borde rojo), Sedum morganianum y Senecio rowleyanus (cuelgan del macetero: colas de hojitas,
  collares de perlas), Lithops si alcanza.
- Pruebas de geometría y de penetración. Verlas en maceteros en los dos temas.

### Fusión (después de cada ola)

Fusiona las ramas de la ola en `main`, resuelve los conflictos leyendo las dos intenciones, deja
`npm test` y `npm run check` en verde, mira la demo, el vivero y el lab, mide penetración y
cuadro, y hace commit. Escribe `W/notas/fusion-<n>.md`.

### Integración (al final)

En `main`: lleva todo lo nuevo al vivero (catálogos de plantas, maceteros y terminaciones), a la
demo (una sección o un enlace al árbol gigante, cactus y suculentas en maceta) y a la landing
(`tienda.html`: que muestre la variedad nueva sin dejar de ser verosímil). Actualiza el
`README.md` del proyecto entero y escribe `referencias/README.md`. Deja `npm run sitio` y
`npm run tienda` compilando. No publica nada.

### Revisión final

Ojos nuevos sobre todo, contra los nueve pedidos de Nico: qué se cumplió, qué a medias y qué no,
con evidencia. Arregla lo chico; lo grande lo deja escrito. Escribe `W/notas/revision-final.md`.
