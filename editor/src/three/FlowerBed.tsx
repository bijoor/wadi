// FlowerBed — the 3D mesh for the `flower_bed` primitive. A planting bed that reads
// as a bed, NOT a plinth: a light masonry edging curb around dark soil, topped with a
// green planting layer. All coordinates arrive in Three.js space (post-toThreePos):
//   cx = ThreeX (east), cz = ThreeZ (south), baseY = world-up of the bed's underside.
// Sizes are in project units; width = X extent, length = Y extent, height = rise.

interface FlowerBedProps {
  cx: number;
  cz: number;
  width: number; // X extent
  length: number; // Y extent
  height: number; // rise above baseY (edging top)
  edge: number; // curb thickness
  baseY: number; // world-up of the bed base
  // When set, the bed is RECESSED into a plinth whose top is at this world-Y: the
  // plinth is CSG-cut to a pocket (see plinthCSG), so the bed drops its own stone
  // edging (the pocket walls are the edging) and the soil fills up to the surface
  // with a little greenery proud of it.
  embedTopZ?: number;
}

const STONE = "#c8c0af"; // masonry edging
const SOIL = "#4a3426"; // dark earth
const GREEN = "#5f8d46"; // planting / groundcover

export function FlowerBed({ cx, cz, width, length, height, edge, baseY, embedTopZ }: FlowerBedProps) {
  if (embedTopZ != null) {
    // Recessed into a plinth pocket: soil fills the pocket (inset a hair so its
    // sides don't coincide with the pocket walls), a thin green layer straddles
    // the surface. No stone edging — the plinth is the planter.
    const inset = 0.5;
    const sW = Math.max(width - 2 * inset, 0.5);
    const sL = Math.max(length - 2 * inset, 0.5);
    const soilTop = embedTopZ; // flush with the plinth surface
    const soilH = Math.max(soilTop - baseY, 0.5);
    const greenT = 2;
    return (
      <group>
        <mesh position={[cx, baseY + soilH / 2, cz]} receiveShadow>
          <boxGeometry args={[sW, soilH, sL]} />
          <meshStandardMaterial color={SOIL} roughness={1} metalness={0} />
        </mesh>
        <mesh position={[cx, soilTop + greenT / 2 - 1, cz]} castShadow receiveShadow>
          <boxGeometry args={[sW, greenT, sL]} />
          <meshStandardMaterial color={GREEN} roughness={1} metalness={0} />
        </mesh>
      </group>
    );
  }

  const h = Math.max(height, 3);
  // Keep the curb sane relative to the footprint.
  const e = Math.max(Math.min(edge, Math.min(width, length) / 2 - 1), 1);
  const soilW = Math.max(width - 2 * e, 1);
  const soilL = Math.max(length - 2 * e, 1);
  const greenT = Math.min(2, h / 3); // planting layer thickness
  const soilH = Math.max(h - 1, 1); // soil rises to just below the curb top

  // Four curb bars forming the edging frame.
  const bars: Array<{ px: number; pz: number; sx: number; sz: number }> = [
    { px: cx, pz: cz - length / 2 + e / 2, sx: width, sz: e }, // north edge
    { px: cx, pz: cz + length / 2 - e / 2, sx: width, sz: e }, // south edge
    { px: cx - width / 2 + e / 2, pz: cz, sx: e, sz: length - 2 * e }, // west edge
    { px: cx + width / 2 - e / 2, pz: cz, sx: e, sz: length - 2 * e }, // east edge
  ];

  return (
    <group>
      {bars.map((b, i) => (
        <mesh key={i} position={[b.px, baseY + h / 2, b.pz]} castShadow receiveShadow>
          <boxGeometry args={[b.sx, h, b.sz]} />
          <meshStandardMaterial color={STONE} roughness={0.9} metalness={0} />
        </mesh>
      ))}
      {/* Soil infill, recessed just below the curb top. */}
      <mesh position={[cx, baseY + soilH / 2, cz]} receiveShadow>
        <boxGeometry args={[soilW, soilH, soilL]} />
        <meshStandardMaterial color={SOIL} roughness={1} metalness={0} />
      </mesh>
      {/* Green planting layer on top of the soil. */}
      <mesh position={[cx, baseY + soilH + greenT / 2, cz]} castShadow receiveShadow>
        <boxGeometry args={[soilW, greenT, soilL]} />
        <meshStandardMaterial color={GREEN} roughness={1} metalness={0} />
      </mesh>
    </group>
  );
}
