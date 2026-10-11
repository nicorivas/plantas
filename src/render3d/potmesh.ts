/* El dibujo 3D de un macetero: arma el cuerpo (pots3d.ts), le pinta la piel con el dibujo del 2D
 * (`paintPotSkin`, sin las franjas de luz: la luz es de la escena) y la tierra de arriba, y lo
 * sube a three.js. Un material por macetero (Lambert con el sol de las plantas y un brillo para
 * los esmaltes y el cobre); el vidrio, una cáscara transparente aparte; las patas y las cuerdas.
 * Dos o tres llamadas de dibujo por macetero, más la pasada de sombras.
 */

import {
  BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, DoubleSide, Group, LineBasicMaterial, LineLoop, LineSegments, Mesh,
  MeshLambertMaterial, SRGBColorSpace, type Material, type Texture,
} from "three";
import type { PotView } from "../plant";
import { type PotGeom, type PotColors, paintPotSkin, paintSoilTop, potColors } from "../pot";
import type { Palette } from "../species/types";
import { linearRGB } from "./light";
import { withSun } from "./materials";
import { type PotMeshData, glassShell, lathe, mouthTilt, potBase, potProfile, potSides, shearPot, skinLayout, soilDepth } from "./pots3d";
import type { BuildContext3D, PotPart } from "./registry";

const rgb = (c: string) => linearRGB(c) as [number, number, number];

/** Brillo por terminación: cuánto y qué tan concentrado (el esmalte, chico y fuerte; el cobre, metal). */
export function potGloss(finish: string): { gloss: number; shine: number; metal: boolean } {
  switch (finish) {
    case "ceramic": case "painted": return { gloss: 0.5, shine: 40, metal: false };
    case "reactive": case "dipped": return { gloss: 0.45, shine: 30, metal: false };
    case "dark": return { gloss: 0.4, shine: 36, metal: false };
    case "copper": return { gloss: 0.7, shine: 14, metal: true };
    case "glass": return { gloss: 0.8, shine: 60, metal: false };
    case "stone": case "concrete": case "terrazzo": return { gloss: 0.06, shine: 8, metal: false };
    default: return { gloss: 0, shine: 1, metal: false };
  }
}

function meshOf(D: PotMeshData, m: Material, shadow = true) {
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(D.position, 3));
  geo.setAttribute("normal", new BufferAttribute(D.normal, 3));
  geo.setAttribute("color", new BufferAttribute(D.color, 3));
  geo.setAttribute("uv", new BufferAttribute(D.uv, 2));
  geo.setIndex(new BufferAttribute(D.index, 1));
  const o = new Mesh(geo, m);
  o.castShadow = shadow; o.receiveShadow = true; o.frustumCulled = false;
  return o;
}

/**
 * El material del macetero: Lambert con el sol de las plantas (`withSun`), la piel y un brillo
 * de Blinn hacia quien mira (la cámara es ortográfica: la vista es +z). En el metal el brillo
 * toma el color de la piel.
 */
function potMaterial(map: Texture | null, finish: string) {
  const m = withSun(new MeshLambertMaterial({ vertexColors: true, map }));
  const G = potGloss(finish);
  if (G.gloss > 0) {
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => {
      prev.call(m, s, r);
      s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", /* glsl */ `
        {
          vec3 hv = normalize(uSun + vec3(0.0, 0.0, 1.0));
          float sp = pow(max(dot(normal, hv), 0.0), ${G.shine.toFixed(1)}) * ${G.gloss.toFixed(2)};
          outgoingLight += sp * ${G.metal ? "mix(vec3(1.0), diffuseColor.rgb * 2.0, 0.6)" : "vec3(1.0)"};
        }
        #include <opaque_fragment>`);
    };
    const key = m.customProgramCacheKey.bind(m);
    m.customProgramCacheKey = () => key() + "|brillo-" + finish;
  }
  return m;
}

/**
 * El vidrio: apenas teñido de frente y más opaco en el canto (Fresnel), con su brillo. Sin sombra
 * propia: un vidrio deja pasar casi toda la luz.
 */
function glassMaterial(tint: string) {
  const m = withSun(new MeshLambertMaterial({ color: tint, transparent: true, depthWrite: false, side: DoubleSide }));
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", /* glsl */ `
      {
        float edge = 1.0 - abs(normal.z);
        vec3 hv = normalize(uSun + vec3(0.0, 0.0, 1.0));
        float sp = pow(max(dot(normal, hv), 0.0), 60.0) * 0.9;
        outgoingLight += sp;
        // las dos caras se suman: 0,04 cada una (con 0,07 la esfera se veía lechosa en latte)
        diffuseColor.a = clamp(0.04 + 0.55 * pow(edge, 3.0) + sp, 0.0, 0.9);
      }
      #include <opaque_fragment>`);
  };
  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => key() + "|vidrio";
  return m;
}

/**
 * El labio de la abertura de la esfera de vidrio. La boca de la esfera no se deforma (`mouthTilt`
 * da 0) y de frente el aro se ve de canto: sin esto la esfera se lee cerrada. Como el 2D, un aro
 * visto un poco desde arriba (la elipse de 0,22 del radio), en el borde de la abertura.
 */
function globeLip(R: number, color: string) {
  const open = 0.55, cy = -0.1 * R, oy = cy - R * Math.sqrt(1 - open * open), r = R * open, n = 40;
  const P = new Float32Array(n * 3);
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2, z = r * Math.sin(a);
    P.set([r * Math.cos(a), oy + 0.22 * z, z], j * 3);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(P, 3));
  const l = new LineLoop(geo, new LineBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false }));
  l.frustumCulled = false; l.renderOrder = 3;
  return l;
}

