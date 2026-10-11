# Revisión final del paso a 3D

Revisé `main` el 11-oct-2026, de 01:35 a 02:25, sobre la integración (`55fde94`), con ojos nuevos.
La pregunta es la de Nico: ¿cerró el 3D la distancia de realismo que vio en el 2D? Medí en el M2 con
la GPU real (`ANGLE Metal Renderer: Apple M2`), una sola sesión de navegador (`revision-final`)
dejada en `about:blank` después de cada medida, vite y pruebas con `nice -n 10`, vitest con
`--maxWorkers=2`. Para el 2D de antes serví el tag `2d-final` desde un worktree temporal en el puerto
5373, solo mientras sacaba sus capturas (unos 3 minutos); después lo apagué y borré el worktree. Leí
unas 21 imágenes, casi todas hojas de contacto.

## El veredicto

**En los árboles, sí.** Una copa en 3D es un volumen con lado de sol, interior y sombra en la pared,
y ya no un abanico de ramas en el plano. Es la mejora más grande y se ve a la distancia en que Nico
mira la portada y `comparar.html`. **En las hojas grandes, no del todo.** Una Monstera en 3D se ve
casi igual que en 2D, con luz y sombra: sus hojas siguen mirando de frente. **De cerca, el 2D de
antes era más limpio hoja por hoja.** El arce en 3D es una masa, pero la estrella de cada hoja se
pierde en un borde peludo.

| Causa del diagnóstico | Veredicto | La prueba |
|---|---|---|
| 1. Ramas en un plano | Cerrada | `capturas/1-ramas.jpg` |
| 2. Hojas siempre de frente | A medias: cerrada en los árboles, abierta en las hojas grandes | `capturas/2-hojas.jpg`, `4-arce-de-cerca.jpg` |
| 3. Follaje sin masa | Cerrada en los árboles; la textura de la masa queda para la tanda C | `capturas/3-masa-portada.jpg` |

Las capturas de `2d-final` y de hoy no son el mismo individuo: el lab de `2d-final` y
`comparar.html` usan otra semilla. Son la misma especie, del mismo alto y ancho, en la misma luz.

### 1. Ramas en un plano: cerrada

`capturas/1-ramas.jpg` muestra el roble y el arce de la portada en tres columnas: `2d-final`, el 2D
de hoy (la proyección del esqueleto 3D) y el 3D. Una cuarta los muestra de costado, con la pared a
la izquierda.

- **El peine desapareció.** En `2d-final` las ramas del roble y del arce salen del tronco en abanico,
  paralelas, como dientes. Hoy se cruzan por delante y por detrás. Se ve hasta en el 2D de hoy,
  porque es del esqueleto y no del dibujo.
- **La copa tiene fondo.** De costado, las ramas del arce van de la pared hasta unos 350 px hacia
  quien mira, y las del roble llenan medio volumen delante de la pared.
- **En 3D casi no se ven ramas**, porque la copa llena las tapa, como en un árbol con hojas. El tronco
  entra en la copa y se pierde.

Dos cosas menores que no son un plano pero se leen como un dibujo. En la portada, las ramas del borde
derecho del arce, cerca del título, se curvan hacia abajo y hacia atrás, y con sus racimos se leen
como tres arcos horizontales (≡). Están en el esqueleto: el 2D de hoy los dibuja igual. No es el
«bordear la pared» que Nico corrigió, porque el título queda a 50 px. Y de costado, el tronco del
roble del lab sube inclinado hacia la pared, con la copa abierta hacia quien mira. Desde el frente no
se nota.

### 2. Hojas siempre de frente: a medias

`capturas/2-hojas.jpg` muestra arriba la Monstera en maceta (`2d-final`, 2D de hoy, 3D) y abajo un
trozo de la copa del roble a 1,2×.

- **En los árboles, cerrada.** Cada hoja de racimo está en otro ángulo y la luz lo delata: hay hojas
  claras de frente al sol, oscuras de canto o mirando al suelo, y el envés pálido de algunas. Esa
  variedad es la que hace que la copa se lea como masa (causa 3).
