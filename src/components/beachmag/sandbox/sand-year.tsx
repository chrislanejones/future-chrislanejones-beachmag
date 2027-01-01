import { ExtrudeGeometry, Float32BufferAttribute, Path, Shape, type Texture } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// New Year's special piece: 2027 molded in sand, 20 over 27, in the magazine's
// heavy numerals. It takes the `shell` piece's place, so there is one per beach, and
// the wave takes it down like any other sand (sand-erosion.tsx).

/** How tall it stands on open sand, for the clumps that break off in the wash. */
export const YEAR_HEIGHT = 2;
/** Smaller on top of a castle than on open sand. */
export const yearScale = (elevation: number) => (elevation > 0 ? .65 : 1);

// Each numeral in a box 1 tall and about .7 wide, drawn as one solid outline.
function two() {
  const s = new Shape();
  s.moveTo(.02, 0); s.lineTo(.68, 0); s.lineTo(.68, .3); s.lineTo(.6, .3);
  s.quadraticCurveTo(.58, .22, .46, .22); s.lineTo(.34, .22);
  s.bezierCurveTo(.5, .38, .68, .48, .68, .7);
  s.bezierCurveTo(.68, .9, .54, 1, .35, 1);
  s.bezierCurveTo(.15, 1, .03, .88, .03, .73);
  s.bezierCurveTo(.03, .62, .1, .56, .18, .56);
  s.bezierCurveTo(.27, .56, .33, .62, .32, .71);
  s.bezierCurveTo(.31, .78, .27, .8, .28, .84);
  s.bezierCurveTo(.3, .9, .43, .88, .43, .72);
  s.bezierCurveTo(.43, .52, .02, .34, .02, .1);
  s.closePath();
  return s;
}
function zero() {
  const s = new Shape();
  s.absellipse(.35, .5, .34, .5, 0, Math.PI * 2, false, 0);
  const hole = new Path();
  hole.absellipse(.35, .5, .1, .33, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);
  return s;
}
function seven() {
  const s = new Shape();
  s.moveTo(.2, 0); s.lineTo(.5, 0);
  s.bezierCurveTo(.5, .36, .56, .56, .7, .78);
  s.lineTo(.7, 1); s.lineTo(.03, 1); s.lineTo(.03, .62); s.lineTo(.12, .62);
  s.quadraticCurveTo(.14, .77, .28, .77); s.lineTo(.48, .77);
  s.bezierCurveTo(.3, .54, .2, .32, .2, 0);
  s.closePath();
  return s;
}

const DEPTH = .42;
const FACE_SHADE = .42;
let geometry: ReturnType<typeof mergeGeometries> | null = null;
/** 2027 as one mesh, two numerals to a row, centered, each 1 tall. Built once and kept, like the candy cane. */
function year() {
  if (geometry) return geometry;
  const digits = [two(), zero(), two(), seven()].map((shape, i) =>
    new ExtrudeGeometry(shape, { depth: DEPTH, curveSegments: 14, bevelEnabled: true, bevelSize: .035, bevelThickness: .05, bevelSegments: 3 })
      .translate((i % 2) * .78 - .74, i < 2 ? 1.07 : .035, -DEPTH / 2));
  geometry = mergeGeometries(digits);
  digits.forEach((digit) => digit.dispose());
  // Damp, darker sand on the faces and dry sand on the edges, so the numerals
  // read against the beach and each other.
  const normal = geometry.getAttribute("normal");
  const shade = Array.from({ length: normal.count }, (_, i) => (normal.getZ(i) > .9 ? FACE_SHADE : 1)).flatMap((v) => [v, v, v]);
  geometry.setAttribute("color", new Float32BufferAttribute(shade, 3));
  return geometry;
}

/** Turned toward the camera on a low heap of sand. */
export function SandYear({ elevation, color, texture }: { elevation: number; color: string; texture: Texture }) {
  const material = <meshStandardMaterial color={color} map={texture} roughness={1} />;
  return (
    <group position={[0, elevation, 0]} rotation={[0, .5, 0]} scale={yearScale(elevation)}>
      <mesh position={[0, .03, .03]} scale={[1.5, .14, .9]} receiveShadow><sphereGeometry args={[.5, 24, 10]} />{material}</mesh>
      <mesh geometry={year()} position={[0, .05, 0]} rotation={[-.06, 0, 0]} scale={.95} castShadow receiveShadow>
        <meshStandardMaterial color={color} map={texture} roughness={1} vertexColors />
      </mesh>
    </group>
  );
}
