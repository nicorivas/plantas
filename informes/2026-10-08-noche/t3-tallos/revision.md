# t3-tallos: revisión

Revisé la rama `t3-tallos` (aa9404b) buscando que no cumpliera. Miré en el navegador (puerto 5303,
sesión `t3-tallos-revision`, `main` al lado en el 5313 para comparar), en mocha y en latte, y medí
con scripts sobre el esqueleto (ángulos, siluetas, cruces) para no gastar capturas. Arreglé lo que
encontré y lo commiteé en la rama: **95a32d2**. Pruebas: 169 en verde (eran 165; agregué 4).
`npm run check` en verde. Capturas en `capturas/rev/` (r1 a r15).

## Lo que encontré y arreglé

1. **Las palmeras eran helechos.** La kentia (`height` 250) medía 486 px de ancho y 125 de alto, y
   la areca 349 × 149: frondas casi horizontales que salían de un tallo de 25 px, y una de la
   kentia caía hasta el suelo (r1, r2). Una kentia en maceta es una mata más alta que ancha.
   Cambié tres cosas. El tallo pasa a ser un tercio del alto. El pecíolo sube empinado y el raquis
   sale más abierto que él y se arquea, como dice la referencia: «pecíolo casi derecho; raquis que
   sale 20–55° sobre la horizontal y termina 10–30° bajo ella». Las frondas de los tallos de afuera
   se abren hacia su lado; antes se cruzaban con las del vecino y dibujaban un enrejado de raquis
   verde vivo en latte. Además el raquis de la kentia quedó del verde de sus folíolos, y los
   folíolos cuelgan entre 30 y 60° bajo el raquis, como pide la referencia (antes llegaban a 80°).
   Ahora: kentia 365 × 169 y areca 334 × 184 (r5, r13, r14). Lo cubre una prueba (alto ≥ 0,4 del
   ancho y ≥ 0,65 del `height`).
2. **Las rosetas de antes quedaron más derechas que en `main`.** El informe decía «sin volver a
   los tallos demasiado doblados», pero la curva nueva aplanó casi todas. El arco medio del
   pecíolo bajó así: tradescantia de 27° a 9°, maranta de 19° a 10°, fittonia de 17° a 6°,
   peperomia de 11° a 4°, begonia de 12° a 7°, coleus de 9° a 2° y ficus lira de 7° a 1°. El pedido
   era «curvaturas hermosas», y la rama las había quitado. La causa: `sag` se normalizó para un
   tallo horizontal, y un pecíolo de 20–40° carga la mitad de brazo o menos. Con `droop × 3` (antes
   ×1,6) los arcos vuelven al nivel de `main`, y además las hojas viejas se arquean más que las
   nuevas (máximos de 26–53°). La calathea sigue casi derecha (1° de media) y su prueba pasa. Lo
   cubre una prueba nueva: el arco medio de cinco rosetas entre 0,12 y 0,6 rad.
3. **La Monstera de la landing quedó con los pecíolos en V, como rayos rectos** (r10: `main` a la
   izquierda, la rama a la derecha). Con `settle` la base sale más abierta «para llegar igual de
   lejos», y la S no se ve. Le saqué `settle` y le dejé `lift`. Con eso queda como en `main`, con
   algo más de arco (r11). Al espatifilo le pasaba lo mismo: las hojas viejas apuntaban entre −30 y
   −40°, colgando de pecíolos abiertos como alambres. Le saqué `settle` y bajé `hang`, `spread` y
   `droop`. Ahora las hojas van de 6° (las viejas) a 75° (las nuevas), que es como se ve una cuna
   de Moisés (r15).
4. **El helecho por omisión se enderezó.** En `main` las puntas de las frondas iban de 69 a 131°
   desde la vertical; en la rama, de 18 a 96°, con las de afuera sin llegar a arquearse (r12).
   Subí la caída de las frondas de afuera (`sag = curl·(0,5 + 1,3·afuera)`). Ahora van de 32 a
   124°: las del centro erguidas, que es lo nuevo, y las de afuera arqueadas como antes.
5. **El helecho de Boston salía de un punto.** Las 22 frondas nacían de un solo nodo, y Nico ya
   había corregido eso: una planta en maceta es una mata, con brotes repartidos en la tierra.
   Agregué a `fern()` la opción `shoots`, coronas repartidas a lo ancho de la tierra con las
   frondas de afuera en las coronas de afuera. Por omisión es 1, sin consumir azar, así que el
   helecho de siempre queda idéntico. El de Boston usa 4. Con eso y `curl` 2,5, las puntas quedan
   entre 107 y 157° y hay un par de frondas erguidas al centro (la referencia pide colgar a
   120–160°). Lo cubre una prueba.
