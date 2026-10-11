# b3-guias: enredaderas, pasto, flores, helechos, lo que cae y las sombras

Pista 3 de la tanda B, rama `b3-guias`, puerto 5363. La pista empezó el 8-oct y se pausó dos
veces a pedido de Nico porque el laptop estaba lento. Ese intento dejó casi todo hecho, pero sin
probar ni revisar (commits `afabf3e`, `dca477f` y `2078b4e`). El 10-oct lo retomé: lo revisé, lo
medí, arreglé lo que no cumplía, terminé lo que faltaba y avisé cada planta a medida que quedaba
lista.

## Qué quedó

| Planta o pieza | Cómo es en 3D | Dónde se mira |
|---|---|---|
| **Hiedra** que abraza una tarjeta | El tallo va pegado al borde y ondula apenas en z. Las hojas hacen mosaico: la cara hacia afuera, levantada por el pecíolo, cada una en otro ángulo. Si la tarjeta flota, la hiedra la teje: da la vuelta al canto, cruza por el hueco de atrás y sigue por el borde de enfrente. Las guías cuelgan con fondo y llevan hoja hasta la punta | `guias.html?solo=hiedra` |
| **Hiedra** que trepa por la pared (`climb`) | De tres a cinco guías pegadas a la pared y clavadas a ella, que serpentean y se ramifican. Rodean lo que está pegado a la pared y pasan por el hueco de lo que flota (detrás no echan hojas). Reaparecen arriba | `flota.html` |
| **Pothos** colgado | Las guías salen del borde, caen a plomo y levantan la punta. En z se separan de lo que abrazan: unas quedan más adelante que otras. Una guía que cae detrás de una tarjeta que flota se queda en su hueco y sale por abajo | `guias.html?solo=pothos`, `flota.html` |
| **Pasto** | Macollos dísticos de 2 a 6 hojas, con azimut al azar, repartidos en una franja con fondo sobre la cara de arriba del soporte. Cada hoja es una cinta doblada en V (`grass3d.ts`), con la luz subiendo de la base a la punta | `guias.html?solo=pasto` |
| **Flores** | Las varas se abren también en z (hacia quien mira o hacia la pared), y la flor mira hacia donde apunta su vara. La corola es una taza, no un disco | `guias.html?solo=flores` |
| **Helecho** | Salió de `conifer.ts` a `species/fern.ts` (y se reexporta). Las frondas se reparten en azimut alrededor de la corona: unas vienen hacia quien mira y otras se van hacia la pared. Las pinnas van orientadas en el plano de su fronda | `lab.html?especie=fern&n=3&lado=1`, `guias.html?solo=helecho` |
| **Lo que cae** | Andersen en un plano que precesa: aleteo o tumbo (ya venía de la base). La lámina se flexiona con cada vaivén y se ahueca al secarse en el suelo | `flota.html?viento=1.1&caen=0.6` |
| **Sombras** | `new Garden({ shadow })`: 1 por omisión, 0,5 la mitad, 0 sin sombras ni su pasada. La sombra no cae en la pared bajo el sólido en que se apoya la planta | `?sombra=0.5` en `flota.html` y `guias.html` |
| **Viento** | Ya soplaba con z en la base (`wind.ts`, `out[2]`, ruido que varía con x, y y el tiempo). No lo toqué | — |

Avisé a Plants cinco veces: hiedra, pothos, flores, pasto y helecho, con un commit propio cada una.

## Lo que hice el 10-oct

1. **Revisé lo heredado.** Corrí el check y las pruebas de la pista (48 en verde). Capturé
   `flota.html` y `guias.html` en 3D y en 2D, en mocha y en latte, y medí. Conservé todo el código
   del intento anterior: hacía lo que decía su plan.
2. **`flota.html` tenía penetración 7,5 px** (en 3D y en 2D). La causa era una hoja del árbol que
   nacía detrás de la tarjeta que flota a 90 px, inclinada hacia quien mira. Atravesaba la cara de
   atrás de la tarjeta, y girarla en la página (lo único que hace la física de una hoja colgada) no
   la sacaba. Lo arreglé en la física (`LeafModel.tuck`, `physics/leaves.ts`): si ningún giro
   alrededor de z libera las sondas, la hoja se voltea en z, hacia la pared. Se refleja la punta
   en el plano de la pared y la normal pasa a −M·n, así que la hoja es el espejo exacto de la de
   antes y el haz sigue hacia quien mira. Queda volteada hasta que vuelva a quedar acorralada. Es
   una red de seguridad general (el árbol es de b1, pero esto le sirve a cualquier especie que pase
   por detrás de una tarjeta). Agregué una prueba que falla sin el arreglo.
