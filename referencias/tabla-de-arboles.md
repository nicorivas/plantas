# La tabla de árboles

Generada desde `src/species/tree-table.ts` (con `TABLA=referencias/tabla-de-arboles.md npx vitest run test/zz-tabla.test.ts`): no se edita a mano.
Cada valor lleva de dónde sale: ● medido en árboles reales, ◐ de la literatura para la especie, ◔ de la literatura para el género, ○ estimado a ojo.

## Arquitectura (Hallé y Oldeman)

| Árbol | Modelo | Tronco | Ejes | Crecimiento | Flor | Adulto | Ramas por piso |
|---|---|---|---|---|---|---|---|
| Roble (*Quercus robur*) | Rauh ◔ | monopódico ◔ | ortótropas ◔ | rítmico ◔ | lateral ◔ | decurrente ◐ | 1 ◔ |
| Abedul (*Betula pendula*) | sin dato ○ | simpódico ◔ | ortótropas ○ | rítmico ○ | lateral ○ | excurrente ○ | 1 ○ |
| Olivo (*Olea europaea*) | sin dato ○ | simpódico ○ | mixtas ○ | rítmico ◐ | lateral ◐ | decurrente ○ | 1 ○ |
| Pino piñonero (*Pinus pinea*) | Rauh ◔ | monopódico ◔ | ortótropas ◔ | rítmico ◔ | lateral ◔ | decurrente ○ | 1 ◔ |
| Ciprés (*Cupressus sempervirens 'Stricta'*) | sin dato ○ | monopódico ○ | ortótropas ○ | continuo ○ | lateral ○ | excurrente ○ | 1 ○ |
| Araucaria (*Araucaria araucana*) | Rauh ◐ | monopódico ◐ | ortótropas ◐ | rítmico ◐ | lateral ○ | excurrente ○ | 5 ○ |
| Quillay (*Quillaja saponaria*) | sin dato ○ | monopódico ○ | ortótropas ○ | continuo ○ | terminal ○ | decurrente ○ | 1 ○ |
| Peumo (*Cryptocarya alba*) | sin dato ○ | monopódico ○ | ortótropas ○ | continuo ○ | lateral ○ | decurrente ○ | 1 ○ |
| Plátano oriental (*Platanus orientalis*) | sin dato ○ | simpódico ◔ | ortótropas ○ | rítmico ○ | lateral ○ | decurrente ○ | 1 ○ |
| Haya (*Fagus sylvatica*) | Troll ◐ | simpódico ◐ | plagiótropas ◐ | rítmico ○ | lateral ○ | excurrente ○ | 1 ○ |
| Secuoya costera (*Sequoia sempervirens*) | Massart ◐ | monopódico ◐ | plagiótropas ◐ | rítmico ◐ | lateral ○ | excurrente ○ | 1 ○ |
| Fresno de montaña (*Eucalyptus regnans*) | Attims ◐ | monopódico ◐ | ortótropas ◐ | continuo ◐ | lateral ◐ | decurrente ○ | 1 ○ |
| Sauce llorón (*Salix babylonica*) | sin dato ○ | simpódico ◔ | mixtas ○ | rítmico ○ | lateral ○ | decurrente ○ | 1 ○ |
| Arce japonés (*Acer palmatum*) | Rauh ◔ | monopódico ◔ | ortótropas ◔ | rítmico ◔ | lateral ◔ | decurrente ○ | 1 ◔ |
| Cerezo (*Prunus serrulata*) | Troll ◔ | simpódico ◔ | plagiótropas ◔ | rítmico ○ | lateral ○ | decurrente ○ | 1 ○ |
| Abeto (*Abies alba*) | Massart ◐ | monopódico ◐ | plagiótropas ◐ | rítmico ◐ | lateral ○ | excurrente ◐ | 1 ○ |

## Forma (lo que mueve el generador)

La del árbol que crece solo, en un parque, un jardín o un potrero: la que dibuja la librería.
Fuste: fracción del alto sin ramas. Ángulos: de las ramas madre con el tronco, abajo y arriba. Caída y vuelta: cuánto bajan las ramas por su peso y cuánto vuelven las puntas hacia la luz. Esbeltez: alto sobre diámetro. Horquetas: en cuántas ramas gruesas se abre el tronco de un decurrente y su ángulo con la vertical. Reiteración: qué parte de la copa va en cúpulas propias de las ramas gruesas.

