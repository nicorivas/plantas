# t3-tallos: informe

Rama `t3-tallos`, sobre `main` después de la primera fusión (t1, t2, t6). Pedidos 5 («los
tallos a veces tienen curvaturas hermosas») y parte del 8 (más especies).

## Qué hice

1. **Una curva para todos los tallos** (`src/species/elastica.ts`, nuevo). `elastica(n, {lean,
   settle, sag, load, taper, lift, liftFrom})` da el ángulo de cada tramo desde la vertical de la
   planta. Tres términos: enderezamiento con propiocepción (`A0·e^(−s/Lc)`), caída por peso
   (curvatura `M/EI`, `EI ∝ r⁴`, peso ∝ r², carga en la punta, resuelto por punto fijo porque la
   forma cambia los brazos) y la punta que vuelve a la luz (la S). `sag` está normalizado para que
   signifique lo mismo con cualquier `taper` y `load`: lo que bajaría la punta de un tallo
   horizontal. `varied` le da a cada brote ±30 %. `clearTurn` deja que un tallo se apoye en el
   borde del macetero y pase por encima en vez de cortarse.
2. **Aplicada a lo mío**:
   - `rosette()`: los pecíolos usan la curva (opciones nuevas `settle`, `load`, `lift`, `vary`).
     Si se endereza, la base sale más abierta para que la hoja llegue igual de lejos. Monstera con
     `settle 1.4, lift 0.25` (S que cede a la lámina); alocasia `settle 0.4` (codo y derecho);
     anthurium y caladio `settle 0.5`. La calathea sin `settle`: sigue casi derecha.
   - `grass()`: base derecha, punta que cae ∝ largo³ (`droop`). Pasto corto casi igual que antes;
     alto, como una fuente.
   - `flowers()`: S suave (la flor carga y la punta sube) y un 12 % que cabecea (`nod`).
   - `fern()`: las del centro erguidas, las de afuera arqueadas por su peso; báculos al centro
     (`croziers`, enrollados de la base a la punta, con pinnas chicas); opciones nuevas `leaf`,
     `pinna`, `lift`, `drape`, `runners`.
   - `vine()`: las guías salen del borde hacia afuera, cuelgan y levantan la punta.
   - `conifer()`: `upturn`, la punta de las ramas sube en el último tercio.
   - `growRosette()`: el cuerpo de `rosette()` separado, para hacer crecer una roseta dentro de
     un esqueleto ajeno.
3. **Diez especies nuevas** (`src/species/foliage.ts`, nuevo): `sansevieria`, `spiderPlant`
   (estolones con plantitas y raicillas), `areca` y `kentia` (`palm`), `zamioculcas`,
   `strelitzia` (flor en pico con cresta naranja y flecha azul), `rubberPlant` (estípula roja),
   `peaceLily` (espatas y espádice), `orchid` (vara arqueada con flores y botones, raíces aéreas)
   y `bostonFern`. Lo que no es hoja se arma con nodos de tallo de otro tono y grosor variable; el
   espádice, con flores sin pétalos para que quede encima. No toqué `render/`.
4. **Ocho genomas** en un bloque `// — t3 —` al final de `LEAVES`: `sansevieria` (bandas con el
   dibujo `bands` sobre secundarias casi transversales), `chlorophytum` (franja crema hecha con el
   nervio central ancho en color de contraste), `areca`, `kentia`, `strelitzia`, `spathiphyllum`,
   `phalaenopsis`, `nephrolepis`. Los vi en el herbario (`capturas/herbario-t3.png`).
5. Exportaciones en `src/index.ts` (una línea propia), sección «Tallos y especies de interior» en
   el `README.md`, pruebas en `test/tallos.test.ts` (11).

## Qué tomé de cada referencia

- `arboles-y-tallos.md` §6: el modelo de Bastien (A0, Lc, el número B; erguidas con A0 chico y Lc
  corto), `M/EI` con `EI ∝ r⁴` y la carga en la punta, la S de Jirasek–Prusinkiewicz–Moulia, la
  variedad ±30 % por brote, y por órgano: pecíolo con codo abajo (alocasia), calathea erguida, vara
  floral que sube recta y se arquea por el peso (orquídea), la amapola que cuelga el botón (`nod`),
  la fronda que se desenrolla de la base a la punta (báculos), el helecho de Boston que cuelga, la
  hoja de pasto que cae cuando pasa su largo elastogravitatorio (∝ largo³).
