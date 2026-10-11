(async () => {
  const W = "/private/tmp/claude-501/-Users-nico-Life/550c8f5d-242d-4a39-b330-fb6bbc1e5627/scratchpad/taller3d/b4-volumenes";
  const S3 = await import(`/@fs${W}/src/render3d/succulent3d.ts`);
  const G = await import(`/@fs${W}/src/core/geom.ts`);
  const g = window.jardin || window.garden;
  const solids = g.world.solids.filter(s => s.glyph !== -2); const FIT = !window.__sinFit;
  const out = [];
  for (const p of g.plants) {
    const v = p.view; if (!v || !S3.isFleshy(v)) continue;
    const M = S3.fleshyLeafMesh(v.look.leaf);
    const I = S3.buildFleshyInstances(v.sk, v.leaves.colors, () => [1, 1, 1]);
    S3.updateFleshyInstances(I, v, 1e9); if (FIT) S3.fitFleshy(I, S3.fleshySection(M), g.world.solids);
    let worst = 0, worstMid = 0, worstChord = 0;
    const nv = M.position.length / 3;
    for (let i = 0; i < I.count; i++) {
      const L = I.base[i * 4 + 3]; if (L <= 0) continue;
      let t = [I.tip[i*3], I.tip[i*3+1], I.tip[i*3+2]]; let tl = Math.hypot(...t); t = t.map(a => a / tl);
      let n = [I.norm[i*3], I.norm[i*3+1], I.norm[i*3+2]]; const dn = n[0]*t[0]+n[1]*t[1]+n[2]*t[2];
      n = n.map((a, k) => a - dn * t[k]); const nl = Math.hypot(...n); n = n.map(a => a / nl);
      const w = [n[1]*t[2]-n[2]*t[1], n[2]*t[0]-n[0]*t[2], n[0]*t[1]-n[1]*t[0]];
      const ws = I.shape[i*4+1], curl = I.shape[i*4], kk = FIT ? I.shape[i*4+3] : 1;
      for (let q = 0; q < nv; q++) {
        const u = M.position[q*3], py = M.position[q*3+1] * ws, pz = (M.position[q*3+2] * ws - curl * u * u * 0.5) * kk;
        const P = [0,1,2].map(k => I.base[i*4+k] + (t[k]*u + w[k]*py + n[k]*pz) * L);
        for (const s of solids) { const d = G.penetration3(P[0], P[1], P[2], s, 0); if (d > worst) worst = d; }
        // sin la curva (solo el grosor)
        const pz0 = M.position[q*3+2] * ws;
        const P0 = [0,1,2].map(k => I.base[i*4+k] + (t[k]*u + w[k]*py + n[k]*pz0) * L);
        for (const s of solids) { const d = G.penetration3(P0[0], P0[1], P0[2], s, 0); if (d > worstChord) worstChord = d; }
      }
    }
    out.push(`${v.look.leaf.name}:${worst.toFixed(1)}/${worstChord.toFixed(1)}`);
  }
  return out.join(" ");
})()
