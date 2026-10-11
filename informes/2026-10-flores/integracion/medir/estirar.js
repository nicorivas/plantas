// «Estira el borde»: agranda y achica la tarjeta del prado 5 s y mide la penetración por planta.
(async () => {
  const g = window.jardin, E = document.getElementById("e-flores");
  E.scrollIntoView(); scrollBy(0, -250);
  const W = {}; let k = 0; const t0 = performance.now();
  while (performance.now() - t0 < 8000) {
    await new Promise((r) => requestAnimationFrame(r));
    const t = (performance.now() - t0) / 1000;
    if (t < 5) { E.style.width = (300 + 260 * Math.sin(t * 1.2) ** 2) + "px"; E.style.height = (150 + 80 * Math.sin(t * 0.9) ** 2) + "px"; }
    if (++k % 3) continue;
    const all = g.plants;
    for (const p of all) { g.plants = [p]; const q = g.penetration(); g.plants = all; const m = Math.max(q.branches, q.leaves, q.flowers); if (m > 0.01) { const key = p.species.kind + ":" + (p.anchor?.el?.id || "") + ":" + (t < 5 ? "mov" : "quieta"); W[key] = Math.max(W[key] || 0, +m.toFixed(2)); } }
  }
  return JSON.stringify(W);
})()