3. **La sombra de una hoja echada sobre una tarjeta que flota caía sobre su texto.** Las hojas que
   caen se apoyan en la cara de arriba del prisma a cualquier z, y una echada a 150 px de la pared
   le ponía su sombra 60 px más abajo, sobre el texto de la tarjeta. Ahora al echarse sobre una
   tarjeta que flota queda a lo sumo en su cara de delante (`FallingLeaves.land`). De frente y sin
   perspectiva, cambiar su z no la mueve en la página: solo cambia dónde cae su sombra. Con prueba.
4. **La hiedra se veía escarchada en mocha.** Las normales de sus hojas estaban cargadas hacia el
   sol (−0,12; −0,30; 1). De frente al sol una hoja devuelve 1,9 veces su color de paleta en mocha,
   y con las venas claras del genoma la hiedra entera quedaba pálida. Ahora la normal se reparte
   alrededor de quien mira (σ = 0,38, con un sesgo chico hacia arriba): unas hojas dan al sol y
   otras no, y el mosaico se lee como luz y sombra.
5. **Las guías que cuelgan se veían como alambres pelados.** Las hojas estaban (70 % de los nodos),
   pero eran de 5 a 8 px hacia la punta: oscuras sobre mocha, no se veían. Ahora son del 72 al 105 %
   del tamaño, con un 25 % menos en la punta, y salen en el 80 % de los nodos. La guía tiene hoja
   hasta abajo, como una hiedra de verdad (`capturas/hiedra-10oct-antes-despues.jpg`).
6. **Las flores eran discos.** La corola lleva ahora doblez 0,3 y curvatura 0,75 (`leaves3d.ts`),
   así que es una taza que la luz modela.
7. **`guias.html?solo=…`** para mirar una planta sola: es el enlace de cada aviso.
8. Documenté el volteo, la taza y la hoja echada en `ARQUITECTURA-3D.md` (§3, §4 y §6), y
   `flota.html` y `guias.html` en el `README.md`.

## Decisiones y su porqué

- **Voltear en z y no prohibir la hoja al crecer.** Que el árbol no ponga hojas en ese lugar es
  de b1, y cualquier especie con hojas cerca de una tarjeta que flota puede caer en lo mismo con el
  viento. La física es la última línea: el contrato dice que nada queda delante del contenido. El
  volteo es estable: no parpadea, porque solo se deshace si la hoja vuelve a quedar acorralada.
- **La hoja echada se recorta en z en vez de enmascarar la sombra.** La alternativa era una máscara
  en la cara de delante de la tarjeta, pero esa cara tiene que seguir recibiendo la sombra de una
  copa vecina (es la gracia de que flote). Recortar la z de lo que se apoya arriba cuesta nada y no
  se ve.
- **No toqué el tamaño ni el color del genoma de la hiedra** (las hojas amarillas que aparecen en
  latte son la edad del genoma, y también están en 2D). Eso es de b2.
- **Las cuerdas del macetero colgado no se ven en 3D** (en 2D, la red de macramé). Es de b4, que
  tiene `pots3d.ts`; lo dije en el aviso del pothos.

## Qué tomé de cada referencia

- `referencias/arquitectura-3d.md` §6 (pasto): los macollos dísticos con azimut al azar, las hojas
  de afuera más abiertas, la caída de la punta como ∝ largo³ (largo elastogravitatorio).
- §7 (enredaderas): el mosaico foliar de la hiedra (las hojas con la cara hacia afuera, cada una en
  otro ángulo chico), las guías del pothos, los zarcillos como hélice a la derecha (el 92 % de las
  volubles, Edwards y otros 2007).
- §9 (lo que cae): Andersen, Pesavento y Wang 2005: aleteo contra tumbo, las velocidades de su
  tabla 1 como objetivo y el plano de caída que precesa (Auguste y otros 2013). Ya estaba en la base;
  el intento anterior le agregó la flexión de la lámina.
- `referencias/render-3d.md` §1: los dos soles (el que sombrea y el que da la sombra). Por eso la
  sombra bajo un sólido se calcula con `toShadow` y el brillo de la hiedra con `toSun`.

## Medidas

En el M2 con la GPU real (ANGLE Metal, Apple M2), 1440 × 900 a DPR 1, la máquina a carga 3–4.
CPU = `frameMs`, mediana / p90 de 4 s cuadro a cuadro. GPU = consulta de tiempo. Penetración =
el máximo, medido cada 4 cuadros (`revision-base/medir/muestra-scroll.js`).

| Página | 3D: CPU | 3D: GPU | 2D: CPU | Penetración |
|---|---|---|---|---|
| `flota.html`, al empezar | 2,6 (un cuadro) | 2,5 | 7,1 | **7,5** (hojas) |
| `flota.html` | 2,9 / 4,6 | 2,5 / 2,7 | 6,7 / 7,9 | 0 |
| `flota.html?sombra=0` | 2,8 / 4,9 | 1,3 / 2,1 | — | 0 |
| `guias.html` | 2,2 / 5,5 | 1,9 / 4,1 | 4,7 / 5,7 | 0 |
| Demo, scroll 1.200 px | 3,9 / 7,4 | 2,4 / 5,8 | — | 0 |
| Vivero | 1,5 / 3,1 | 1,6 / 3,7 | — | 0 |
| `flota.html?viento=1.1&caen=0.6` (700 hojas en el aire) | — | — | — | 0 |