| Árbol | Generador | Copa | Fuste | Ángulos | Niveles | Caída | Vuelta | Zigzag | Esbeltez | Leonardo | Horquetas | Reiteración |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Roble | `tree()` | extendida ○ | 0,2 ○ | 70° / 40° ○ | 4 ○ | 0,7 ○ | 0,6 ○ | 0,12 | 16 ○ | — | 4 a 22–55° ○ | 0,6 ◐ |
| Abedul | `tree()` | llama ○ | 0,2 ○ | 55° / 30° ○ | 10 ○ | 0,5 ○ | 0,2 ○ | — | 38 ○ | — | — | — |
| Olivo | `tree()` | extendida ○ | 0,3 ○ | 58° / 34° ○ | 5 ○ | 0,35 ○ | 0,5 ○ | 0,14 | 9 ○ | 1,8 | — | — |
| Pino piñonero | `tree()` | sombrilla ○ | 0,58 ○ | 52° / 36° ○ | 4 ○ | 0,2 ○ | 0,35 ○ | — | 33 ○ | — | — | — |
| Ciprés | `tree()` | columnar ◐ | 0,03 ○ | 18° / 9° ○ | 18 ○ | 0,05 ○ | 0,5 ○ | 0 | 30 ○ | — | — | — |
| Araucaria | `tree()` | sombrilla ○ | 0,55 ○ | 96° / 80° ○ | 6 ○ | 0,25 ○ | 1,1 ○ | 0 | 23 ○ | — | — | — |
| Quillay | `tree()` | redonda ○ | 0,15 ○ | 62° / 36° ○ | 6 ○ | 0,5 ○ | 0,1 ○ | — | 22 ○ | — | — | — |
| Peumo | `tree()` | redonda ○ | 0,22 ○ | 56° / 30° ○ | 7 ○ | 0,4 ○ | 0,5 ○ | — | 26 ○ | — | — | — |
| Plátano oriental | `tree()` | redonda ○ | 0,24 ○ | 64° / 30° ○ | 7 ○ | 0,55 ○ | 0,5 ○ | — | 30 ○ | — | — | — |
| Haya | `tree()` | redonda ○ | 0,2 ○ | 70° / 40° ○ | 9 ○ | 0,55 ○ | 0,4 ○ | 0,1 | 32 ○ | — | — | — |
| Secuoya costera | `tree()` | cónica ○ | 0,42 ○ | 104° / 72° ○ | 30 ○ | 0,7 ○ | 0,8 ○ | 0,04 | 24 ○ | 1,85 | — | — |
| Fresno de montaña | `tree()` | redonda ○ | 0,62 ○ | 48° / 28° ○ | 6 ○ | 0,5 ○ | 0,5 ○ | 0,08 | 35 ○ | 2,1 | — | — |
| Sauce llorón | `tree()` | llorona ○ | 0,18 ○ | 50° / 30° ○ | 6 ○ | 0,45 ○ | -0,4 ○ | — | 25 ○ | 2,7 | — | — |
| Arce japonés | `tree()` | extendida ○ | 0,2 ○ | 72° / 42° ○ | 6 ○ | 0,5 ○ | 0,5 ○ | 0,08 | — ○ | — | — | — |
| Cerezo | `tree()` | redonda ○ | 0,26 ○ | 62° / 32° ○ | 6 ○ | 0,6 ○ | 0,6 ○ | 0,07 | — ○ | — | — | — |
| Abeto | `conifer()` | cónica ○ | 0 ○ | 90° / 90° ○ | 0 ○ | 0,5 ○ | 0,5 ○ | — | — ○ | — | — | — |

## En bosque (`fromTable(id, "forest")`)

El mismo árbol crecido en bosque o en arboleda: compite por luz, y su copa sale angosta y alta, de ramas que suben. Lo medido en árboles escaneados, que crecieron así, va aquí. Solo lo que cambia; lo demás, como el solitario.

- **Roble**: angles 63° / 80° ●, scaffolds 7 ○, divergence 90° ●, droop 0,37 ●, upturn 0,45 ●, slender 33 ●, forks 3 ○, forkAngle 17° / 31° ○, trunkTop 0,32 ○, reiteration 0 ○; ancho 172 px para 360 de alto.
- **Haya**: angles 55° / 50° ●, divergence 110° ●, droop 0,62 ●, upturn 1,45 ●, bole 0,46 ●, slender 68 ●; ancho 106 px para 380 de alto.

## Fuentes y notas

**Roble** (*Quercus robur*): 8 de 21 valores con fuente.

