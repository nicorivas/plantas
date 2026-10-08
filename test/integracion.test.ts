/* Integración: lo que se agregó al juntar las pistas. Las hojas fuera de la ventana no
 * aletean pero siguen sin entrar en los divs, y todo lo que muestra el vivero se exporta. */

import { describe, expect, it } from "vitest";
import { penetration } from "../src/core/geom";
import { rng } from "../src/core/rng";
import * as P from "../src";
import { DEFAULT_LEAF, LeafModel } from "../src/physics/leaves";
import { Wind } from "../src/physics/wind";
import { dressLeaves } from "../src/plant";
import { mocha } from "../src/render/palette";
import { tree } from "../src/species/tree";
import { GROUND, context, growIn, placePins } from "./helpers";

describe("hojas fuera de la ventana", () => {
  const setup = () => {
    const sp = tree({ height: 260, leaf: "elliptic", leafSize: 26 });
    const { grown, model } = growIn(sp, context(GROUND, 0, 0.3, [GROUND]));
    placePins(grown, model, GROUND);
    model.rebuild([], []);
    const leaves = new LeafModel(grown.skeleton.leaves, { ...DEFAULT_LEAF }, rng(1));
    dressLeaves(leaves, sp.look(mocha), mocha, 9);
    return { grown, model, leaves };
  };

  it("no aletean: con viento, su ángulo sigue a la rama y nada más", () => {
    const { model, leaves } = setup();
    const wind = new Wind(3, { strength: 1.2 });
    const lejos = [-1e6, -1e6, -1e6 + 1, -1e6 + 1] as const;
    const DT = 1 / 60;
    for (let k = 0; k < 120; k++) {
      wind.advance(DT);
      leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, [], [], rng(k), null, lejos);
    }
    for (let i = 0; i < leaves.set.count; i++) expect(leaves.phi[i]).toBe(0);
    // y en la ventana sí
    for (let k = 0; k < 120; k++) {
      wind.advance(DT);
      leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, [], [], rng(k), null, null);
    }
    let moved = 0;
    for (let i = 0; i < leaves.set.count; i++) if (Math.abs(leaves.phi[i]) > 1e-3) moved++;
    expect(moved).toBeGreaterThan(leaves.set.count / 2);
  });

  it("no entran en un div que les baja encima aunque no se vean", () => {
    const { grown, model, leaves } = setup();
    const wind = new Wind(3, { strength: 0.6 });
    const lejos = [-1e6, -1e6, -1e6 + 1, -1e6 + 1] as const;
    const card = { x: 300, y: 380, w: 220, h: 60 };
    const DT = 1 / 60;
    let worst = 0;
    for (let k = 0; k < 400; k++) {
      card.y = 380 + Math.min(k, 200) * 0.6;
      wind.advance(DT);
      model.step(DT, (_i, x, y, o) => wind.at(x, y, o), [card], []);
      leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, [card], [], rng(k), null, lejos);
      const S = grown.skeleton.leaves;
      for (let i = 0; i < S.count; i++) {
        const n = S.node[i];
        if (penetration(model.x[n], model.y[n], card, 0) > 0) continue;
        const Pr = leaves.geoms[i].probes, a = leaves.angle[i], L = S.length[i], ws = leaves.ws[i] || leaves.flip[i];
        for (let q = 0; q < Pr.length; q += 2) {
          const px = Pr[q] * L, py = Pr[q + 1] * L * ws;
          worst = Math.max(worst, penetration(model.x[n] + px * Math.cos(a) - py * Math.sin(a), model.y[n] + px * Math.sin(a) + py * Math.cos(a), card, 0));
        }
      }
    }
    expect(worst).toBe(0);
  });
});

describe("el catálogo del vivero", () => {
  // lo mismo que lista demo/index.html: si una especie deja de exportarse, el vivero se rompe
  const NOMBRES = [
    "monstera", "alocasia", "calathea", "pilea", "fiddleLeaf", "banana", "vine", "fern", "tree", "conifer", "bush", "flowers", "grass",
    "fittonia", "maranta", "anthurium", "caladium", "begonia", "birkin", "peperomia", "coleus", "syngonium", "tradescantia",
    "sansevieria", "spiderPlant", "areca", "kentia", "zamioculcas", "strelitzia", "rubberPlant", "peaceLily", "orchid", "bostonFern",
    "echeveria", "aloe", "haworthia", "cooperi", "agave", "jade", "burrosTail", "pearls", "lithops",
    "saguaro", "quisco", "oldMan", "barrel", "mammillaria", "copiapoa", "opuntia", "trigona", "schlumbergera",
    "oak", "birch", "olive", "stonePine", "cypress", "araucaria", "quillay", "peumo", "planeTree", "beech",
  ];
  it.each(NOMBRES)("%s se exporta y crece", (n) => {
    const make = (P as unknown as Record<string, (o?: object) => P.Species>)[n];
    expect(typeof make).toBe("function");
    const { grown } = growIn(make({}), context(GROUND, 0, 0.5, [GROUND]));
    expect(grown.skeleton.count).toBeGreaterThan(1);
  });
  it("las 15 formas y las 16 terminaciones de macetero", () => {
    expect(P.POT_SHAPES.length).toBe(15);
    expect(P.POT_FINISHES.length).toBe(16);
  });
});
