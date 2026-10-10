// Cuánto entran los tubos en los sólidos, midiendo el anillo que se dibuja (perpendicular al
// tramo, 16 puntos), no una esfera alrededor del nodo: un tronco vertical sobre el suelo tiene su
// anillo horizontal y no entra en el suelo aunque su radio sea mayor que su altura sobre él.
// Mismos filtros que revision-base/medir/tubos-en-solidos.js (sin los 3 primeros tramos).
(() => {
  const g = window.jardin || window.garden; const S = g.world.solids;
  let worst = 0, where = null;
  for (const p of g.plants) {
    const v = p.view; if (!v) continue; const b = v.bend, sk = v.sk;
    for (let i = 0; i < b.n; i++) {
      const q = sk.parent[i]; if (q < 0 || b.pinned[i]) continue;
      let d = 0, k = i; while (k >= 0 && !b.pinned[k] && d < 3) { k = sk.parent[k]; d++; } if (d < 3) continue;
      const r = sk.radius[i]; if (r < 1.5) continue;
      let dx = b.x[i] - b.x[q], dy = b.y[i] - b.y[q], dz = b.z[i] - b.z[q];
      const L = Math.hypot(dx, dy, dz) || 1; dx /= L; dy /= L; dz /= L;
      // u, w: una base del plano del anillo
      let ux = -dy, uy = dx, uz = 0; let ul = Math.hypot(ux, uy, uz);
      if (ul < 1e-3) { ux = 1; uy = 0; uz = 0; ul = 1; }
      ux /= ul; uy /= ul; uz /= ul;
      const wx = dy * uz - dz * uy, wy = dz * ux - dx * uz, wz = dx * uy - dy * ux;
      for (let a = 0; a < 16; a++) {
        const c = Math.cos(a * Math.PI / 8), s = Math.sin(a * Math.PI / 8);
        const x = b.x[i] + r * (c * ux + s * wx), y = b.y[i] + r * (c * uy + s * wy), z = b.z[i] + r * (c * uz + s * wz);
        for (const so of S) {
          if (so.glyph === -2) continue;
          if (z < (so.back || 0)) continue;
          const into = Math.min(x - so.x, so.x + so.w - x, y - so.y, so.y + so.h - y);
          if (into > worst) { worst = into; where = { r: +r.toFixed(1), x: Math.round(x), y: Math.round(y), node: i }; }
        }
      }
    }
  }
  return JSON.stringify({ worst: +worst.toFixed(2), where });
})()
