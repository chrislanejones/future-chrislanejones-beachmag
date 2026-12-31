import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, Curve, DoubleSide,
  Mesh, NormalBlending, RepeatWrapping, SRGBColorSpace, TubeGeometry, Vector3,
  type Group, type Material, type MeshBasicMaterial, type PointsMaterial,
} from "three";
import { ABOVE_WAVE } from "./incoming-wave";
import { beachWashAt, erosionAt, WASH_IN_MS } from "./beach-wash";

// Christmas on the beach (all December, src/lib/edition-script.ts): the flags are
// candy canes and the shell is the Nativity. The pieces keep their code names (`flag`, `shell`), so the game's
// rules, the flag box and Build it for me work unchanged.

const RED = "#c8202b";
const WHITE = "#f6f0e4";

/* ---------- Candy cane ---------- */

/** A cane's center line in its own units: a shaft from the sand up to y 1, a
 *  hook bending over toward +x, and a short tail coming back down. */
class CaneCurve extends Curve<Vector3> {
  constructor(private shaft = .78, private bend = .13, private tail = .07) { super(); }
  override getPoint(t: number, target = new Vector3()) {
    const arc = Math.PI * this.bend, total = this.shaft + arc + this.tail;
    const s = t * total;
    if (s <= this.shaft) return target.set(0, s, 0);
    if (s <= this.shaft + arc) {
      const angle = Math.PI - (s - this.shaft) / this.bend; // over the top, left to right
      return target.set(this.bend + Math.cos(angle) * this.bend, this.shaft + Math.sin(angle) * this.bend, 0);
    }
    return target.set(this.bend * 2, this.shaft - (s - this.shaft - arc), 0);
  }
}

let caneGeometry: TubeGeometry | null = null;
let stripes: CanvasTexture | null = null;
/** Shared by every cane: built once, kept for the page's life like the sand clumps. */
function cane() {
  caneGeometry ??= new TubeGeometry(new CaneCurve(), 64, .034, 10, false);
  if (!stripes && typeof document !== "undefined") {
    // One turn of a red stripe winding round the cane: u runs along it, v around it.
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const g = canvas.getContext("2d")!;
    g.fillStyle = WHITE; g.fillRect(0, 0, 64, 64);
    g.fillStyle = RED;
    for (const shift of [-64, 0, 64]) {
      g.beginPath(); g.moveTo(shift, 0); g.lineTo(shift + 26, 0); g.lineTo(shift + 90, 64); g.lineTo(shift + 64, 64); g.closePath(); g.fill();
    }
    stripes = new CanvasTexture(canvas);
    stripes.wrapS = stripes.wrapT = RepeatWrapping;
    stripes.repeat.set(14, 1);
    stripes.colorSpace = SRGBColorSpace;
  }
  return { geometry: caneGeometry, map: stripes };
}

/** A red-and-white candy cane standing in the sand, hook toward +x. `scale` 1 stands about as tall as a planted flag. */
export function CandyCane({ position, scale = 1, turn = 0 }: { position?: [number, number, number]; scale?: number; turn?: number }) {
  const { geometry, map } = useMemo(() => cane(), []);
  return (
    <mesh geometry={geometry} position={position} rotation={[0, turn, 0]} scale={scale * 1.08} castShadow renderOrder={ABOVE_WAVE}>
      <meshStandardMaterial map={map} color="#ffffff" roughness={.35} metalness={0} transparent />
    </mesh>
  );
}

/** The cane stamped on the front of the flag box: a flat red outline, no stripes. */
export function CandyCaneEmblem() {
  const geometry = useMemo(() => new TubeGeometry(new CaneCurve(.62, .15, .08), 32, .045, 6, false), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} scale={[.2, .2, .04]} position={[-.03, -.12, 0]}><meshStandardMaterial color="#8e2a24" roughness={.9} /></mesh>;
}

/* ---------- The Nativity ---------- */

const SKIN = "#e2b991";
const WOOD = "#7d5532";

