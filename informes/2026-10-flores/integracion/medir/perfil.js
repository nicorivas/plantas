// La CPU de la demo por franjas de scroll (cada 400 px), 8 s de ida y vuelta, y los nodos de las plantas de flores.
(async () => {
  const g = window.jardin, scroll = 3600, rows = {};
  let k = 0; const t0 = performance.now();
  while (performance.now() - t0 < 8000) {
    await new Promise((r) => requestAnimationFrame(r));
    window.scrollTo(0, scroll * (0.5 - 0.5 * Math.cos(k * 0.05))); k++;
    const b = Math.round(scrollY / 400) * 400; (rows[b] ||= []).push(g.stats().frameMs);
  }
  const out = {};
  for (const b in rows) { const a = rows[b].sort((x, y) => x - y); out[b] = [a.length, +a[a.length >> 1].toFixed(1), +a[Math.floor(a.length * 0.9)].toFixed(1)]; }
  const fl = g.plants.filter(p => p.anchor?.el?.id === "suelo-flores" || p.anchor?.el?.id === "f-copihue" || p.anchor?.el?.id === "e-flores").map(p => [p.species.kind, p.view?.bend.n]);
  return JSON.stringify({ out, fl });
})()
