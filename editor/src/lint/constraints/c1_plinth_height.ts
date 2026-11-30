// C1 — A load-bearing plinth's height must match its floor height.
//
// Floor N+1 sits at the running sum of floor `height`s; a plinth block rises to
// its own `height`. Where a plinth actually carries the floor above, the two must
// agree or that floor floats/sinks. A plinth that underlies NOTHING above it (a
// detached garden apron, a step, a compound-wall base outside the house footprint)
// carries no floor, so its height is free — those are exempt.

import { cap, floorLabel, makeReport, num, objLabel, type Bag } from "./vocab";
import { footprintsOverlap } from "../../model/geom";
import { DEFAULT_GLOBAL_CONFIG } from "../../svg2d/config";
import type { Constraint } from "./types";

export const C1: Constraint = {
  id: "C1",
  title: "A load-bearing plinth's height must match its floor height",
  level: "error",

  doc: {
    statement:
      "Every `plinth` block that underlies the floor above it must set a `height` equal to its floor's `height` (and that floor must set an explicit `height`). A plinth that carries nothing above it — one whose footprint sits outside the floor above, such as an outdoor apron, step, or compound base — is exempt and may be any height.",
    rationale:
      "The floor above is stacked at `plinth-floor.height`; a plinth block rises to its own `height`. Where a plinth is under that floor, a mismatch makes the floor float above the plinth (`floor.height > plinth.height`) or sink into it (`<`), and an omitted floor `height` silently defaults to " +
      `${DEFAULT_GLOBAL_CONFIG.floor_height}`,
    fix:
      "```wdl\nfloor 0 \"Plinth\" height 40 {              // == the load-bearing plinth height\n  plinth name \"Plinth\" at (…) size (…) height 40    // under the house → must match\n  plinth name \"Garden-Apron\" at (…) size (…) height 10  // outside the house → free\n}\n```\n\n(A plinth block that omits its own `height` follows the floor height and is consistent by construction — but set the floor `height` explicitly anyway, so the stack is not left to the default.)",
  },

  check(ctx) {
    const { findings, report } = makeReport("C1", "error");
    const model = ctx.model;
    const floors = ((ctx.resolved as unknown as Bag).floors as Bag[] | undefined) ?? [];

    const plinthNodes = model.byType("plinth");
    if (!plinthNodes.length) return findings;

    const plinthFloorNums = [...new Set(plinthNodes.map((p) => p.floor))];
    for (const fnum of plinthFloorNums) {
      const fl = floors.find((f) => num(f.floor_number) === fnum);
      const here = plinthNodes.filter((p) => p.floor === fnum);

      // The floor that physically rests on this plinth floor = the next occupied
      // floor above it. A plinth carries it only where their footprints overlap;
      // a plinth that overlaps nothing above is a free-standing apron, not a base.
      const higher = model.nodes.filter((nd) => nd.floor > fnum);
      const nextNum = higher.length ? Math.min(...higher.map((n) => n.floor)) : null;
      const above = nextNum == null ? [] : higher.filter((n) => n.floor === nextNum);

      const bearing = here.filter((p) => above.some((s) => footprintsOverlap(p.footprint, s.footprint)));
      if (!bearing.length) continue; // only free-standing plinths here — height unconstrained

      const label = cap(floorLabel(fl ?? { floor_number: fnum }));
      const fh = fl?.height;
      if (fh == null) {
        report(
          `${label} carries a load-bearing plinth but sets no explicit floor \`height\`; it falls back to the ` +
            `default (${DEFAULT_GLOBAL_CONFIG.floor_height}), so the floor above will not sit on the plinth. ` +
            `Set this floor's \`height\` equal to the plinth height.`,
          { floor: fnum },
        );
        continue;
      }
      for (const p of bearing) {
        const ph = (p.raw as Bag).height;
        if (ph == null) continue; // plinth with no height follows the floor height — consistent
        if (Math.abs(num(fh) - num(ph)) > 1e-3) {
          const diff = num(fh) - num(ph);
          report(
            `${label}: floor \`height\` (${num(fh)}) ≠ plinth ${objLabel(p.raw as Bag)} height (${num(ph)}). ` +
              `The floor above ${diff > 0 ? "floats" : "sinks into the plinth by"} ${Math.abs(diff)} units. ` +
              `Make the floor height and the plinth height equal.`,
            { floor: fnum, where: objLabel(p.raw as Bag) },
          );
        }
      }
    }
    return findings;
  },

  fixtures: {
    pass: [
      {
        name: "load-bearing plinth height equals the floor height",
        config: houseCfg([
          plinthFloor(40, [plinthObj("Plinth", 0, 0, 300, 300, 40)]),
          groundFloor([room(0, 0, 300, 300)]),
        ]),
      },
      {
        name: "a free-standing outdoor plinth may differ from the floor height",
        config: houseCfg([
          plinthFloor(40, [
            plinthObj("Plinth", 0, 0, 300, 300, 40),
            plinthObj("Garden-Apron", 360, 0, 80, 300, 10), // east of the house, nothing above
          ]),
          groundFloor([room(0, 0, 300, 300)]),
        ]),
      },
    ],
    fail: [
      {
        name: "load-bearing plinth floor sets no explicit height",
        config: houseCfg([
          plinthFloor(undefined, [plinthObj("Plinth", 0, 0, 300, 300, 40)]),
          groundFloor([room(0, 0, 300, 300)]),
        ]),
        expect: { count: 1, level: "error" },
      },
      {
        name: "load-bearing floor height ≠ plinth height (floor above floats)",
        config: houseCfg([
          plinthFloor(100, [plinthObj("Plinth", 0, 0, 300, 300, 40)]),
          groundFloor([room(0, 0, 300, 300)]),
        ]),
        expect: { count: 1, level: "error", messageIncludes: "float" },
      },
    ],
  },
};

// ---- fixture helpers -------------------------------------------------------

function houseCfg(floors: unknown[]): Record<string, unknown> {
  return { floors };
}
function plinthFloor(height: number | undefined, objects: unknown[]) {
  return {
    floor_number: 0,
    name: "Plinth",
    slab_thickness: 0,
    ...(height != null ? { height } : {}),
    objects,
  };
}
function groundFloor(objects: unknown[]) {
  return { floor_number: 1, name: "Ground", slab_thickness: 0, objects };
}
function room(x: number, y: number, width: number, length: number) {
  return { type: "room", name: "R", x, y, width, length, walls: ["north", "south", "east", "west"] };
}
function plinthObj(name: string, x: number, y: number, width: number, length: number, height: number) {
  return { type: "plinth", name, x, y, width, length, height };
}
