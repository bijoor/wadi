// `flower_bed` primitive — a garden planting bed for site/landscape plans. Shape
// declared once as `fields`; the codegen emits the Zod schema (into the object
// union), the data-model docs, and the generic DSL surface. The registry node
// (registry/nodes/flowerBed) adds the distinct 3D + 2D capabilities. (P2b pattern)
import type { FieldSpec } from "../../registry/fieldSchema";

export const flowerBedType = "flower_bed";

export const flowerBedDoc =
  "A garden flower bed: a planting area drawn as a soil fill inside a low masonry edging, placed by its TOP-LEFT corner (x, y) over a width×length footprint. `height` is how far the bed rises above its base; `z_offset` lifts it onto a plinth or terrace top (it defaults to the floor base). Purely a site/landscape marker so a contractor can see where the beds go — it carries no structural load and nothing stacks on it.";

export const flowerBedFields: FieldSpec[] = [
  { name: "name", kind: "text", required: false, doc: "Label" },
  { name: "material", kind: "text", required: false, doc: "Soil material key" },
  { name: "x", kind: "coord", doc: "Top-left X", unit: "project units" },
  { name: "y", kind: "coord", doc: "Top-left Y", unit: "project units" },
  { name: "width", kind: "extent", doc: "X extent", unit: "project units" },
  { name: "length", kind: "extent", doc: "Y extent", unit: "project units" },
  { name: "height", kind: "extent", required: false, doc: "Bed rise above its base (default 14)", unit: "project units" },
  { name: "edge", kind: "extent", required: false, doc: "Edging / curb thickness (default 4)", unit: "project units" },
  { name: "z_offset", kind: "coord", required: false, doc: "Lift above the floor base (e.g. a plinth top)", unit: "project units" },
];