Todo dentro del presupuesto de ~8 ms. `shadow: 0` baja la GPU de `flota.html` a la mitad
(32 → 18 llamadas). La penetración dio 0 también en cada captura suelta (`?solo=…` en los dos temas
y en 2D).

Pruebas: `npm test` 391 en verde (14 archivos), `npm run check` en verde. `test/guias.test.ts` tiene
27: las del intento anterior (la hiedra que trepa pasa por detrás de la tarjeta que flota y rodea la
pegada, la que abraza la teje sin entrar, las guías del pothos se mecen en el hueco sin entrar, ni sus
hojas, el pasto y las flores en franjas con fondo, las cintas, la sombra bajo el sólido y el helecho
en volumen) y dos nuevas: la hoja acorralada que se voltea (quieta y con viento) y la hoja que se
echa sobre una tarjeta que flota.

## Antes y después

- `capturas/flota-10oct-antes-despues.jpg`: `flota.html` en mocha y latte, el 10-oct al empezar
  (arriba) y al terminar (abajo).
- `capturas/hiedra-10oct-antes-despues.jpg`: la hiedra que teje su tarjeta, antes (izquierda) y
  después (derecha), en mocha y latte. Las guías tienen hoja hasta abajo.
- `capturas/pothos-3d-latte-2d-flota.jpg`, `flores-3d-2d.jpg`, `pasto-3d-latte.jpg`,
  `helecho-3d-latte-2d.jpg`: cada planta lista, en 3D contra 2D.
- `capturas/caen-tres-cuadros.jpg`: tres cuadros seguidos con viento fuerte. Las hojas que caen se
  ven de canto, de cara y ladeadas, cada una con su sombra.
- Del intento anterior (8-oct, la base contra la pista): `flota-antes-despues.jpg`,
  `guias-antes-despues.jpg`, `pasto-antes-despues.jpg`, `hojas-que-caen.jpg` y
  `sombra-bajo-el-suelo-antes-despues.jpg`.

## Archivos ajenos que toqué

La edición más chica posible en cada uno:

- `render3d/leaves3d.ts` (de b2): las flores miran hacia donde apunta su vara (el intento anterior),
  su luz de sol × 0,6 para que los pétalos claros no se quemen en mocha, y la corola en taza (hoy).
  Son unas 20 líneas, solo en el tramo de las flores.
- `render3d/plant3d.ts` (sin dueño): `buildBlades` para el pasto y la flexión de la hoja que cae.
- `species/types.ts`: `Look.blades`, opcional.
- `species/conifer.ts` (la función `conifer` es de b1): solo saqué el helecho a `fern.ts` y lo
  reexporté. **Al fusionar puede chocar** con lo que b1 hizo en `conifer.ts`: lo de b1 es la
  conífera y lo mío es haber sacado el helecho.
- `physics/leaves.ts`: lo que cae es mío; el volteo en z está en `LeafModel` (las hojas colgadas),
  que es compartido.
- `garden.ts` (la opción `shadow`) y `renderer3d.ts` (`shadow`, `shadowBelow`, `maskQuads`), de la
  columna «con cuidado».
- `test/tres-d.test.ts`: el pasto ya piensa en 3D; la prueba de «lo que no piensa en 3D» usa
  `grass({ depth: 0 })`.

## Pendientes

- **El árbol de `flota.html` es `tree()` de la base.** Con el de b1 (racimos) habrá que mirar de
  nuevo la penetración y el hueco de su tarjeta al fusionar.
- **Las cuerdas del pothos colgado en 3D** (b4).
- Las hojas amarillas de la hiedra en latte vienen de la edad del genoma (b2). Se ven igual en 2D.
- **El tejido de la hiedra que abraza (`guias.html`) se nota poco de frente.** Por definición lo
  que cruza por detrás no se ve, y lo que lo delata es que la hiedra sigue por el borde de enfrente.
  Donde se luce el paso por detrás es `flota.html`, con la hiedra que trepa y las guías del pothos.
- La sombra de una hoja que cae, libre en el aire delante y arriba de una tarjeta que flota, sí cae
  sobre la cara de la tarjeta. Es lo que pide el encargo (la cara de delante recibe sombras), pero es
  sombra sobre texto, breve.
- Las hojas de las flores siguen en el plano de su vara (sin `leafPose`). Se ven bien de frente; no
  lo cambié.
- Lo de la tanda C (suavidad): los bordes de las cintas del pasto delgadas a veces se ven
  entrecortados.