- `angles` ○ — solitario: las ramas madre bajas casi horizontales
- `droop` ○ — la S de las ramas bajas de un roble solitario
- `upturn` ○ — ver `droop`
- `model` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 227: «probablemente la mayoría de las especies de Quercus tienen este modelo»; PR2000 también
- `trunk` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — definición de Rauh, p. 221
- `axes` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `growth` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `flowering` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221: flor siempre lateral
- `adult` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 226: «casi imposible encontrar un fresno, roble o arce que siga exacto el modelo»: el adulto se bifurca y reitera
- `tier` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `slender` ○ — más grueso que el 28 de Weber y Penn (roble negro de California): un roble solitario engruesa (uno de campo de 20 m y 1,2 m de diámetro da 17; uno viejo, ~8)
- `forks` ○ — el tronco de un roble solitario se abre bajo en 3 a 5 ramas gruesas (decurrente por reiteración, HOT p. 226)
- `reiteration` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 226: el adulto reitera el modelo; la parte de la copa, estimada
- en bosque, `angles` ● Calders y otros 2022, Wytham Woods: 19 Quercus robur escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/7307956) — da ramas madre a 59° del tronco abajo y 79° arriba; los robles medidos, 67° y 81°
- en bosque, `divergence` ● Calders y otros 2022, Wytham Woods: 19 Quercus robur escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/7307956) — da 82° entre ramas madre seguidas; los medidos, 92°
- en bosque, `droop` ● Calders y otros 2022, Wytham Woods: 19 Quercus robur escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/7307956) — con la vuelta: las puntas de las ramas madre suben 30°; las medidas, 19°
- en bosque, `upturn` ● Calders y otros 2022, Wytham Woods: 19 Quercus robur escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/7307956) — ver `droop`
- en bosque, `slender` ● Calders y otros 2022, Wytham Woods: 19 Quercus robur escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/7307956) — 33 (27–40)
- en bosque, `crown` ● Calders y otros 2022, Wytham Woods: 19 Quercus robur escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/7307956) — copa de 0,31 del alto: el ancho de 172 px para 360 de alto da 0,34 en la medida
- en bosque, `scaffolds` ○ — los de antes de calibrar
- en bosque, `forks` ○ — las de la copa extendida
- en bosque, `forkAngle` ○ — las de la copa extendida
- en bosque, `trunkTop` ○ — el de la copa extendida
- en bosque, `reiteration` ○ — sin cúpulas: así estaba calibrado; en bosque reitera menos

**Abedul** (*Betula pendula*): 1 de 17 valores con fuente.

- `model` ○ — sin modelo en la literatura revisada; HOT pone a su pariente Alnus incana en Attims (p. 231)
- `trunk` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 56: Betula es «seudomonopódico»: parece un eje, pero cada año lo continúa una yema lateral
- `adult` ○ — líder casi hasta arriba
- `slender` ○ — 35–40, estimación de referencias/arboles-y-tallos.md

**Olivo** (*Olea europaea*): 2 de 18 valores con fuente.

