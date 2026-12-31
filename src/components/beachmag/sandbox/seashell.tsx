import type { Texture } from "three";
import { makeShellGeometries, type ShellKind } from "./shell-geometry";

const KINDS: ShellKind[] = ["scallop", "clam", "spiral"];
let geometries: ReturnType<typeof makeShellGeometries> | null = null;
/** Built the first time a shell is set down, then kept for the page's life like the candy cane. */
const shells = () => (geometries ??= makeShellGeometries());

/** A seashell lying on the sand or a castle: scallop, clam or spiral by its id. */
export function Seashell({ id, elevation, texture }: { id: number; elevation: number; texture: Texture }) {
  return (
    <group position={[.14, elevation + .02, .1]} rotation={[-Math.PI / 2, 0, (id * 1.7) % (Math.PI * 2)]} scale={.3}>
      <mesh geometry={shells()[KINDS[id % 3]]} castShadow>
        <meshStandardMaterial color={id % 2 ? "#f4e4cf" : "#e9c9b6"} map={texture} roughness={.75} />
      </mesh>
    </group>
  );
}