/** Mary, Joseph and the baby in the manger, as small painted figurines: Mary on
 *  the left in her blue mantle, Joseph on the right with his staff, the manger
 *  in front between them. About half a tower tall. */
export function Nativity() {
  const robe = (color: string) => <meshStandardMaterial color={color} roughness={.7} />;
  const skin = <meshStandardMaterial color={SKIN} roughness={.8} />;
  return (
    <group>
      {/* Mary, turned in toward the manger. */}
      <group position={[-.27, 0, -.04]} rotation={[0, .55, 0]}>
        <mesh position={[0, .18, 0]} castShadow><cylinderGeometry args={[.065, .135, .36, 18]} />{robe("#3d68b0")}</mesh>
        <mesh position={[0, .385, 0]} castShadow><sphereGeometry args={[.058, 16, 12]} />{skin}</mesh>
        {/* White veil over the head and down the back, blue mantle over the shoulders. */}
        <mesh position={[0, .395, -.008]} castShadow><sphereGeometry args={[.068, 16, 12, 0, Math.PI * 2, 0, Math.PI * .62]} /><meshStandardMaterial color="#f3efe6" roughness={.8} side={DoubleSide} /></mesh>
        <mesh position={[0, .31, 0]} castShadow><cylinderGeometry args={[.075, .1, .08, 18]} />{robe("#2f5596")}</mesh>
        {/* Hands folded in front. */}
        <mesh position={[0, .27, .085]}><sphereGeometry args={[.026, 10, 8]} />{skin}</mesh>
      </group>
      {/* Joseph, a little taller, with a brown cloak, a beard and a staff. */}
      <group position={[.28, 0, -.05]} rotation={[0, -.55, 0]}>
        <mesh position={[0, .2, 0]} castShadow><cylinderGeometry args={[.07, .14, .4, 18]} />{robe("#8a5a36")}</mesh>
        <mesh position={[0, .35, 0]} castShadow><cylinderGeometry args={[.078, .1, .07, 18]} />{robe("#5f7a4a")}</mesh>
        <mesh position={[0, .43, 0]} castShadow><sphereGeometry args={[.06, 16, 12]} />{skin}</mesh>
        <mesh position={[0, .405, .03]} scale={[1, 1.15, .8]}><sphereGeometry args={[.045, 12, 10]} /><meshStandardMaterial color="#4a3221" roughness={1} /></mesh>
        <mesh position={[0, .465, -.01]}><sphereGeometry args={[.062, 14, 10, 0, Math.PI * 2, 0, Math.PI * .45]} /><meshStandardMaterial color="#4a3221" roughness={1} /></mesh>
        <mesh position={[.11, .3, .05]} castShadow><cylinderGeometry args={[.011, .011, .6, 8]} /><meshStandardMaterial color={WOOD} roughness={.9} /></mesh>
        <mesh position={[.11, .6, .05]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[.035, .011, 6, 12, Math.PI]} /><meshStandardMaterial color={WOOD} roughness={.9} /></mesh>
      </group>
      {/* The manger: a wooden trough on crossed legs, full of straw, the baby on top. */}
      <group position={[0, 0, .14]}>
        {[-.1, .1].flatMap(x => [.6, -.6].map(tilt => (
          <mesh key={`${x}${tilt}`} position={[x, .06, 0]} rotation={[tilt, 0, 0]} castShadow><boxGeometry args={[.022, .15, .022]} /><meshStandardMaterial color={WOOD} roughness={.9} /></mesh>
        )))}
        <mesh position={[0, .135, 0]} castShadow><boxGeometry args={[.27, .06, .13]} /><meshStandardMaterial color={WOOD} roughness={.9} /></mesh>
        <mesh position={[0, .17, 0]} scale={[1, .35, .6]}><sphereGeometry args={[.13, 14, 8]} /><meshStandardMaterial color="#d9b45c" roughness={1} /></mesh>
        <mesh position={[.02, .2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[.032, .07, 6, 12]} /><meshStandardMaterial color="#f4eee0" roughness={.8} /></mesh>
        <mesh position={[-.065, .205, 0]}><sphereGeometry args={[.03, 12, 10]} />{skin}</mesh>
        {/* A small gold halo, lit a little so it reads at night. */}
        <mesh position={[-.07, .25, -.01]} rotation={[Math.PI / 2.4, 0, 0]}><torusGeometry args={[.035, .006, 6, 20]} /><meshStandardMaterial color="#f2c94c" emissive="#f2c94c" emissiveIntensity={.6} roughness={.4} /></mesh>
      </group>
    </group>
  );
}

/* ---------- Light from above, before the tide ---------- */

const smooth = (v: number) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
const BEAM_HEIGHT = 7;
const MOTES = 18;

let beamFade: CanvasTexture | null = null;
/** Soft at both ends of the beam, brightest a little above the sand. Read by alphaMap (green). */
function fade() {
  if (beamFade || typeof document === "undefined") return beamFade;
  const canvas = document.createElement("canvas");
  canvas.width = 4; canvas.height = 128;
  const g = canvas.getContext("2d")!;
  const gradient = g.createLinearGradient(0, 0, 0, 128); // canvas top = top of the beam
  gradient.addColorStop(0, "#000"); gradient.addColorStop(.35, "#888"); gradient.addColorStop(.92, "#fff"); gradient.addColorStop(1, "#777");
  g.fillStyle = gradient; g.fillRect(0, 0, 4, 128);
  beamFade = new CanvasTexture(canvas);
  return beamFade;
}

let glowDisc: CanvasTexture | null = null;
function disc() {
  if (glowDisc || typeof document === "undefined") return glowDisc;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d")!;
  const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "#fff"); gradient.addColorStop(.5, "#999"); gradient.addColorStop(1, "#000");
  g.fillStyle = gradient; g.fillRect(0, 0, 64, 64);
  glowDisc = new CanvasTexture(canvas);
  return glowDisc;
}

