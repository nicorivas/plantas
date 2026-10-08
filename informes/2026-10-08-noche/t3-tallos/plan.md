# t3-tallos: plan

## Qué

1. **Curva elástica compartida** (`src/species/elastica.ts`, nuevo). Una función que da el
   ángulo de cada tramo de un tallo, desde la vertical de la planta, con lo que dice
   `referencias/arboles-y-tallos.md` §6:
   - enderezamiento con propiocepción (Bastien 2013): `A(s) = A0·e^(−s/Lc)`, el codo abajo y
     recto arriba;
   - caída por peso: curvatura `M(s)/EI`, con `M` = peso de lo que cuelga × brazo horizontal y
     `EI ∝ r⁴` (se afina hacia la punta), más una carga en la punta (la lámina, las flores);
   - la punta que vuelve hacia la luz (Jirasek, Prusinkiewicz y Moulia 2000: la S).
   Cada brote con su azar (±30 % en `A0`, `Lc` y peso).
2. **Usarla en lo mío**: pecíolos de `rosette()` (las erguidas siguen erguidas: la prueba de la
   calathea, < 0,3 rad, sigue igual), tallos de `flowers()` y hojas de `grass()` (la base recta,
   la punta que cae si es larga), frondas de `fern()` (se arquean por su peso, las de afuera
   más), guías de `vine()` (cuelgan con una S suave y la punta que sube) y ramas de `conifer()`
   (bajan y la punta sube).
3. **Especies nuevas** (`src/species/foliage.ts`, nuevo), con genomas en un bloque `// — t3 —`
   al final de `LEAVES`: Sansevieria, cinta (estolones con plantitas), palmera areca y kentia,
   Strelitzia (con la flor en pico), Ficus elastica (con la estípula roja), Zamioculcas,
   Spathiphyllum (espatas blancas), orquídea Phalaenopsis (vara arqueada con flores) y helecho
   de Boston. Las espatas, picos y estípulas se arman con nodos de tallo de otro tono y grosor
   variable (no toco `render/`); las flores de la orquídea con `flower()`.
4. Exportar en `src/index.ts` (una línea propia), documentar en el README (sección propia),
   pruebas en `test/tallos.test.ts`.

## Orden

Capturas «antes» → `elastica.ts` + pruebas → aplicar a rosette, mirar → pasto/flores/helecho/
enredadera/conífera, mirar → especies nuevas de a dos o tres, mirando cada tanda en el lab
(hoja de contacto `especies=…&macetas=…`, mocha y latte) → medir → informe y commit.

## Cómo verifico

- `npm test` y `npm run check` en verde; pruebas nuevas: la curva (erguida queda erguida, la
  pesada cae, la punta sube, determinista), que cada especie nueva crezca sin nodos en divs y
  sin segmentos que crucen, y la penetración con viento.
- En el lab: `garden.penetration()` = 0 y `garden.stats().frameMs` < 8 ms con todas las nuevas.
- Capturas antes/después en `capturas/`, como hojas de contacto (tope de ~20 imágenes).
