(async () => {
  const g = window.jardin || window.garden;
  const cpu = [], gpu = [];
  const scroll = window.__scroll;
  let penMax = 0, k = 0;
  const t0 = performance.now();
  while (performance.now() - t0 < 4000) {
    await new Promise(r => requestAnimationFrame(r));
    if (scroll) window.scrollTo(0, scroll * (0.5 - 0.5 * Math.cos(k * 0.05)));
    k++;
    const s = g.stats(); cpu.push(s.frameMs); if (s.gpuMs >= 0) gpu.push(s.gpuMs);
    if (k % 4 === 0) { const p = g.penetration(); penMax = Math.max(penMax, p.branches, p.leaves, p.falling); }
  }
  const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return +(b[Math.floor(p * (b.length - 1))] ?? -1).toFixed(2); };
  const s = g.stats();
  return JSON.stringify({ r: s.renderer, cpu50: q(cpu, .5), cpu90: q(cpu, .9), cpu99: q(cpu, .99), gpu50: q(gpu, .5), gpu90: q(gpu, .9), calls: s.drawCalls, n: s.nodes, l: s.leaves, penMax: +penMax.toFixed(2), frames: cpu.length });
})()
