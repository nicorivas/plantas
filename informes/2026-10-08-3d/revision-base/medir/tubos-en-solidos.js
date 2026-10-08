(() => {
  const g = window.jardin || window.garden; const S = g.world.solids;
  let worst = 0, where = null, count = 0;
  for (const p of g.plants) {
    const v = p.view; if (!v) continue; const b = v.bend, sk = v.sk;
    for (let i = 0; i < b.n; i++) {
      if (sk.parent[i] < 0 || b.pinned[i]) continue;
      let d = 0, k = i; while (k >= 0 && !b.pinned[k] && d < 3) { k = sk.parent[k]; d++; } if (d < 3) continue;
      const r = sk.radius[i];
      if (r < 1.5) continue;
      for (const s of S) {
        if (s.glyph === -2) continue;
        if (b.z[i] < (s.back || 0)) continue;
        const dx = Math.max(s.x - b.x[i], 0, b.x[i] - (s.x + s.w)), dy = Math.max(s.y - b.y[i], 0, b.y[i] - (s.y + s.h));
        const dist = Math.hypot(dx, dy), into = r - dist;
        if (into > 0.5) count++;
        if (into > worst) { worst = into; where = { r: +r.toFixed(1), dist: +dist.toFixed(1), x: Math.round(b.x[i]), y: Math.round(b.y[i]), glyph: s.glyph }; }
      }
    }
  }
  return JSON.stringify({ worst: +worst.toFixed(1), count, where });
})()