- **En las hojas grandes, abierta.** La Monstera en 3D tiene pecíolos gruesos, una sombra, luz por
  hoja y una mata con brotes repartidos (lo que Nico pidió el 7-oct sigue). Pero casi todas sus hojas
  miran a quien mira: no hay escorzo fuerte, ni hojas de canto, ni envés. Es una decisión de b2, no
  un olvido. `faceViewer` gira la lámina hacia quien mira y `limitTip` acuesta la que apunta a la
  cámara, porque de canto una lámina de papel se veía como una cinta en zigzag. Con el grosor que
  pidió Nico el 10-oct, una hoja de canto ya es una medialuna con borde, y valdría la pena soltar
  ese freno en algunas hojas. Pide criterio de Nico: más ángulos se ven más reales, pero tapan menos
  y se leen peor.
- **De cerca, la hoja del 2D era mejor** (`capturas/4-arce-de-cerca.jpg`, la portada a 2×). En
  `2d-final` cada hoja del arce es una estrella limpia. En 3D las hojas son más chicas, se solapan y
  el borde se deshilacha; la estrella no se lee. Además salen puntos verde lima dentro del arce de
  otoño: parece el tallo de las ramitas de los racimos asomando entre las hojas. Es lo que el
  orquestador vio el 10-oct como «trazos peludos». Es en parte suavidad (tanda C: alfa a cobertura,
  mipmaps) y en parte de b1 (el tamaño de las hojas de racimo y cuántas se solapan).

### 3. Follaje sin masa: cerrada en los árboles

`capturas/3-masa-portada.jpg` muestra el arce de la portada en `2d-final` (mocha y latte), en el 2D
de hoy y en 3D (mocha y latte), más el mismo arce en 3D sin racimos.

Medido con `revision-base/medir/copa.py` (cuánto de la elipse de la copa cubre la planta, sin la
sombra) y `cuadrantes.py` (la luminancia media del follaje por cuadrante):

| | `2d-final` | 2D de hoy | 3D |
|---|---|---|---|
| Roble, cobertura (mocha / latte) | 33 % / 20 % | 51 % / 42 % | 67 % / 66 % |
| Arce, cobertura (mocha) | 48 % | 49 % | 66 % |
| Roble, luz arriba-izq / abajo-der (mocha) | 129 / 132: plano | 158 / 135 | 171 / 100 (1,7×) |
| Roble, luz arriba-izq / abajo-der (latte) | – | 167 / 156 | 155 / 117 (1,3×) |

- **La copa pesa.** El 3D cubre dos tercios de su elipse y tiene el lado del sol arriba a la
  izquierda, el de abajo a la derecha en sombra, y la sombra en la pared. `2d-final` era un esqueleto
  con hojas sueltas, de luz pareja.
- **La mitad de la ganancia es del modelo, no del dibujo.** El 2D de hoy del mismo esqueleto ya cubre
  la mitad de la elipse, porque los racimos de b1 están en el esqueleto. El 3D suma la luz, la
  sombra y otros 16 puntos de cobertura. Sin racimos, el arce en 3D vuelve a ser ralo (la columna de
  la derecha de la captura).
- **El interior no es más oscuro que el borde** en la medida por anillos (centro 144, borde 115 en
  mocha). Lo oscuro de la copa es su lado de abajo, no su centro. A la vista no molesta.
- La textura de la masa es la de la causa 2: de cerca, peluda.

## Lo que recorrí

Las diez páginas en mocha y en latte a 1440 (`capturas/paginas-mocha.jpg`, `paginas-latte.jpg`) y a
390 (`capturas/telefono-390.jpg`): la demo, el vivero, la landing, el gigante, `flota.html`,
`comparar.html`, cactus, suculentas, macetas y el herbario. Todo se dibuja en 3D salvo el herbario,
que es el dibujo 2D de cada genoma (como en `2d-final`). Ninguna da errores de consola, ninguna tiene
plantas en el respaldo 2D (`fallback` 0) y ninguna es más ancha que la ventana a 390.

### Las medidas

Con `medir/medir.sh` (el de la integración, con mi sesión): mediana / p90 de 4 s cuadro a cuadro, en
ms, con la penetración medida cada 4 cuadros. **Penetración 0 en todas**, quietas y con scroll. Con
`b1-arboles/medir/anillos.js`, los anillos de los tubos dibujados no entran en ningún sólido (0 px)
en la demo, la landing, el gigante, `flota.html` y el vivero.