/** Pinta la piel y la tierra de un macetero en un lienzo (en el navegador). */
function paintSkin(g: PotGeom, c: PotColors, hanging: boolean, scale: number) {
  const L = skinLayout(g, scale);
  const cv = document.createElement("canvas");
  cv.width = L.width; cv.height = L.height;
  const x = cv.getContext("2d")!;
  x.save(); x.translate(L.skin[0], L.skin[1]); x.scale(scale, scale);
  paintPotSkin(x, g, c, hanging);
  x.restore();
  x.save(); x.translate(L.soil[0], L.soil[1]); x.scale(scale, scale);
  // la tierra de la kokedama es el musgo de la bola (no se ve tierra arriba)
  paintSoilTop(x, g, c, L.soilR);
  x.restore();
  x.fillStyle = "#ffffff"; x.fillRect(L.white[0] - 2, L.white[1] - 2, 4, 4);
  return { canvas: cv, L };
}

export class PotMesh implements PotPart {
  readonly object = new Group();
  private mats: Material[] = [];
  private tex: Texture | null = null;
  /** Las cuerdas de un macetero colgado: del borde del elemento a tres puntos del borde. */
  private cords: LineSegments | null = null;
  constructor(pv: PotView, palette: Palette, ctx?: BuildContext3D) {
    const g = pv.geom, c = potColors(g.spec, palette), s = g.spec;
    if (pv.hangFrom) {
      const geo = new BufferGeometry();
      geo.setAttribute("position", new BufferAttribute(new Float32Array(18), 3));
      this.cords = new LineSegments(geo, new LineBasicMaterial({ color: c.cord }));
      this.cords.frustumCulled = false;
      this.object.add(this.cords);
      if (g.mouth !== "dome" && g.mouth !== "globe") {
        // el nudo de abajo y la borla, como en 2D
        const H = s.height, k = mouthTilt(g), zf = 0;
        const pts: number[] = [0, H, zf, 0, H + 5, zf];
        for (let j = -3; j <= 3; j++) pts.push(j * 0.7, H + 5, zf, j * 1.3, H + 17 - Math.abs(j) * 0.8, zf + k);
        const tg = new BufferGeometry();
        tg.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
        const tl = new LineSegments(tg, new LineBasicMaterial({ color: c.cord }));
        tl.frustumCulled = false;
        this.object.add(tl);
      }
    }
    const scale = Math.min(2, Math.max(1, ctx?.dpr ?? 1)) * 1.5;
    let map: Texture | null = null, L: ReturnType<typeof skinLayout> | null = null;
    if (typeof document !== "undefined") {
      const P = paintSkin(g, c, !!pv.hangFrom, scale);
      const t = new CanvasTexture(P.canvas);
      t.colorSpace = SRGBColorSpace; t.flipY = false; t.anisotropy = ctx?.anisotropy ?? 1;
      map = this.tex = t; L = P.L;
    }
    const k = mouthTilt(g), H = s.height;
    const body = lathe(potProfile(g, c), potSides(g), rgb, L ? { W: s.width, L } : undefined);
    shearPot(body, k, H, soilDepth(g));
    const mat = potMaterial(map, s.finish);
    this.mats.push(mat);
    this.object.add(meshOf(body, mat));
    if (s.finish === "glass") {
      const shell = lathe(glassShell(g, c), potSides(g), rgb);
      shearPot(shell, k, H);
      const gm = glassMaterial(c.body);
      this.mats.push(gm);
      const o = meshOf(shell, gm, false);
      o.renderOrder = 2;
      this.object.add(o);
      if (g.mouth === "globe") this.object.add(globeLip(s.width / 2, c.body));
    }
    const B = potBase(g, c);
    if (B.saucer) this.object.add(meshOf(lathe(B.saucer, 40, rgb, L ? { W: s.width, L } : undefined), mat));
    for (const Lg of B.legs) {
      const lm = withSun(new MeshLambertMaterial({ color: Lg.col }));
      this.mats.push(lm);
      const leg = new Mesh(new CylinderGeometry(Lg.r, Lg.r * 0.8, Lg.h, 6), lm);
      leg.position.set(Lg.x, s.height + Lg.h / 2, Lg.z);
      leg.castShadow = true; leg.frustumCulled = false;
      this.object.add(leg);
    }
  }
  update(pv: PotView) {
    // el eje al medio de la caja, a la profundidad del macetero; y desde la boca hacia abajo
    this.object.position.set(pv.box.x + pv.box.w / 2, pv.box.y, pv.z);
    if (this.cords && pv.hangFrom) {
      const a = this.cords.geometry.getAttribute("position") as BufferAttribute, h = pv.geom.half[0];
      const hx = pv.hangFrom[0] - this.object.position.x, hy = pv.hangFrom[1] + 3 - pv.box.y;
      const k = mouthTilt(pv.geom);
      const ends = [[-h * 0.94, h * 0.2], [h * 0.94, h * 0.2], [0, -h * 0.9]];
      // las cuerdas llegan al borde ya deformado (la boca a la vista)
      ends.forEach(([x, z], j) => { a.setXYZ(2 * j, hx, hy, 0); a.setXYZ(2 * j + 1, x, k * z, z); });
      a.needsUpdate = true;
    }
  }
  dispose() {
    this.object.traverse((o) => {
      if (!(o instanceof Mesh) && !(o instanceof LineSegments) && !(o instanceof LineLoop)) return;
      o.geometry.dispose();
      if (!(o instanceof Mesh)) (o.material as Material).dispose();
    });
    for (const m of this.mats) m.dispose();
    this.tex?.dispose();
    this.object.removeFromParent();
  }
}