/**
 * Clear beach, for the Nativity: before the wave reaches it, a beam of light
 * comes down on it, the three rise into it and fade, and the beam goes. Timed
 * off the moment the water would touch this spot, so the light always wins.
 * Without a wash it just holds its children.
 */
export function HeavenlyLight({ x, z, base = 0, startedAt, dark, children }: { x: number; z: number; base?: number; startedAt: number | null; dark: boolean; children: ReactNode }) {
  const { camera } = useThree();
  const figures = useRef<Group>(null), beam = useRef<Group>(null), beamMaterial = useRef<MeshBasicMaterial>(null);
  const glowMaterial = useRef<MeshBasicMaterial>(null), motes = useRef<Group>(null), moteMaterial = useRef<PointsMaterial>(null);
  const faded = useRef<{ material: Material; transparent: boolean; opacity: number }[]>([]);
  const touch = useRef<{ startedAt: number; ms: number } | null>(null);
  const beamGeometry = useMemo(() => new CylinderGeometry(.24, .42, BEAM_HEIGHT, 28, 1, true).translate(0, -BEAM_HEIGHT / 2, 0), []);
  const glowGeometry = useMemo(() => new CircleGeometry(.75, 32).rotateX(-Math.PI / 2), []);
  const moteGeometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(MOTES * 3), 3));
    return g;
  }, []);
  useEffect(() => () => { beamGeometry.dispose(); glowGeometry.dispose(); moteGeometry.dispose(); }, [beamGeometry, glowGeometry, moteGeometry]);
  const alphaMap = useMemo(() => fade(), []), glowMap = useMemo(() => disc(), []);

  /** Make every figure's material see-through for the fade, or put them back. */
  function see(through: boolean) {
    if (!through) {
      for (const { material, transparent, opacity } of faded.current) { material.opacity = opacity; if (material.transparent !== transparent) { material.transparent = transparent; material.needsUpdate = true; } }
      faded.current = []; return;
    }
    figures.current?.traverse(o => {
      if (!(o instanceof Mesh)) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (faded.current.some(e => e.material === m)) continue;
        faded.current.push({ material: m, transparent: m.transparent, opacity: m.opacity });
        if (!m.transparent) { m.transparent = true; m.needsUpdate = true; }
      }
    });
  }

  useFrame(() => {
    if (!figures.current || !beam.current || !beamMaterial.current || !glowMaterial.current || !motes.current || !moteMaterial.current) return;
    if (startedAt === null) {
      if (faded.current.length) see(false);
      touch.current = null;
      figures.current.visible = true; figures.current.position.set(0, 0, 0); figures.current.scale.setScalar(1);
      beam.current.visible = false; motes.current.visible = false;
      return;
    }
    // When the water would first reach this spot (the same test the sand uses).
    if (touch.current?.startedAt !== startedAt) {
      const screen = new Vector3(x, 0, z).project(camera);
      let ms = WASH_IN_MS;
      for (let t = 0; t < WASH_IN_MS; t += 16) {
        if (erosionAt(beachWashAt(t).advance + .1, screen.x * .5 + .5, screen.y * .5 + .5) > .02) { ms = t; break; }
      }
      touch.current = { startedAt, ms };
      see(true);
    }
    // The whole visit fits before the water: at most 1.3 s, sooner near the shore.
    const span = Math.max(420, Math.min(1300, touch.current.ms - 60));
    const p = (performance.now() - startedAt) / span;

    const down = smooth(p / .22);                  // the beam drops onto them
    const rise = smooth((p - .3) / .62);           // they lift and fade into it
    const out = smooth((p - .82) / .3);            // then the light goes
    beam.current.visible = p < 1.15;
    beam.current.scale.set(1, Math.max(.001, down), 1);
    const strength = down * (1 - out);
    beamMaterial.current.opacity = (dark ? .75 : .6) * strength;
    glowMaterial.current.opacity = (dark ? .9 : .7) * strength * (.85 + .15 * Math.sin(p * 18));

    figures.current.position.y = rise * 1.1;
    figures.current.scale.setScalar(1 - rise * .25);
    figures.current.visible = rise < .999;
    for (const { material, opacity } of faded.current) material.opacity = opacity * (1 - rise);

    // Motes of light drifting up the beam.
    motes.current.visible = strength > .01;
    moteMaterial.current.opacity = strength * .9;
    const a = moteGeometry.getAttribute("position") as BufferAttribute;
    for (let i = 0; i < MOTES; i++) {
      const seed = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1, angle = i * 2.399 + p * 3;
      const r = .08 + seed * .26, y = ((seed * 1.7 + p * 1.6) % 1.7) + .05;
      a.setXYZ(i, x + Math.cos(angle) * r, base + y, z + Math.sin(angle) * r);
    }
    a.needsUpdate = true;
  });

  const blending = dark ? AdditiveBlending : NormalBlending;
  const light = dark ? "#fff1c2" : "#fffaf0";
  return (
    <>
      <group position={[x, base, z]}><group ref={figures}><group position={[-x, -base, -z]}>{children}</group></group></group>
      {/* Hung from the top, so growing its height brings it down onto them. */}
      <group ref={beam} position={[x, base + BEAM_HEIGHT, z]} visible={false}>
        <mesh geometry={beamGeometry} renderOrder={ABOVE_WAVE + 1} frustumCulled={false}>
          <meshBasicMaterial ref={beamMaterial} color={light} alphaMap={alphaMap} transparent opacity={0} depthWrite={false} blending={blending} side={DoubleSide} toneMapped={false} />
        </mesh>
      </group>
      {/* Where it lands, the sand lights up. */}
      <mesh geometry={glowGeometry} position={[x, base + .02, z]} renderOrder={ABOVE_WAVE + 1}>
        <meshBasicMaterial ref={glowMaterial} color={light} alphaMap={glowMap} transparent opacity={0} depthWrite={false} blending={blending} toneMapped={false} />
      </mesh>
      <group ref={motes} visible={false}>
        <points geometry={moteGeometry} frustumCulled={false} renderOrder={ABOVE_WAVE + 1}>
          <pointsMaterial ref={moteMaterial} color={light} size={.06} transparent opacity={0} depthWrite={false} blending={blending} toneMapped={false} />
        </points>
      </group>
    </>
  );
}