| Página | CPU, DPR 1 | GPU, DPR 1 | CPU, DPR 2 | GPU, DPR 2 |
|---|---|---|---|---|
| Demo, scroll 1.200 (mocha) | 4,4 / 5,4 | 4,4 / 7,3 | 4,6 / 6,3 | 5,4 / 10,1 |
| Demo, scroll 1.200 (latte) | 4,4 / 5,4 | 4,3 / 7,2 | 4,4 / 5,5 | 5,1 / 7,8 |
| Vivero, scroll 3.000 | 2,2 / 4,9 | 1,9 / 4,7 | 2,4 / 6,0 | 4,5 / 7,5 |
| Landing, scroll 2.500 | 1,5 / 2,0 | 1,8 / 2,7 | 1,4 / 2,2 | 4,3 / 8,3 |
| Gigante, scroll 2.500 | 3,6 / 4,2 | 2,7 / 5,7 | 3,6 / 4,2 | 4,6 / 8,7 |
| `flota.html` | 3,5 / 4,1 | 5,4 / 5,6 | 3,8 / 4,1 | 6,3 / 9,4 |
| `comparar.html` | 1,7 / 2,0 | 9,0 / 9,2 | 1,8 / 2,0 | 10,5 / 12,7 |
| Cactus | 2,4 / 3,1 | 4,1 / 4,4 | 2,2 / 3,1 | 7,1 / 7,4 |
| Macetas | 2,4 / 3,1 | 2,7 / 2,8 | 2,1 / 2,9 | 5,6 / 6,0 |
| Suculentas | 1,7 / 2,7 | 2,4 / 2,7 | – | – |

A 390 × 844, con scroll, la CPU queda entre 1,1 y 4,5 de p90 y la GPU entre 0,9 y 3,4. La demo a 390
con DPR 2 da 1,5 / 2,2 de CPU y 2,1 / 2,6 de GPU.

- **La CPU está dentro del presupuesto** (8 ms) en el p90 de todas, a DPR 1 y a DPR 2. El p99 de la
  demo con scroll pasa de 8 (9,5 a 10,4): son los cuadros que pagan dos pasos de física después de
  medir la penetración, como explicó la integración.
- **La GPU a DPR 2 no se había medido** y es la pantalla de Nico. Sube de 1,2 a 2,4 veces. Lo más
  caro es `comparar.html`, con 12,7 de p90 (es la página con los dos jardines y un lienzo 2D a
  pantalla completa), y la demo, con 10,1 en mocha. Cabe en un cuadro de 16,7 ms en el M2. En una GPU
  más débil no cabría.
- **Una trampa de la herramienta:** en `agent-browser`, `screenshot` devuelve el DPR a 1. Medir
  después de capturar, como hace `integracion/medir/medir.sh`, mide siempre a DPR 1 aunque se pida 2.
  `medir/medir.sh` de esta carpeta no captura con DPR 2 e imprime el DPR que vio la página.

### Lo que Nico ya había corregido

No volvió nada:

- **Ramas que bordean una pared:** el árbol bajo una tarjeta sigue yendo hacia la luz
  (`growth.test.ts` en verde), y en la portada ninguna rama sigue el borde del título.
- **Matas, no abanicos:** la Monstera nace de brotes repartidos en la tierra (se ve en
  `2-hojas.jpg`), y la calathea y el helecho de Boston también (`growth.test.ts` y `tallos.test.ts`
  en verde).
- **Tallos doblados en exceso:** el doblado 3D cede lo mismo que el 2D (ver abajo), así que no
  dobla más que antes.
- **El puntero empujando fuerte:** pasar el puntero de lado a lado por la copa del arce de la portada
  lo mueve 4,2 px como mucho, con el viento incluido, y la penetración sigue en 0.
- **La legibilidad:** nada tapa texto (penetración 0 y anillos 0 en todas).

## Lo que arreglé

1. **La sombra de un macetero con patas o con plato caía bajo su repisa.** En `macetas.html` en
   latte, la jardinera dejaba una mancha gris en la pared bajo su repisa (la integración lo dejó sin
   mirar). La causa: `shadowBelow` busca el sólido en que se apoya cada maceta por el pie de su
   cuerpo, y el cuerpo de la jardinera queda 5 px sobre la repisa (sus patas), el del cono 16 y el de
   la terracota 5 (su plato). Con 5 o más no encontraba la repisa y no la tapaba. Ahora el pie cuenta
   las patas y el plato (`potBelow`, que ya existía en `pot.ts` como `below` y ahora se exporta). Bajo
   la repisa de la jardinera la pared pasó de una luminancia media de 209 a 228 (el fondo).
   `capturas/jardinera-antes-despues.jpg`. Prueba nueva en `test/revision-final.test.ts`: la
   jardinera, el cono, la terracota y el cuenco; las tres primeras fallan sin el arreglo.