6. **Lo que se apoya en el borde cortaba la esquina del macetero.** Corrí 40 semillas en dos
   macetas para las 14 especies y aparecieron 48 tramos del helecho de Boston que cruzaban la
   esquina. Los nodos quedaban afuera, así que `penetration()` daba 0, pero el tramo atravesaba el
   macetero. La causa es que `segmentHitsAny` deja pasar un tramo que arranca dentro del margen si
   termina menos hundido. Las frondas y los estolones que corrían por la tierra salían así por la
   esquina. Ahora `clearTurn` también exige que el tramo no cruce la caja sin margen; si arranca
   sobre el borde, que ningún punto del tramo entre. Quedan 0 cruces en las 14 especies × 40
   semillas × 2 macetas. Lo cubre una prueba (Boston, cinta y orquídea).
7. **La orquídea blanca no se veía en latte** (r14: solo se veían los centros naranjos). Ahora
   lleva más rubor en latte (0,4 en vez de 0,12), igual que la espata del espatifilo.
8. **Costo.** Con tres plantas iguales en el lab, cada helecho de Boston costaba unos 2 ms y cada
   kentia unos 2 ms. Bajé el Boston a 18 frondas con paso 5 y las palmeras a 16 folíolos por lado
   (eran 20). Ahora, por planta: kentia y areca ~1,7 ms, Boston ~1,5 ms y un árbol ~1,15 ms. La
   máquina tenía carga 15–19, así que estos números son ruidosos.

## Lo que verifiqué y está bien

- **Penetración 0** en el lab con las 10 nuevas en las nueve formas de macetero de t6 y viento
  1,5, en la demo (cinco posiciones de scroll), en el vivero y en la landing (cuatro posiciones).
- **Demo** alternando con `main` (120 cuadros): mediana de 5,4–5,7 ms en la rama contra 6,1–6,3
  en `main`, con p90 de 7,6 contra 8,2–8,9 y 8.019 nodos contra 8.795. La rama no la encarece.
  **Vivero**: 1,8 ms. **Landing**: entre 1 y 3,5 ms, sin errores en consola.
- Pasto, flores, conífera y enredadera se ven como en `main`, sin tallos sobredoblados (r12).
- La Sansevieria, la zamioculca, el gomero, la Strelitzia (hojas a 61–84° sobre la horizontal) y la
  cinta se reconocen como lo que son (r15).
- No toqué `render/`, `leaves/` ni archivos de otras pistas. Lo que cambié está en `species/`
  (rosette, conifer, foliage, elastica), en `test/tallos.test.ts` y en la sección de t3 del README.

## Lo que queda (demasiado grande o fuera de esta pista)

- **Costo de las palmeras.** Sus folíolos miden más de 22 px (`DETAIL_PX`), así que cada uno se
  dibuja con detalle, uno por uno, cada cuadro: unos 400 por palmera. En una hoja de 4 px de ancho
  el detalle no se ve. Lo que corresponde es que `leaves/build.ts` no marque como detallada una
  hoja angosta (por ejemplo, ancho < 6 px). Ese archivo es de t2, y debería resolverse en la
  integración. Mientras tanto, una página con más de tres o cuatro palmeras se pasa de los 8 ms.
- **El mismo hueco de `segmentHitsAny` en las demás especies.** Lo cerré para lo que se apoya
  (`clearTurn`), pero las especies que se cortan donde topan siguen usando la prueba con margen. En
  las 40 semillas no apareció ningún cruce fuera del Boston. Si aparece, el arreglo es el mismo
  `crossesAny` en `core/geom.ts`.
- **El helecho de Boston queda algo asimétrico** con algunas semillas: una corona carga más
  frondas de un lado. Es aceptable, pero mejoraría repartiendo las frondas por corona.
- Lo que ya anotó el informe sigue pendiente: la espata y el pico de la Strelitzia sin
  concavidad, las flores genéricas de la orquídea y el orden de dibujo entre tonos de tallo.
- **Medición ruidosa.** Los ms son de una máquina con carga de 15 a 19 (otras pistas corriendo). Las
  comparaciones valen porque las hice alternando con `main`; los números absolutos no.
