// The node registry — a map of object `type` → NodeDefinition, plus the builtin
// registrations. Dispatchers import `getNode` / `allNodes` and consult it first.

import type { NodeDefinition, NodeFacets } from "./types";
import { registerObjectSchema } from "../schema/houseConfig";
import { registerBuiltinRole } from "../state/layerDefaults";
import { itemNode } from "./nodes/item";
import { modelNode } from "./nodes/model";
import { spiralStaircaseNode } from "./nodes/spiralStaircase";
import { counterNode } from "./nodes/counter";
import { flowerBedNode } from "./nodes/flowerBed";

const REGISTRY = new Map<string, NodeDefinition>();

export function registerNode(def: NodeDefinition): void {
  REGISTRY.set(def.type, def);
  // Registration-push: a registered primitive contributes its schema + layer role
  // to the central lists WITHOUT those low-level modules importing the registry
  // (cycle). So a new primitive self-registers everywhere from its one node file.
  if (def.schema) registerObjectSchema(def.type, def.schema);
  if (def.layerRole) registerBuiltinRole(def.type, def.layerRole);
}

export function getNode(type: string): NodeDefinition | undefined {
  return REGISTRY.get(type);
}

export function allNodes(): NodeDefinition[] {
  return [...REGISTRY.values()];
}

/** The geometry facets a primitive exposes to compositor stages. `planFootprint`
 *  back-fills the `footprint` facet so existing footprint-only nodes participate
 *  without change; explicit `facets` override. */
export function facetsFor(type: string): NodeFacets {
  const def = getNode(type);
  if (!def) return {};
  return { footprint: def.planFootprint, ...def.facets };
}

/** Types offered in the "+ Add object" menu, in registration order. */
export function addableNodeTypes(): string[] {
  return allNodes().filter((d) => d.addable).map((d) => d.type);
}

/** Decompile capability: a registered primitive's bespoke `.wdl` for one object,
 *  or undefined to let the generic decompiler handle it. Injected into
 *  `fromHouseConfig` (via `configToWdlText`) as the per-primitive emitter map. */
export function emitNodeWdl(obj: Record<string, unknown>): string | undefined {
  const out = getNode(String((obj as { type?: unknown }).type))?.emitWdl?.(obj);
  return out == null ? undefined : out;
}

// --- builtin registrations ---------------------------------------------------
// Legacy object types (room, wall, pillar, roof, …) still live on the per-type
// switches in the renderers; migrate them here opportunistically. `item` (GLB
// furniture) is fully registry-driven — the reference for future ports.
registerNode(itemNode);
// Rigged GLB model (P1): shares the item renderer but manipulates named nodes via `rig`.
registerNode(modelNode);
// First primitive contributed end-to-end through the framework (P5). Its schema is
// already in the codegen union (schema/fields/spiralStaircase → objects.generated),
// so the node contributes capabilities + layer role + add-menu, not a schema.
registerNode(spiralStaircaseNode);
// First PARAMETRIC furniture element (plans/parametric-furniture-elements.md): a
// procedural counter run, placed like furniture via the shared `furniture` capability.
// Replaces the ad-hoc kitchen_platform primitive.
registerNode(counterNode);
// A garden planting bed — a site/landscape marker (soil + edging), the first
// primitive on the "site" layer role. Distinct 3D so it never reads as a plinth.
registerNode(flowerBedNode);
