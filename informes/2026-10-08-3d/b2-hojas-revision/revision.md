# Revisión de b2-hojas

Revisé la pista con ojos nuevos el 10-oct entre las 22:50 y las 23:20, buscando que no cumpliera.
Medí en el M2 con la GPU real (`ANGLE Metal Renderer: Apple M2`), a 1440 × 900 y DPR 1, con la
máquina a carga 7–10 por otros agentes. Leí 12 imágenes, en hojas de contacto.

**Veredicto: cumple en lo que pidió Nico, con dos defectos que arreglé y tres cosas que quedan.**
Las hojas tienen cuerpo: de canto se ven como una banda y no como una línea, los pecíolos tienen
el grosor de su hoja y las matas ya no se leen como recortes de papel. La Monstera en 3D se ve más
real que en 2D por la sombra en la pared, la luz que cambia de hoja en hoja y el canto, aunque no
por mucho: cada lámina sale casi de un solo tono, y en los dos renderizadores lo que más llama la
atención son los bordes quemados café (abajo, «Lo que queda»).

`npm test` (434, dos nuevas) y `npm run check` en verde.

## Punto por punto

| Lo que había que demostrar | Qué encontré |
|---|---|
| La Monstera en 3D, claramente más real que en 2D | **A medias.** Lado a lado (`capturas/monstera-2d-3d-mocha-latte.jpg`, `monstera-grande-2d-3d.jpg`) el 3D gana por la sombra en la pared (sobre todo en latte), por el tono distinto de cada hoja y por el canto. La forma de la mata es la misma en los dos, porque el 2D dibuja la proyección del mismo esqueleto 3D. Dentro de cada hoja casi no hay luz: el doblez y el lomo apenas cambian el tono, y el brillo de la Monstera (`gloss` 0,55) no se ve en ninguna captura. Eso es de sombreador (la tanda C) |
| «Las hojas se ven muy delgadas» | **Cumple.** Con el grosor apagado en vivo (`uThick = 0`) y encendido, la diferencia está en los bordes de las hojas inclinadas: una banda de 2–3 px más clara (mocha) u oliva (latte). No vi hojas reducidas a un hilo. Las cintas en zigzag café que vio el orquestador no son el canto: son los bordes quemados y las puntas secas del genoma, y siguen ahí (abajo) |
| Pecíolos con el grosor de su especie | **Cumple.** En la Monstera se ven como tubos de 3–4 px con la vaina abajo; en la Strelitzia y el espatifilo, más finos, como corresponde |
| Que no dominen las hojas de canto | **Cumple** (0 % de canto en las pruebas de seis especies, y en las capturas no encontré ninguna) |
| Rosetas y follaje en 3D | **Cumple, salvo el helecho de Boston.** Las 25 especies de las pruebas tienen fondo y hojas orientadas. **El helecho de Boston sigue plano** (z = 31 en todos sus nodos, ninguna de sus 634 hojas orientada): es `fern()` de `conifer.ts`, que es de b3. El informe no lo menciona. Si el helecho de b3 pasa a 3D, el de Boston lo hereda en la fusión; hay que mirarlo ahí |
| El aspecto por genoma (`LeafLook3D`) | Está la tabla (`leaves/look3d.ts`), y todos sus nombres existen en `LEAVES`. El brillo casi no se ve (arriba) |
| Penetración, quieta y con scroll | **No cumplía.** Una peperomia (la sexta planta de `lab.html?especies=fittonia,maranta,caladium,begonia,birkin,peperomia,…&maceta=terracotta`) tenía una hoja 9,5 px dentro de su macetero, en cada cuadro. Arreglado (abajo). El resto: 0 en las 26 especies del lab en maceta (seis semillas cada una), en el vivero y en la landing con scroll, y en comparar, flota, gigante, cactus, suculentas y macetas |
| Algo delante del contenido | Además de `penetration()`, que mide sondas, hice una prueba de píxeles (`medir/tapa.sh`): escondo el DOM, dejo el lienzo sobre magenta y cuento píxeles de planta dentro de cada sólido pegado a la pared. Vivero: 0. Landing a 0, 700 y 1.400 px de scroll: 0, 13 y 12 píxeles, todos del pothos que cuelga de la barra (b3). Demo: 54, la base del tronco del árbol en el suelo. Nada de b2. El grosor de la hoja agranda el dibujo hasta 1,6 px por lado respecto de lo que la física probó (el informe lo dice); en estas páginas no llegó a tapar nada |
| Presupuesto | **Cumple.** Vivero: CPU 1,3 / 2,9 ms (mediana / p90), GPU 1,6 / 2,1. Con scroll de 3.000 px: CPU 2,0 / 5,6, p99 15,3 (las plantas que se arman al entrar, igual que antes). Landing con scroll: 1,3 / 2,3. Dos Monsteras en el lab: 1,1 / 1,6, GPU 1,9. **El grosor no cuesta GPU**: el vivero con el código de antes de b2 (`50a4280`) da 1,61 / 1,87 ms de GPU, y con la rama 1,63 / 2,06, en la misma corrida |
| Páginas de antes | Todas cargan sin errores de consola en 3D y en `renderer=2d`. `minimo.html` da 500 porque importa `../dist/plantas.js`, que no está compilado en el worktree: no es de la rama |
| Lo que Nico ya corrigió | No volvió nada: la calathea sigue casi derecha y las matas reparten sus brotes en la tierra (ahora también a lo hondo). El puntero no lo probé a mano; la física del puntero no cambió |

