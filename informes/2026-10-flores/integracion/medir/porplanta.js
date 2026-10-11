// La penetración por planta (cada 3 cuadros, 6 s, con scroll si window.__scroll): qué planta entra y cuánto.
(async () => {
  const g = window.jardin || window.garden, scroll = window.__scroll || 0, all = g.plants, worst = new Map();
  let k = 0; const t0 = performance.now();
  while (performance.now() - t0 < 6000) {
    await new Promise((r) => requestAnimationFrame(r));
    if (scroll) window.scrollTo(0, scroll * (0.5 - 0.5 * Math.cos(k * 0.05)));
    k++;
    if (k % 3) continue;
    for (const p of all) {
      g.plants = [p]; const q = g.penetration(); g.plants = all;
      const m = Math.max(q.branches, q.leaves, q.flowers);
      if (m > 0) { const key = all.indexOf(p) + ":" + (p.species.kind || "?") + ":" + (p.anchor?.el?.id || p.anchor?.el?.className || ""); const o = worst.get(key) || { b: 0, l: 0, f: 0 }; o.b = Math.max(o.b, q.branches); o.l = Math.max(o.l, q.leaves); o.f = Math.max(o.f, q.flowers); worst.set(key, o); }
    }
  }
  return JSON.stringify([...worst]);
})()