- `especies-y-maceteros.md`: proporciones y cuentas en px de cada especie (Sansevieria 3–6
  rosetas, 0–12° al centro y 10–25° afuera, nuevas al centro y más altas; cinta con 2–5 varas que
  caen en catenaria con plantitas de 6–10 hojitas y 2–3 raicillas; areca de pecíolo amarillo y
  folíolos en V, más largos en el tercio medio; kentia de folíolos colgantes y raquis que termina
  bajo la horizontal; Strelitzia en abanico, espata a 80–100° de la vara, sépalos naranjos y
  pétalos azules; gomero con hojas a 60–100° del tallo y estípula roja de 15–30 px; Zamioculcas con
  pecíolo hinchado y manchado, 6–8 pares, nuevas cerradas contra el eje; espatifilo con varas más
  altas que las hojas y espata que se pone verde con la edad; Phalaenopsis con vara derecha hasta
  ~55 % y luego un arco de 40–80°, flores que se achican hacia la punta y 2–3 botones, raíces gris
  plata de punta verde; Boston con frondas que cuelgan 120–160° y estolones). Los colores, con los
  tonos con nombre que ya existen en la paleta (`dark`, `glaucous`, `chartreuse`, `cream`, `flame`,
  `burgundy`, `redYoung`…), elegidos para acercarse a los hex de la referencia.

## Medidas

| Qué | Resultado |
|---|---|
| `npm test` | 165 pruebas en verde (146 al empezar; 11 nuevas en `tallos.test.ts` y 8 casos nuevos de geometría, uno por genoma) |
| `npm run check` | en verde |
| Lab, 5 nuevas (sansevieria, cinta, areca, zamioculca, orquídea), mocha | penetración 0 (ramas, hojas, caídas); 3,9 ms mediana, 5,2 p90 |
| Lab, 5 nuevas (kentia, Strelitzia, gomero, espatifilo, Boston), latte | penetración 0; 5,6 ms mediana, 10,5 p90 (la máquina estaba compartida con las otras pistas) |
| Lab, rosetas de antes (Monstera, alocasia, calathea, banano, tradescantia, helecho) | penetración 0; 3,2 ms mediana |
| Por especie, sola en el lab | palmeras ~1,6 ms (unos 480 folíolos detallados), zamioculca 0,7, cinta y Sansevieria 0,3 |
| Demo (`index.html`) alternando con `main` en el mismo puerto | rama 6,6 y 7,7 ms; `main` 8,2 ms. Penetración 0. La máquina estaba cargada: no hay diferencia atribuible a esta rama |

## Capturas (`capturas/`)

- Antes: `antes-rosetas.png`, `antes-borde.png`.
- Después, mismas URL: `despues-rosetas.png`, `despues-borde.png` (este último no lo miré: es la
  misma URL que `w4.png`, que sí revisé, con la altura por omisión).
- Especies nuevas: `despues-nuevas-1-mocha.png`, `despues-nuevas-2-latte.png`; herbario de los
  genomas: `herbario-t3.png`. Las `w*.png` son las iteraciones.

## Pruebas existentes

No cambié ninguna. La de la calathea (< 0,3 rad de la raíz a la hoja) sigue pasando porque la
calathea no usa `settle`.

## Pendiente

- La espata y el pico de la Strelitzia son trazos de grosor variable: se leen bien de lejos, pero
  no tienen la concavidad ni el borde rojizo del pico. Hacerlos bien pide una forma propia en
  `render/` (o que las hojas admitan un color por hoja), que no era mío.
- El orden de dibujo entre tonos de tallo depende del orden en que el lienzo vio cada grosor por
  primera vez; por eso el espádice va como flores. Si alguna otra pieza se superpone, puede quedar
  debajo.
- Las palmeras son las especies más caras (~1,6 ms cada una): unos 480 folíolos detallados. Si el
  vivero las pone junto a muchas otras, bajar `leaflets`.
- Las flores de la orquídea son las genéricas de cinco pétalos; el labelo es solo el centro.
- En latte la espata blanca necesita más verde para verse sobre el fondo claro (lo resolví por el
  nombre de la paleta; una paleta propia clara tendría el mismo problema).
- Integración (no mío): llevar las especies nuevas al vivero y a la landing.