2. **«El doblado 3D cede ~0,6 de lo que cede el plano» no es cierto.** Lo había escrito b4 y estaba
   en `ARQUITECTURA-3D.md` y en el `README.md` como algo que podía afectar a toda especie. Lo medí con
   la misma cadena por los dos caminos (recta, en arco, en zigzag, con ramitas, y con z que sube hacia
   quien mira) y con la Schlumbergera aplanada: ceden lo mismo, con 1 % de diferencia. Lo que b4 vio
   tiene que venir de otra cosa (en esa misma tanda cambió la unión de los eslabones). Probé volver la
   Schlumbergera a su `bend` de 2D (0,22) y falla su prueba de que se mece el doble que un saguaro,
   así que dejé su 0,35. Pruebas nuevas en `test/revision-final.test.ts`; los dos documentos,
   corregidos.

`npm test`: 507 pruebas en verde y 1 omitida (la sonda de b1). `npm run check` en verde.

## Lo que queda

Lo grande, que no arreglé:

- **Las hojas grandes casi siempre de frente** (causa 2). Soltar `faceViewer` y `limitTip` en algunas
  hojas de las rosetas y del follaje, ahora que tienen grosor. Pide el criterio de Nico.
- **La copa peluda de cerca** (causa 2 y 3). El arce pierde la estrella de cada hoja, y salen puntos
  verde lima. Es de la tanda C (alfa a cobertura, mipmaps, el borde de la hoja) y de b1 (el tamaño de
  la hoja de racimo y cuánto se solapan).
- **Los arcos horizontales del borde del arce de la portada**, junto al título. Son del esqueleto
  (las ramas de una copa `spreading` que caen hacia atrás) y se leen como trazos.
- **La GPU a DPR 2**: 12,7 ms en `comparar.html` y 10,1 en la demo. Para el M2 alcanza; si la página
  se publica, conviene medirla en una máquina más débil o bajar el DPR del lienzo a 1,5.

Lo chico que vi y no toqué:

- En `cactus.html` y `suculentas.html` a 390 los rótulos se pisan y las macetas se enciman. Están
  igual que en `2d-final`, son páginas de laboratorio.
- Cactus, suculentas, macetas y el herbario no siguen el tema del sistema: hay que pedir
  `?tema=latte`. Como en `2d-final`.
- Las patas del cono de `macetas.html` se dibujan unos px sobre el frente de su repisa (la boca a la
  vista baja lo de adelante). No lo comparé con `2d-final`.
- Lo que la integración dejó y sigue igual: el sauce en latte, el ciprés sin punta, las agujas
  turquesa, la corteza del olivo (b1); los bordes quemados de la Monstera (b2); las flores que casi no
  ganan en 3D (b3); las espinas sobre su repisa (b4); los programas de sombras que se compilan al
  aparecer una especie en el vivero; el respaldo 2D de la demo con scroll fuera de presupuesto (p90
  9,9); publicar.
- En `main` siguen sin seguimiento `antes/`, `oak-antes.png` y `oak-despues.png`, que no son míos.
  No los toqué.

## Archivos

- Código: `src/render3d/renderer3d.ts` (`shadowBelow`: el pie de la maceta), `src/pot.ts` (`potBelow`
  exportada).
- Pruebas: `test/revision-final.test.ts` (nueva: el doblado por los dos caminos, la sombra bajo la
  repisa de un macetero con patas).
- Documentos: `ARQUITECTURA-3D.md` y `README.md` (el doblado, la jardinera),
  `informes/2026-10-08-3d/README.md` (esta carpeta).
- `capturas/` (1,2 MB): `1-ramas.jpg`, `2-hojas.jpg`, `3-masa-portada.jpg`, `4-arce-de-cerca.jpg`,
  `paginas-mocha.jpg`, `paginas-latte.jpg`, `telefono-390.jpg`, `jardinera-antes-despues.jpg`.
- `medir/`: `medir.sh` (con DPR y sin la trampa de la captura) y `hoja.py` (las hojas de contacto).
