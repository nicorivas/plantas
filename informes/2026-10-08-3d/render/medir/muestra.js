// Mide un jardín tres segundos, cuadro a cuadro: CPU (frameMs) y GPU (gpuMs), mediana y p90, y la
// penetración al final. Para `agent-browser eval "$(cat muestra.js)"` con la página abierta.
// Con window.__scroll = N antes, hace scroll de ida y vuelta hasta N px mientras mide.
(async () => {
  const g = window.jardin || window.garden;
  const cpu = [], gpu = [], calls = [];
  const scroll = window.__scroll;
  const t0 = performance.now();
  let k = 0;
  while (performance.now() - t0 < 3000) {
    await new Promise(r => requestAnimationFrame(r));
    if (scroll) window.scrollTo(0, scroll * (0.5 - 0.5 * Math.cos(k++ * 0.05)));
    const s = g.stats(); cpu.push(s.frameMs); if (s.gpuMs >= 0) gpu.push(s.gpuMs); calls.push(s.drawCalls ?? 0);
  }
  const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return +(b[Math.floor(p * (b.length - 1))] ?? -1).toFixed(2); };
  const s = g.stats(), pen = g.penetration();
  return JSON.stringify({ r: s.renderer, cpu50: q(cpu, .5), cpu90: q(cpu, .9), gpu50: q(gpu, .5), gpu90: q(gpu, .9), calls: q(calls, .5), nodes: s.nodes, leaves: s.leaves, falling: s.falling + s.resting, fb: s.fallback, pen: Math.max(pen.branches, pen.leaves, pen.falling).toFixed(2), frames: cpu.length });
})()
