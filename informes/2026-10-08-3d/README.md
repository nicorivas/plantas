# El paso a 3D (desde el 8 de octubre de 2026)

Nico decidió llevar la librería a 3D con three.js: luz real con la paleta, plantas que pueden
pasar por detrás de las tarjetas, y el trabajo en workflows sobre este repo. El estado 2D quedó
en el tag `2d-final`. Al 11-oct están hechas la tanda A (la base) y la tanda B (las especies, su
fusión, la integración y la revisión final); falta la tanda C (los shaders). Para ver dónde quedó:
`revision-final/revision.md`.

- `encargo.md`: lo que todos los agentes leen: lo que dijo Nico, el contrato con el DOM, cómo se
  ve, cómo crece, dónde se trabaja y las tandas.

Cada agente agrega aquí su carpeta con su plan, su informe o su revisión.

- `investigacion-render/notas.md`: cómo se verificó `referencias/render-3d.md` (tanda A, punto 1)
  y lo que queda por medir.
- `investigacion-arquitectura/notas.md`: de dónde salió `referencias/arquitectura-3d.md` (tanda
  A, punto 1), qué se leyó en la fuente y qué no se pudo verificar.
- `modelo/`: el modelo 3D (tanda A, punto 2): `plan.md` e `informe.md` (qué se hizo, las
  decisiones, la API nueva, las medidas y los datos que deja para el renderizador), y
  `capturas/`.
- `render/`: el renderizador 3D (tanda A, punto 3): `plan.md`, `informe.md` (qué se hizo, las
  decisiones, las medidas de CPU y GPU, lo que queda) y `capturas/`. Los contratos para las
  tandas siguientes, en `ARQUITECTURA-3D.md` en la raíz.
- `revision-base/`: la revisión de la base con ojos nuevos (tanda A, punto 4): `revision.md`
  (qué no cumplía, qué se arregló, qué queda y qué tiene que saber la tanda B), `capturas/` y
  `medir/` (los scripts de las medidas: costo con scroll y penetración cuadro a cuadro, cobertura
  de la copa, luz por cuadrante, tubos dentro de sólidos).
- `b3-guias/`: enredaderas, pasto, flores, helechos, lo que cae, sombras y viento (tanda B, pista
  3): `plan.md`, `informe.md` y `capturas/`.
- `b3-guias-revision/`: la revisión de la pista 3 con ojos nuevos: `revision.md` (las guías que
  seguían peladas, la lámina de las hojas que caen dentro de las tarjetas, lo que cae por el hueco
  dibujado encima en 2D, las hojas detrás de la pared; qué se arregló y qué queda) y `capturas/`.
- `b1-arboles/` y `b1-arboles-revision/`: árboles y coníferas con racimos de hojas (tanda B,
  pista 1): `plan.md`, `informe.md`, `revision.md`, `capturas/` y `medir/` (cobertura de copas,
  anillos de los tubos contra los sólidos).
- `b2-hojas/` y `b2-hojas-revision/`: rosetas, follaje y el grosor de las hojas (tanda B, pista 2):
  `plan.md`, `informe.md`, `revision.md`, `capturas/` y `medir/` (lo que tapa el lienzo, quién
  penetra).
- `b4-volumenes/` y `b4-volumenes-revision/`: maceteros, cactus y suculentas en 3D (tanda B,
  pista 4): `plan.md`, `informe.md`, `revision.md`, `capturas/` y `medir/` (lo dibujado delante del
  contenido, las hojas carnosas contra los sólidos).
- `fusion/`: las cuatro pistas de la tanda B en `main`: `fusion.md` (el orden, los conflictos y
  cómo se resolvieron, el arreglo de las hojas que caen entre letras, las medidas de todas las
  páginas y lo que queda para la integración), `capturas/` (hojas de contacto de `main` en mocha y
  latte) y `medir/` (`medir.sh` por página, `quien.js` y `caen.js` para encontrar qué penetra).
- `integracion/`: la integración de la tanda B en `main` (11-oct): `integracion.md` (las páginas
  pulidas y medidas en los dos temas y a 390 px, lo que se arregló: las hojas tardías que no se
  abrían, la hoja acorralada del pothos de la landing, las plantas que se armaban al entrar con el
  scroll, `flota.html` en un teléfono; los documentos al día y lo que queda), `capturas/` (hojas de
  contacto de las páginas en mocha, latte y a 390 px, y el catálogo del vivero) y `medir/`
  (`medir.sh` con ancho, y `cpu.sh`/`cpu.js` para la CPU sin el costo de medir la penetración).
- `revision-final/`: la revisión final de la tanda B con ojos nuevos (11-oct): `revision.md` (si el
  3D cerró las tres causas del diagnóstico, una por una; lo que se rompió y lo que no volvió; las
  medidas a DPR 1 y 2; la sombra de los maceteros con patas y el doblado 3D, arreglados; lo que
  queda), `capturas/` (lado a lado con `2d-final`, las páginas en los dos temas y a 390) y `medir/`
  (`medir.sh` con DPR, `hoja.py` para las hojas de contacto).
