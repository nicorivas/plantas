// Solo la CPU, sin medir la penetración entre cuadros (penetration() tarda de 1 a 30 ms y el
// cuadro siguiente paga dos pasos de física): mediana / p90 / p99 de frameMs, cuánto de eso es
// dibujo (Renderer3D.draw) y cuántos pasos de física hubo en los cuadros más caros.
(async () => {
  const g = window.jardin || window.garden, R = g.r3, scroll = window.__scroll || 0;
  const draw = [], cpu = [], spikes = [];
  let dms = 0;
  const orig = R && R.draw.bind(R);
  if (R) R.draw = (f) => { const t = performance.now(); orig(f); dms = performance.now() - t; };
  let k = 0; const t0 = performance.now();
  while (performance.now() - t0 < 4000) {
    await new Promise(r => requestAnimationFrame(r));
    if (scroll) window.scrollTo(0, scroll * (0.5 - 0.5 * Math.cos(k * 0.05)));
    k++;
    const s = g.stats(); cpu.push(s.frameMs); draw.push(dms);
    if (s.frameMs > 8) spikes.push([+s.frameMs.toFixed(1), +dms.toFixed(1), Math.round(scrollY)]);
  }
  if (R) R.draw = orig;
  const q = (a, p) => { const b = [...a].sort((x, y) => x - y); return +(b[Math.floor(p * (b.length - 1))] ?? -1).toFixed(2); };
  return JSON.stringify({ frames: cpu.length, cpu50: q(cpu, .5), cpu90: q(cpu, .9), cpu99: q(cpu, .99), draw50: q(draw, .5), draw90: q(draw, .9), spikes: spikes.slice(0, 12) });
})()
