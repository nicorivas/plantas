// Las elipses de copa de cada planta, en coordenadas de la ventana, para copas.py.
// Uso: agent-browser eval "$(cat copas.js)" > copas.json
(() => {
  const gs = window.jardines?.todos ?? [window.jardin || window.garden];
  const out = [];
  for (const g of gs) {
    const r = g.stats().renderer;
    for (const p of g.plants) {
      const c = p.view?.sk.crown;
      if (!c) continue;
      out.push({ r, x: Math.round(c.x - scrollX), y: Math.round(c.y - scrollY), rx: Math.round(c.rx), ry: Math.round(c.ry) });
    }
  }
  return JSON.stringify(out);
})()
