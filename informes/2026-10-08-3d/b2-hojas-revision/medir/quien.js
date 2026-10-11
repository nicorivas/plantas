(async () => {
  const g = window.jardin || window.garden; const scroll = window.__scroll || 0;
  const all = g.plants; const worst = {}; let k = 0; const t0 = performance.now();
  while (performance.now() - t0 < 5000) {
    await new Promise(r => requestAnimationFrame(r));
    if (scroll) window.scrollTo(0, scroll * (0.5 - 0.5 * Math.cos(k * 0.05)));
    k++;
    if (k % 3) continue;
    for (let i = 0; i < all.length; i++) {
      g.plants = [all[i]]; const p = g.penetration(); g.plants = all;
      const m = Math.max(p.branches, p.leaves);
      if (m > 0.01) { const key = i + ':' + (all[i].species?.kind ?? '?'); const w = worst[key] || { b: 0, l: 0, n: 0, sy: 0 }; if (m > Math.max(w.b, w.l)) w.sy = Math.round(scrollY); w.b = Math.max(w.b, p.branches); w.l = Math.max(w.l, p.leaves); w.n++; worst[key] = w; }
    }
  }
  return JSON.stringify(worst);
})()