## Lo que arreglé

1. **El envés de toda hoja sin grosor se pintaba como canto** (`render3d/materials.ts`). La
   condición del canto era «vista de haz y capa < 0,98, o vista de envés y capa > −0,98». Con una
   sola capa (z = 1), que es lo que tienen todas las hojas de los árboles y las hojas chicas, el
   envés siempre la cumplía: salía con el color del haz, sin la normal de la copa, sin contraluz
   y con la normal de un borde. En el roble del lab eran 487 píxeles, más oscuros de lo que tocaba
   (RGB medio 77, 95, 75 contra 124, 136, 124 después). Afecta poco a las copas de hoy, pero es todo el envés de
   todas las hojas de árbol, y los racimos de b1 lo heredan. Ahora el canto solo existe si la
   planta tiene capas (`uThick > 0`). Prueba nueva en `test/cuerpo-hoja.test.ts`.
2. **Una hoja sin pose libre quedaba metida en su macetero** (`species/rosette.ts`). Cuando
   ninguna pose de una lámina queda fuera de los sólidos, el código la ponía de frente en la
   página y confiaba en que la física la sacara. La física solo gira la hoja alrededor de z, y una
   peltada (la peperomia lleva un 28 % de lámina detrás de la unión), con el pecíolo corto junto al
   borde, no salía: 9,5 px dentro del macetero, quieta. Ahora, si ni de frente queda libre, se
   prueba al 75 % y al 55 % de su largo, y si tampoco, esa hoja no sale. El ancho y el tono se
   sacan de la semilla en el mismo orden que antes. En 30 semillas de cada una de las 16 rosetas
   no cambia ninguna hoja; solo cambia el caso que fallaba (la peperomia del lab pierde una hoja de
   11, `capturas/peperomia-hoja-en-su-macetero-antes-despues.jpg`). Prueba nueva en
   `test/hojas3d.test.ts` con la semilla 89, que falla con el código de antes.

Ninguna de las dos cambia una planta de forma visible, así que no avisé «Corregida» al hilo Plants.

## Lo que queda

- **Los bordes quemados café.** Lo que el orquestador vio como «cintas o zigzags café» son los
  bordes quemados (`leaves/build.ts`, «borde quemado en un tramo»: un trazo café con halo amarillo
  a lo largo de una parte del contorno) y las puntas secas. En una Monstera el contorno entra en
  las incisiones, y en una lámina en escorzo ese trazo queda como una S que parece flotar sobre
  otra hoja. Con `defects` 0,5, cada hoja vieja tiene un 17 % de borde quemado y un 22 % de punta
  seca: dos o tres por mata. Se ve igual en 2D. Para una tienda, una Monstera sana casi no los
  tiene. No lo cambié porque cambia el 2D y es una decisión de aspecto: si a Nico le molestan,
  bajar `defects` de la Monstera (o la probabilidad del borde quemado en las hojas con incisiones).
- **La luz dentro de cada hoja** (el brillo, el doblez que no se lee): es de la tanda C.
- **El helecho de Boston plano** (arriba): mirarlo en la fusión con el helecho de b3.
- **El grosor agranda el dibujo hasta 1,6 px** respecto de la física. Lo medí en píxeles y no tapó
  nada, pero el contrato dice que el dibujo no agranda nada. Si alguna vez se ve, el arreglo es
  que las sondas de las hojas con capas usen ese margen (`physics/leaves.ts`, de b3).
- **El proceso de avisar.** El encargo pide un commit por especie lista y un aviso por planta. La
  pista hizo los cambios comunes a todas (no había código propio de cada una que commitear) y
  mandó tres avisos por grupo. Además, **cuando empecé no había nada en el puerto 5362**: los
  enlaces de esos avisos no abrían. Mientras revisé estuvo arriba el mío, en el mismo puerto; al
  terminar lo cierro, así que vuelven a no abrir. La vitrina del orquestador en el 5382 sigue
  arriba.
- `ARQUITECTURA-3D.md` no menciona el grosor, la taza ni las poses (`faceViewer`, `limitTip`,
  `bladeCrossings`); el informe lo deja a la integración.

## Herramientas

- `medir/tapa.sh URL salida [espera] [scrollY]`: deja solo el lienzo sobre magenta y cuenta los
  píxeles de planta dentro de cada sólido pegado a la pared. Mide lo que se ve, no las sondas.
- `medir/quien.js`: con scroll (`window.__scroll`), qué planta penetra y cuánto, una por una.
