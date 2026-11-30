// `flower_bed` registry node — a garden planting bed, contributed end-to-end through
// the framework like `spiral_staircase`. Its `fields` (schema/fields/flowerBed) drive
// the schema + docs + generic DSL; THIS file adds the capabilities: a distinct 3D mesh
// (soil + edging, not a plinth) that honours `z_offset` so it can sit on a plinth top,
// and a 2D plan footprint for bounds + dimensioning.
//
// Headless-pure top level (imported by the 2D engine via the registry): the R3F mesh
// is pulled in LAZILY, exactly like `item` / `spiral_staircase`.

import { lazy, Suspense } from "react";
import { toThreePos } from "../../three/coords";
import { defaultLayerFor } from "../../three/layers";
import { uniqueName } from "../../state/naming";
import { flowerBedFields } from "../../schema/fields/flowerBed";
import { flowerBedToWdl } from "../../../../wadi-dsl/src/generator/fromHouseConfig";
import type { HouseObject } from "../../schema/houseConfig";
import type { NodeDefinition } from "../types";

const FlowerBed = lazy(() =>
  import("../../three/FlowerBed").then((m) => ({ default: m.FlowerBed })),
);

const DEFAULT_HEIGHT = 14;
const DEFAULT_EDGE = 4;

export const flowerBedNode: NodeDefinition = {
  type: "flower_bed",
  label: "Flower bed",
  addable: true,
  layerRole: "site",
  fields: flowerBedFields,

  // Decompile: own the bespoke `flower_bed … at … size …` line.
  emitWdl: (obj) => flowerBedToWdl(obj),

  makeDefault: (cfg, existing) =>
    ({
      type: "flower_bed",
      name: uniqueName(existing, "Flower bed"),
      x: Math.round(cfg.site.plot_width / 2),
      y: Math.round(cfg.site.plot_length / 2),
      width: 60,
      length: 120,
      height: DEFAULT_HEIGHT,
    }) as HouseObject,

  render3D: (obj, ctx) => {
    const x = obj.x as number | undefined;
    const y = obj.y as number | undefined;
    const w = obj.width as number | undefined;
    const l = obj.length as number | undefined;
    if (x == null || y == null || !w || !l) return null;
    const h = (obj.height as number | undefined) ?? DEFAULT_HEIGHT;
    const edge = (obj.edge as number | undefined) ?? DEFAULT_EDGE;
    // Honour z_offset (default 0 = floor base) so the bed can sit on a plinth top.
    const baseY = ctx.band.slabZ + ((obj.z_offset as number | undefined) ?? 0);
    // `__embedTopZ` is stamped by House3D when this bed is recessed into a plinth
    // (the plinth is CSG-cut to a pocket): the bed then renders soil-only, filling
    // the pocket up to that plinth-top world-Y. Absent = a free-standing raised bed.
    const embedTopZ = obj.__embedTopZ as number | undefined;
    const c = toThreePos(x + w / 2, y + l / 2, 0, ctx.plot.width, ctx.plot.length);
    return {
      layerId: (obj.layer as string | undefined) ?? defaultLayerFor("flower_bed", ctx.floorNum),
      node: (
        <Suspense key={ctx.key} fallback={null}>
          <FlowerBed cx={c.x} cz={c.z} width={w} length={l} height={h} edge={edge} baseY={baseY} embedTopZ={embedTopZ} />
        </Suspense>
      ),
    };
  },

  // Plan footprint: the authored rectangle, centred for dimensioning + bounds.
  planFootprint: (obj) => {
    const x = obj.x as number | undefined;
    const y = obj.y as number | undefined;
    const w = obj.width as number | undefined;
    const l = obj.length as number | undefined;
    if (x == null || y == null || !w || !l) return null;
    return {
      cx: x + w / 2,
      cy: y + l / 2,
      w,
      d: l,
      label: (obj.name as string | undefined) ?? "Flower bed",
    };
  },
};
