// mueve las tarjetas que se arrastran del macizo de un lado a otro sobre las flores (como un arrastre) y mide la
// penetración cada 3 cuadros; después las deja quietas 3 s (las matas vuelven a crecer) y sigue midiendo
(async () => {
  const g = window.jardin, M = document.getElementById("macizo");
  M.scrollIntoView(); scrollBy(0, -100);
  const cards = [...M.querySelectorAll("[data-drag]")], W = M.clientWidth;
  const W2 = {}; const pen = { branches: 0, leaves: 0, falling: 0, flowers: 0 }, cpu = [];
  let k = 0; const t0 = performance.now();
  while (performance.now() - t0 < 9000) {
    await new Promise((r) => requestAnimationFrame(r));
    const t = (performance.now() - t0) / 1000;
    if (t < 6) cards.forEach((c, i) => { const ph = t * 0.7 + i * 1.7; c.style.transform = `translate(${Math.sin(ph) * W * 0.3}px, ${(i ? 160 : 40) + Math.sin(ph * 1.3) * 40}px)`; });
    k++; cpu.push(g.stats().frameMs);
    if (k % 3 === 0) { const all = g.plants; for (const p of all) { g.plants = [p]; const q = g.penetration(); g.plants = all; const m = Math.max(q.branches, q.leaves, q.flowers); if (m > 0.01) { const key = all.indexOf(p) + ":" + p.species.kind + ":" + (p.anchor?.el?.id || "") + ":" + (t < 6 ? "mov" : "quieta"); W2[key] = Math.max(W2[key] || 0, +m.toFixed(2)); } } }
  }
  const a = cpu.sort((x, y) => x - y);
  return JSON.stringify({ W2, cpu50: +a[a.length >> 1].toFixed(1), cpu90: +a[Math.floor(a.length * 0.9)].toFixed(1), frames: a.length });
})()
