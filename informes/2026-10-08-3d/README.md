# El paso a 3D (desde el 8 de octubre de 2026)

Nico decidió llevar la librería a 3D con three.js: luz real con la paleta, plantas que pueden
pasar por detrás de las tarjetas, y el trabajo en workflows sobre este repo. El estado 2D quedó
en el tag `2d-final`.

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
