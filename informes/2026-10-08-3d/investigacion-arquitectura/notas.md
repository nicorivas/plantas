# Notas: cómo se armó `referencias/arquitectura-3d.md`

Tanda A, punto 1, 8-oct-2026. Investigación sin código: el archivo tiene 300 líneas, en nueve
secciones, y termina en «Qué tomar para plantas».

## Qué se leyó en la fuente y qué se resumió

- **Leído en el texto original** (PDF pasado a texto con `pdftotext`): Andersen, Pesavento y
  Wang 2005 (ecuaciones 6.1–6.11, tablas 1 y 4, el ajuste 4.1–4.2 del aleteo); Runions, Lane y
  Prusinkiewicz 2007 (parámetros de la fig. 3–5, el marco de transporte paralelo, las hojas
  llevadas a horizontal); ABOP cap. 2 (Honda, `$`, tropismo, tabla 2.3); Weber y Penn 1995
  §4.9; Darwin 1875 cap. 1 (texto de archive.org); Vázquez y Balsa 2007.
- **Datos crudos**: `dataset_full.csv` de Chianucci y otros 2018 (Mendeley, 23.882 ángulos de
  138 especies). Las medias, las desviaciones y los `μ, ν` por momentos los calculé yo con el
  mismo método del `Script.r` que acompaña los datos; por altura de copa, con la columna
  `Canopy_sector`.
- **Por resumen o ficha** (sin leer el artículo entero): Barthélémy y Caraglio 2007, Fabrika y
  otros 2019, Schröter y otros 2012, Langer y otros 2021, Edwards y otros 2007, Goriely y
  Neukirch 2006 (por la nota de APS), Goriely y Tabor 1998, Auguste y otros 2013, Zhong y otros
  2011, Mahadevan y otros 1999, Vogel 1989 (citado por otro artículo), y las fichas de especies
  (conifers.org, KPU, HortFlora, botanybrisbane, Oxford, Wikipedia).

## Lo que no se pudo verificar

- Que las hojas del haya sean dísticas en las ramas laterales: la tabla clásica dice 1/3 y
  Flora of North America no lo afirma. Quedó como observación.
- La filotaxis del olivo y de las escamas del ciprés (decusadas): observación, sin fuente.
- Números de verticilos en *Abies* y *Picea*: no los encontré en fuentes abiertas; solo el pino
  (3,89 por verticilo) y los ángulos de la pícea.
- La masa por área de una hoja fresca (0,1–0,2 kg/m²) es estimación mía; con ella sale el `I*`.
- La relación de 0,37 de Schröter y otros: el resumen no dice contra qué se divide.

## Lo que más rinde, a mi juicio

1. El marco de transporte paralelo con la filotaxis por especie: sin eso, nada sale del plano.
2. La luz de la página (la pared tapa la mitad de atrás del cielo): justifica que troncos y
   hojas se inclinen hacia el lector, que es lo que hace legible el follaje con cámara frontal.
3. La inclinación de las hojas por especie, de datos medidos y no a ojo.