- `model` ○ — sin fuente que lo asigne; Rauh es probable (crecimiento rítmico, flores axilares)
- `growth` ◐ Mezghani y otros 2007 (https://revues.cirad.fr/index.php/fruits/article/download/35948/34726/37991) — rítmico, con tres flujos de crecimiento al año
- `flowering` ◐ Mezghani y otros 2007 — inflorescencias axilares
- `slender` ○ — un olivo viejo; referencias/arboles-y-tallos.md da 15–20 de joven
- `leonardo` ○ — dentro del rango de Eloy 2011: 1,8 < Δ < 2,3 (https://arxiv.org/pdf/1105.2591)

**Pino piñonero** (*Pinus pinea*): 6 de 17 valores con fuente.

- `bole` ○ — 0,6–0,7, estimación de referencias/arboles-y-tallos.md
- `model` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 226: «la mayoría de las especies de Pinus tienen este modelo»; p. 327
- `trunk` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `axes` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `growth` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `flowering` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `adult` ○ — la sombrilla del adulto; HOT p. 327: los pinos reiteran poco
- `tier` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `slender` ○ — ≈ 33 por 30 m de alto y 0,9 m de diámetro (referencias/arboles-y-tallos.md)

**Ciprés** (*Cupressus sempervirens 'Stricta'*): 1 de 17 valores con fuente.

- `crown` ◐ 12–18 m de alto por 0,9 m de ancho (https://landscapeplants.oregonstate.edu/plants/cupressus-sempervirens-stricta)
- `model` ○ — sin modelo en HOT; ramificación «difusa» en Cupressaceae y reiteración importante (Barthélémy y Caraglio 2007, Plant architecture (https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/), fig. 21): Rauh o Attims según si el crecimiento es rítmico

**Araucaria** (*Araucaria araucana*): 4 de 17 valores con fuente.

- `bole` ○ — 0,6–0,7, estimación de referencias/arboles-y-tallos.md
- `model` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 226, en la lista de Rauh: «Araucaria araucana (Molina) Koch». El género suele ser Massart (A. heterophylla); según Falaschi y otros 2011, lo decide si las ramas son plagiótropas u ortótropas
- `trunk` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `axes` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221: ortótropas, aunque salen horizontales y se vuelven hacia arriba
- `growth` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `flowering` ○ — los conos femeninos son terminales en las ramitas (Grosfeld y otros 1999)
- `adult` ○ — tronco monopódico hasta la punta; reiteración solo ocasional (Grosfeld y otros 1999, https://publications.cirad.fr/une_notice.php?dk=391919)
- `tier` ○ — verticilos de cinco ramas

**Quillay** (*Quillaja saponaria*): 0 de 17 valores con fuente.

- `pendulous` ○ — ramas terminales colgantes (referencias/arboles-y-tallos.md)
- `model` ○ — sin datos en la literatura revisada

**Peumo** (*Cryptocarya alba*): 0 de 17 valores con fuente.

- `model` ○ — HOT p. 205 pone un Cryptocarya de Nueva Caledonia en Roux (crecimiento continuo, ramas plagiótropas): dudoso para el peumo, de clima mediterráneo

**Plátano oriental** (*Platanus orientalis*): 1 de 17 valores con fuente.

- `model` ○ — el estudio es Caraglio y Edelin 1990 (Bull. Soc. Bot. Fr. 137: 279–291), que no se pudo leer
- `trunk` ◔ Barthélémy y Caraglio 2007, Plant architecture (https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/) — fig. 18C: simpódico, porque la punta del brote muere

**Haya** (*Fagus sylvatica*): 3 de 17 valores con fuente.

- `model` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 250, en la lista de Troll: «Fagus sylvatica L., beech, Europe, Rauh 1939a»; Letort y otros (https://arxiv.org/pdf/1010.5145)
- `trunk` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — definición de Troll, p. 242: el tronco se arma superponiendo ejes
- `axes` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 242: todos los ejes plagiótropos, la base se endereza después
- `adult` ○ — copa ovalada con líder
- `slender` ○ — una haya solitaria; las de bosque medidas dan 68
- en bosque, `angles` ● Demol y otros 2021: 15 Fagus sylvatica de Bélgica escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/4557401) — da ramas madre a 60° del tronco abajo y 47° arriba; las hayas medidas, 65° y 42°
- en bosque, `divergence` ● Demol y otros 2021: 15 Fagus sylvatica de Bélgica escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/4557401) — da 110° entre ramas madre seguidas; las medidas, 97°
- en bosque, `droop` ● Demol y otros 2021: 15 Fagus sylvatica de Bélgica escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/4557401) — con la vuelta: las puntas suben 51°; las medidas, 23°. Lo que peor sale
- en bosque, `upturn` ● Demol y otros 2021: 15 Fagus sylvatica de Bélgica escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/4557401) — ver `droop`; en el borde de la búsqueda (hasta 1,45)
- en bosque, `bole` ● Demol y otros 2021: 15 Fagus sylvatica de Bélgica escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/4557401) — 0,46 (0,37–0,53); da 0,51 en la medida
- en bosque, `slender` ● Demol y otros 2021: 15 Fagus sylvatica de Bélgica escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/4557401) — 68 (64–76)
- en bosque, `crown` ● Demol y otros 2021: 15 Fagus sylvatica de Bélgica escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/4557401) — copa de 0,19 del alto: el ancho de 106 px para 380 de alto da 0,17 en la medida

**Secuoya costera** (*Sequoia sempervirens*): 4 de 18 valores con fuente.

