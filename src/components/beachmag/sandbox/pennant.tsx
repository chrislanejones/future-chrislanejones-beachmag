import { DoubleSide, Shape } from "three";
import { ABOVE_WAVE } from "./incoming-wave";

// The beach flag, for every edition that doesn't bring its own (the candy cane,
// Beach City's BC flag): coral on a wooden pole, or gold on brass at New Year.
const cloth = (() => {
  const shape = new Shape();
  shape.moveTo(0, 0); shape.lineTo(.56, -.16); shape.lineTo(0, -.32); shape.closePath();
  return shape;
})();

/** `crated` is the one leaning in the flag box: a taller pole and a smaller cloth. */
export function Pennant({ gold, dark, crated = false, position }: { gold: boolean; dark: boolean; crated?: boolean; position?: [number, number, number] }) {
  const pole = crated ? { height: 1.02, radius: .018 } : { height: .92, radius: .025 };
  const top = crated ? 1.02 : .9;
  return (
    <group position={position}>
      <mesh position={[0, pole.height / 2, 0]} castShadow renderOrder={ABOVE_WAVE}>
        <cylinderGeometry args={[pole.radius, pole.radius, pole.height, 10]} />
        <meshStandardMaterial color={gold ? "#a87a24" : "#785139"} roughness={gold ? .4 : .8} transparent />
      </mesh>
      {gold && <mesh position={[0, pole.height + .03, 0]} castShadow renderOrder={ABOVE_WAVE}>
        <sphereGeometry args={[pole.radius * 2, 14, 10]} />
        <meshStandardMaterial color="#d9a433" roughness={.35} transparent />
      </mesh>}
      <mesh position={[pole.radius * .8, top, 0]} scale={crated ? .55 : 1} castShadow renderOrder={ABOVE_WAVE}>
        <shapeGeometry args={[cloth]} />
        {/* After dark the gold holds a little light of its own, like the bulbs on the stand. */}
        <meshStandardMaterial color={gold ? "#dba32c" : "#da7960"} emissive={gold ? "#dba32c" : "#000000"} emissiveIntensity={gold && dark ? .3 : 0} side={DoubleSide} roughness={gold ? .5 : .85} transparent />
      </mesh>
    </group>
  );
}

/** The flag stamped on the front of the flag box. */
export function PennantEmblem() {
  return <>
    <mesh position={[0, -.045, 0]}><boxGeometry args={[.016, .17, .006]} /><meshStandardMaterial color="#533e28" /></mesh>
    <mesh position={[0, .04, .004]} scale={.22}><shapeGeometry args={[cloth]} /><meshStandardMaterial color="#763f2b" side={DoubleSide} /></mesh>
  </>;
}
