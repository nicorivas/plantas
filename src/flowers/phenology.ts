/* El tiempo de una flor: botón que crece, apertura, flor abierta, marchitez y caída
 * (referencias/flores-morfologia.md §4, flores-render.md §6).
 *
 * Todo va en el reloj de flores de la planta (`PlantView.bloom`): mientras crece es el de las
 * hojas (de 0 a `OPEN_END`) y, si la especie lo pide (`Species.bloomSpeed`), sigue después a esa
 * velocidad. Cada flor tiene su nacimiento (aparece el botón), cuándo empieza a abrir, cuánto
 * tarda, cuánto dura abierta y cuánto tarda en marchitarse. El sombreador hace la misma cuenta
 * (`PHENOLOGY_GLSL`) con el reloj como uniforme: nada se toca por cuadro en la CPU.
 */

export interface FlowerTime {
  /** Cuándo aparece el botón. */
  birth: number;
  /** Cuándo empieza a abrir. */
  open: number;
  /** Cuánto tarda en abrir. */
  dur: number;
  /** Cuánto dura abierta. */
  life: number;
  /** Cuánto tarda en marchitarse. */
  wilt: number;
  /** Cada cuánto vuelve a empezar (0, nunca). */
  period: number;
}

export interface FlowerStage {
  /** El botón, de recién nacido (0) a listo para abrir (1). */
  grow: number;
  /** La apertura, de 0 (botón) a 1 (abierta), suavizada. */
  e: number;
  /** La marchitez, de 0 a 1. */
  w: number;
  /** Cuánto queda del cabeceo del botón: 1 colgando, 0 derecha (se endereza en el tramo antes de abrir). */
  nod: number;
}

const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** La parte del período que una flor pasa en botón antes de volver a abrir. */
export const REBUD = 0.15;

/** El estado de una flor con el reloj en `clock`. */
export function flowerStage(t: FlowerTime, clock: number, out: FlowerStage = { grow: 0, e: 0, w: 0, nod: 1 }): FlowerStage {
  let c = clock, birth = t.birth;
  // una flor que vuelve a empezar: después de su primer ciclo, el reloj da vueltas y cada vuelta
  // empieza con un botón que crece
  if (t.period > 0 && c > t.open) {
    const P = t.period, ph = ((c - t.open + REBUD * P) % P + P) % P - REBUD * P;
    c = t.open + ph;
    if (clock - t.open > P * (1 - REBUD)) birth = t.open - REBUD * P;
  }
  out.grow = sstep(birth, Math.max(birth + 1e-3, t.open), c) * (c >= birth ? 1 : 0);
  out.e = sstep(t.open, t.open + Math.max(1e-3, t.dur), c);
  out.w = Math.min(1, Math.max(0, (c - t.open - t.dur - t.life) / Math.max(1e-3, t.wilt)));
  out.nod = 1 - sstep(t.open - Math.max(1e-3, t.dur), t.open, c);
  return out;
}

/*
 * Lo mismo en GLSL. `aTime` = (open, dur, life, wilt); `birth` y `period` aparte. Deja la etapa en
 * las globales gGrow, gE, gW, gNod.
 */
export const PHENOLOGY_GLSL = /* glsl */ `
float gGrow; float gE; float gW; float gNod;
void flowerStage(float clock, float birth, vec4 T, float period) {
  float c = clock, b = birth;
  if (period > 0.0 && c > T.x) {
    float ph = mod(c - T.x + ${REBUD.toFixed(3)} * period, period) - ${REBUD.toFixed(3)} * period;
    if (clock - T.x > period * ${(1 - REBUD).toFixed(3)}) b = T.x - ${REBUD.toFixed(3)} * period;
    c = T.x + ph;
  }
  gGrow = c >= b ? smoothstep(b, max(b + 1e-3, T.x), c) : 0.0;
  gE = smoothstep(T.x, T.x + max(1e-3, T.y), c);
  gW = clamp((c - T.x - T.y - T.z) / max(1e-3, T.w), 0.0, 1.0);
  gNod = 1.0 - smoothstep(T.x - max(1e-3, T.y), T.x, c);
}
`;