- `bole` ○ — fuste limpio en la mitad de abajo, estimación de referencias/arboles-y-tallos.md
- `model` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 198, en la lista de Massart: «Sequoia sempervirens (D. Don) Endl., redwood», con ramas apenas plagiótropas: «cuán cerca está de Rauh»
- `trunk` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — definición de Massart
- `axes` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 198
- `growth` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — definición de Massart
- `adult` ○ — los viejos reiteran mucho el tronco (Sillett y Van Pelt 2007)
- `tier` ○ — Massart tiene pisos; en la secuoya se notan poco
- `slender` ○ — 10 y 24 en referencias/arboles-y-tallos.md
- `leonardo` ○ — dentro del rango de Eloy 2011: 1,8 < Δ < 2,3 (https://arxiv.org/pdf/1105.2591)

**Fresno de montaña** (*Eucalyptus regnans*): 5 de 18 valores con fuente.

- `model` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 230: «E. regnans es al parecer lo mismo [Attims], por la descripción de Cremer (1972)»; tentativo
- `trunk` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — definición de Attims, p. 228
- `axes` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 228
- `growth` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 231: continuo
- `flowering` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 228: siempre lateral
- `leonardo` ○ — dentro del rango de Eloy 2011: 1,8 < Δ < 2,3 (https://arxiv.org/pdf/1105.2591)

**Sauce llorón** (*Salix babylonica*): 1 de 18 valores con fuente.

- `droop` ○ — los de la copa `weeping`
- `upturn` ○ — los de la copa `weeping`; Weber y Penn dan AttractionUp −3 al sauce
- `model` ○ — sin modelo en la literatura revisada; el porte llorón recuerda a Champagnat (inferencia)
- `trunk` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 56: Salix es «seudomonopódico», simpódico por sustitución
- `slender` ○ — Weber y Penn dan 17 al sauce; con 17 el tronco se veía muy grueso para la cortina
- `leonardo` ○ — sobre el rango de Eloy (1,8–2,3), a propósito: ver arriba

**Arce japonés** (*Acer palmatum*): 6 de 17 valores con fuente.

- `bole` ○ — el de la copa `spreading`
- `angles` ○ — los de la copa `spreading`
- `scaffolds` ○ — los de la copa `spreading`
- `droop` ○ — el de la copa `spreading`
- `upturn` ○ — el de la copa `spreading`
- `zigzag` ○ — el de la copa `spreading`
- `model` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 226: Acer pseudoplatanus y A. rubrum en Rauh; PR2000: el arce, ejemplo templado de Rauh
- `trunk` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `axes` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `growth` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `flowering` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `tier` ◔ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 221
- `slender` ○ — 30, el de `tree()`

**Cerezo** (*Prunus serrulata*): 3 de 17 valores con fuente.

- `bole` ○ — el de la copa `round`
- `angles` ○ — los de la copa `round`
- `scaffolds` ○ — los de la copa `round`
- `droop` ○ — el de la copa `round`
- `upturn` ○ — el de la copa `round`
- `zigzag` ○ — el de la copa `round`
- `model` ◔ Prusinkiewicz y Remphrey 2000, tabla de modelos (https://www.algorithmicbotany.org/papers/catm.tree2000.pdf) — Prunus como ejemplo de Troll; en conflicto: HOT no asigna Prunus y pone a Malus pumila en Rauh (p. 198)
- `trunk` ◔ Prusinkiewicz y Remphrey 2000, tabla de modelos (https://www.algorithmicbotany.org/papers/catm.tree2000.pdf)
- `axes` ◔ Prusinkiewicz y Remphrey 2000, tabla de modelos (https://www.algorithmicbotany.org/papers/catm.tree2000.pdf)
- `flowering` ○ — ramitas cortas con flores laterales en Prunus avium (Barthélémy y Caraglio 2007, Plant architecture (https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/), fig. 15)
- `slender` ○ — 30, el de `tree()`

**Abeto** (*Abies alba*): 5 de 13 valores con fuente.

- `model` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 198: «Abies alba Mill., Europe, Debazac 1966»; Taugourdeau y otros 2011: «desarrollo monopódico estricto (modelo de Massart)»
- `trunk` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — definición de Massart, p. 192
- `axes` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 192
- `growth` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 192
- `adult` ◐ Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf) — p. 192: el árbol de Navidad
- `crown` ○ — `conifer()`: un cono de verticilos
- `droop` ○ — el de `conifer()`
- `upturn` ○ — el de `conifer()`
- `bole` ○ — `conifer()` no tiene fuste limpio
- `angles` ○ — `conifer()` saca las ramas horizontales y las dobla por su peso
- `scaffolds` ○ — `conifer()` pone un verticilo por paso
