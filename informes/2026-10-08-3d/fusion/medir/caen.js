(async () => {
  const g = window.jardin || window.garden; const scroll = window.__scroll || 0;
  const f = g.falling, S = () => g.world.solids; let k = 0; const t0 = performance.now(); const hits = []; let prev = new Uint8Array(0);
  const pen = (x, y, z, s) => { const dx = Math.min(x - s.x, s.x + s.w - x), dy = Math.min(y - s.y, s.y + s.h - y); if (dx <= 0 || dy <= 0) return 0; const d = Math.min(dx, dy); const back = s.back ?? 0; if (back <= 0) return d; const dz = z - back; return dz <= 0 ? 0 : Math.min(d, dz); };
  while (performance.now() - t0 < 6000) {
    await new Promise(r => requestAnimationFrame(r));
    if (scroll) window.scrollTo(0, scroll * (0.5 - 0.5 * Math.cos(k * 0.05)));
    k++;
    for (let i = 0; i < f.count; i++) {
      if (f.isDead(i) || f.isResting(i)) continue;
      let worst = 0, ws = null, probe = 0, q = 0, reach = 0;
      f.probes(i, (x, y, z) => { for (const s of S()) { const p = pen(x, y, z, s); if (p > worst) { worst = p; ws = s; probe = q; } } reach = Math.max(reach, Math.hypot(x - f.x[i], y - f.y[i], z - f.z[i])); q++; });
      if (worst > 0.05 && hits.length < 12) hits.push({ k, i, worst: +worst.toFixed(2), probe, reach: +(reach / f.len[i]).toFixed(2), dist: ws ? +Math.hypot(Math.max(ws.x - f.x[i], 0, f.x[i] - ws.x - ws.w), Math.max(ws.y - f.y[i], 0, f.y[i] - ws.y - ws.h)).toFixed(1) : -1, was: prev[i], vy: +f.vy[i].toFixed(1), age: +f.age[i].toFixed(2), sy: Math.round(scrollY), c: [f.x[i], f.y[i], f.z[i]].map(Math.round), len: +f.len[i].toFixed(1), solid: { x: Math.round(ws.x), y: Math.round(ws.y), w: Math.round(ws.w), h: Math.round(ws.h), back: ws.back, glyph: ws.glyph } });
    }
    prev = Uint8Array.from(f.state.subarray(0, f.count));
  }
  return JSON.stringify(hits);
})()
