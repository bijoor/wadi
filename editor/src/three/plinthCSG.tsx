// CSG plinth renderer — a plinth box with BLIND pockets cut into its top face,
// one per flower_bed recessed into it, so a sunk bed reads as a real planting
// trough instead of being hidden inside the solid block. Mirrors slabCSG's
// Brush/Evaluator pattern (full-through holes); here each cutter is a blind
// pocket that stops at the bed's floor. Geometry is memoised per (box + pockets).

import { useMemo } from "react";
import * as THREE from "three";
import { Brush, Evaluator, SUBTRACTION } from "three-bvh-csg";

// A pocket to cut, in WORLD Three-space (Y up). cx/cz = pocket centre (three X/Z),
// w/l = extents, yBottom..yTop = the vertical slice removed from the plinth top.
export interface PlinthPocket {
  cx: number;
  cz: number;
  w: number;
  l: number;
  yBottom: number;
  yTop: number;
}

const evaluator = new Evaluator();
evaluator.useGroups = false;

export function PlinthWithPockets({
  cx, cz, width, length, height, color, pockets,
}: {
  cx: number; cz: number; // plinth centre in Three-space (X/Z)
  width: number; length: number; height: number; // box seats from world-Y 0..height
  color: string;
  pockets: PlinthPocket[];
}) {
  const geometry = useMemo(
    () => buildGeometry(cx, cz, width, length, height, pockets),
    [cx, cz, width, length, height, pockets],
  );
  // Positioned so the box spans world-Y 0..height (centre at height/2), matching PlinthBox.
  return (
    <mesh geometry={geometry} position={[cx, height / 2, cz]} castShadow receiveShadow>
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

function buildGeometry(
  cx: number,
  cz: number,
  width: number,
  length: number,
  height: number,
  pockets: PlinthPocket[],
): THREE.BufferGeometry {
  const boxGeom = new THREE.BoxGeometry(width, height, length);
  if (pockets.length === 0) return boxGeom;

  let brush = new Brush(boxGeom);
  brush.updateMatrixWorld();
  for (const p of pockets) {
    // Cutter height = the slice depth, plus a hair past the top so the CSG leaves
    // no razor-thin cap over the pocket.
    const depth = p.yTop - p.yBottom;
    const cutH = depth + 0.5;
    const cutterGeom = new THREE.BoxGeometry(p.w, cutH, p.l);
    const cutter = new Brush(cutterGeom);
    // Local frame: mesh centre is at world (cx, height/2, cz). The cutter centre
    // world-Y is (yBottom + yTop)/2, and it sticks 0.25 above the top.
    const worldCenterY = (p.yBottom + p.yTop) / 2 + 0.25;
    cutter.position.set(p.cx - cx, worldCenterY - height / 2, p.cz - cz);
    cutter.updateMatrixWorld();
    brush = evaluator.evaluate(brush, cutter, SUBTRACTION);
    cutterGeom.dispose();
  }
  const outGeom = brush.geometry.clone();
  boxGeom.dispose();
  return outGeom;
}
