/* plantas: plantas procedurales que crecen alrededor del DOM y chocan con él. */

export { Garden, type GardenOptions, type GardenStats, type Penetration } from "./garden";
export { Plant, type Placement } from "./plant";
export { type PotOptions, type PotShape, type PotFinish } from "./pot";
export { POT_SHAPES, POT_FINISHES } from "./pot";
export { tree, bush, type TreeOptions, type BushOptions } from "./species/tree";
export { oak, birch, olive, stonePine, cypress, araucaria, quillay, peumo, planeTree, beech, sequoia, mountainAsh } from "./species/trees";
export { BARKS, type BarkSpec, type BarkName, type BarkPattern } from "./render/bark";
export { conifer, fern, type ConiferOptions, type FernOptions } from "./species/conifer";
export { grass, flowers, type GrassOptions, type FlowersOptions } from "./species/meadow";
export { vine, type VineOptions } from "./species/vine";
export { cactus, saguaro, quisco, oldMan, barrel, mammillaria, copiapoa, opuntia, trigona, schlumbergera, type CactusOptions, type CactusForm, type CactusTone } from "./species/cactus";
export { rosette, monstera, alocasia, calathea, banana, pilea, fiddleLeaf, type RosetteOptions } from "./species/rosette";
export { sansevieria, spiderPlant, palm, areca, kentia, zamioculcas, strelitzia, rubberPlant, peaceLily, orchid, bostonFern } from "./species/foliage";
export { fittonia, maranta, anthurium, caladium, begonia, birkin, peperomia, coleus, syngonium, tradescantia } from "./species/rosette";
export { echeveria, aloe, haworthia, cooperi, agave, jade, burrosTail, pearls, lithops, type SucculentOptions, type JadeOptions, type TrailOptions, type LithopsOptions } from "./species/succulent";
export { LEAVES, leafSpec, type LeafSpec, type LeafName, type Margin, type VeinPattern } from "./leaves/spec";
export { type LeafColors, type LeafPattern, type LeafTone, type Veins } from "./leaves/spec";
export { leafTone } from "./render/palette";
export { buildLeaf, type LeafGeom } from "./leaves/build";
export { mocha, latte, monochrome, mix } from "./render/palette";
export type { Species, Palette, Look, GrowContext, Grown, Pin, SideName } from "./species/types";
export type { BendParams } from "./physics/bend";
export type { LeafParams, FallParams } from "./physics/leaves";
export type { WindOptions } from "./physics/wind";
export type { Style } from "./render/canvas";
