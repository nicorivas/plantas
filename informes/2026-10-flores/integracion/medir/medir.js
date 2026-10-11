// 4 s cuadro a cuadro: CPU (frameMs) y GPU, mediana y p90; la penetración (ramas, hojas, las que
// caen y las flores) cada 4 cuadros, el máximo; con scroll de ida y vuelta si window.__scroll. Con
// window.__pen = false no mide la penetración (tarda de 1 a 30 ms y el cuadro siguiente paga dos
// pasos de física): es la CPU limpia.
(async () => {
  const g = window.jardin || window.garden, scroll = window.__scroll || 0;
  const cpu = [], gpu = [], pen = { branches: 0, leaves: 0, falling: 0, flowers: 0 };
  let k = 0; const t0 = performance.now();
  while (performance.now() - t0 < 4000) {
    await new Promise((r) => requestAnimationFrame(r));
    if (scroll) window.scrollTo(0, scroll * (0.5 - 0.5 * Math.cos(k * 0.05)));
    k++;
    const s = g.stats(); cpu.push(s.frameMs); if (s.gpuMs >= 0) gpu.push(s.gpuMs);
    if (window.__pen !== false && k % 4 === 0) { const p = g.penetration(); for (const key in pen) pen[key] = Math.max(pen[key], p[key] ?? 0); }
  }
  const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return +(b[Math.floor(p * (b.length - 1))] ?? -1).toFixed(2); };
  const s = g.stats();
  for (const key in pen) pen[key] = +pen[key].toFixed(2);
  return JSON.stringify({ r: s.renderer, cpu50: q(cpu, .5), cpu90: q(cpu, .9), gpu50: q(gpu, .5), gpu90: q(gpu, .9), plants: s.plants, nodes: s.nodes, pen, sw: document.documentElement.scrollWidth, w: innerWidth, frames: cpu.length });
})()
