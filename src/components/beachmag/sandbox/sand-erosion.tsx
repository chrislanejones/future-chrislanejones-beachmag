import {useEffect,useMemo,useRef,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,Color,DodecahedronGeometry,Euler,Matrix4,Mesh,Quaternion,Vector3,type Group,type InstancedMesh,type Material,type MeshStandardMaterial,type PointsMaterial,type Texture} from 'three';
import {beachWashAt,erosionAt} from './beach-wash';
import {ABOVE_WAVE} from './incoming-wave';

/* How a sand piece goes when the wave reaches it. The water undercuts its foot,
 * so first it leans away from the sea and spreads at the base; then clumps break
 * off the top, tumble out and down under gravity, land on the wet sand, slump
 * flat and melt into the wash. A haze of grains rises and settles meanwhile.
 * The water comes in from the screen's upper right, so things fall toward the
 * lower left (-x, +z), with each clump spread a little to either side. */

const FALL_X=-.78,FALL_Z=.62;      // unit direction away from the water
const GRAVITY=7.5;                 // scene units per second squared
const LAND_SETTLE_S=.4;            // landed clump slumps and melts into the wash
const COLLAPSE_S=.75;              // from the water's touch to a flat smear
const ONSET_LEAD=.1;               // the foot gives as the front arrives, not after

type Clump={delay:number;x:number;y:number;z:number;vx:number;vy:number;vz:number;size:number;stretch:number;spin:Vector3;axis:Vector3};

/** One rough clump shape for every fragment: a dodecahedron with its corners
 *  pushed in and out, so the pieces read as torn sand, not gems. */
let clumpGeometry:BufferGeometry|null=null;
function roughClump(){
 if(clumpGeometry)return clumpGeometry;
 const g=new DodecahedronGeometry(1,0);
 const p=g.getAttribute('position') as BufferAttribute,seen=new Map<string,number>();
 for(let i=0;i<p.count;i++){
  const key=`${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  // Shared corners get the same push, so the faces stay closed.
  if(!seen.has(key))seen.set(key,.7+.55*Math.abs(Math.sin(seen.size*12.9898)*43758.5453%1));
  const k=seen.get(key)!;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.8,p.getZ(i)*k);
 }
 g.computeVertexNormals();
 clumpGeometry=g;return g;
}

/** Fixed per piece, so the same castle always falls the same way. */
function clumpsFor(seed:number,base:number,height:number,count:number):Clump[]{
 const rand=(n:number)=>{const v=Math.sin(seed*91.7+n*12.9898)*43758.5453;return v-Math.floor(v)};
 return Array.from({length:count},(_,i)=>{
  const r=(k:number)=>rand(i*7+k);
  const up=.3+.68*(1-i/count)*(.75+.25*r(1));          // the first clumps come off the top
  const across=(r(2)-.5)*1.5;                           // spread either side of the fall line
  const sideX=-FALL_Z,sideZ=FALL_X;
  const out=.7+.6*r(3);
  return {
   delay:.06+i*.035+r(4)*.04,
   x:(FALL_X*.12+sideX*across*.18),y:base+height*up,z:(FALL_Z*.12+sideZ*across*.18),
   vx:(FALL_X+sideX*across*.6)*out,vy:.35+r(5)*.9,vz:(FALL_Z+sideZ*across*.6)*out,
   size:(.07+.07*r(6))*(height>1?1.15:1),stretch:.7+.5*r(7),
   spin:new Vector3(r(8)*9-4.5,r(9)*6-3,r(10)*9-4.5),
   axis:new Vector3(r(11)-.5,r(12)-.5,r(13)-.5).normalize(),
  };
 });
}

const smooth=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t)};

export function SandErosion({x,z,startedAt,children,kind,base=0,height=1,color='#dfc491',texture}:{x:number;z:number;startedAt:number|null;children:ReactNode;kind?:string;base?:number;height?:number;color?:string;texture?:Texture}){
 const shape=useRef<Group>(null),dust=useRef<Group>(null),material=useRef<PointsMaterial>(null),progress=useRef(0);
 const clumpMesh=useRef<InstancedMesh>(null),clumpMaterial=useRef<MeshStandardMaterial>(null),brokeAt=useRef<number|null>(null);
 const projected=useMemo(()=>new Vector3(),[]);
 const soaked=useRef<{material:Material;dry:Color|null;transparent:boolean;opacity:number}[]>([]),raised=useRef<{mesh:Mesh;order:number}[]>([]);
 /** While it falls, the piece draws over the wave (as the flags do): a tower
  *  stands well clear of a thin sheet of water until it comes down into it.
  *  Everything it changes is put back exactly when the wash resets. */
 function surface(on:boolean){
  if(!on){
   for(const {material:m,dry,transparent,opacity} of soaked.current){if(dry&&'color' in m)(m as MeshStandardMaterial).color.copy(dry);m.opacity=opacity;if(m.transparent!==transparent){m.transparent=transparent;m.needsUpdate=true}}
   for(const {mesh,order} of raised.current)mesh.renderOrder=order;
   soaked.current=[];raised.current=[];return;
  }
  shape.current?.traverse(o=>{
   if(!(o instanceof Mesh))return;
   raised.current.push({mesh:o,order:o.renderOrder});o.renderOrder=Math.max(o.renderOrder,ABOVE_WAVE);
   for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(soaked.current.some(e=>e.material===m))continue;
    soaked.current.push({material:m,dry:'color' in m?(m as MeshStandardMaterial).color.clone():null,transparent:m.transparent,opacity:m.opacity});
    if(!m.transparent){m.transparent=true;m.needsUpdate=true}
   }
  });
 }
 const geometry=useMemo(()=>{const g=new BufferGeometry();g.setAttribute('position',new BufferAttribute(new Float32Array(48*3),3));return g},[]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);
 // Sticks and shells don't break apart; sand pieces shed clumps by size.
 const breaks=kind!=='flag'&&kind!=='shell';
 const count=breaks?(height>1.2?12:height>.95?10:8):0;
 const clumps=useMemo(()=>clumpsFor(x*3.1+z*7.7+base*1.3,base,height,count),[x,z,base,height,count]);
 const dry=useMemo(()=>new Color(color),[color]),wet=useMemo(()=>new Color(color).multiplyScalar(.62),[color]);
 const scratch=useMemo(()=>({m:new Matrix4(),q:new Quaternion(),q2:new Quaternion(),e:new Euler(),p:new Vector3(),s:new Vector3()}),[]);

 useFrame(({camera})=>{
  if(!shape.current||!dust.current||!material.current)return;
  const mesh=clumpMesh.current;
  if(startedAt===null){
   if(brokeAt.current!==null)surface(false);
   progress.current=0;brokeAt.current=null;
   shape.current.scale.set(1,1,1);shape.current.position.set(0,0,0);shape.current.rotation.set(0,0,0);shape.current.visible=true;
   dust.current.visible=false;if(mesh)mesh.visible=false;return;
  }
  projected.set(x,0,z).project(camera);
  const p=erosionAt(beachWashAt(performance.now()-startedAt).advance,projected.x*.5+.5,projected.y*.5+.5);
  progress.current=Math.max(progress.current,p);
  // The collapse runs on its own clock from the moment the water touches the
  // piece, so it plays out over most of a second instead of the front's sweep.
  const touch=erosionAt(beachWashAt(performance.now()-startedAt).advance+ONSET_LEAD,projected.x*.5+.5,projected.y*.5+.5);
  if(brokeAt.current===null&&touch>.02){brokeAt.current=performance.now();surface(true)}
  const since=brokeAt.current===null?0:(performance.now()-brokeAt.current)/1000;
  const t=Math.min(1,since/COLLAPSE_S);

  // The undercut: lean away from the water about the foot, spread, then slump.
  const lean=smooth(t/.45),slump=smooth((t-.2)/.8);
  // +x rotation tips the top toward +z, +z rotation toward -x: both away from the sea.
  shape.current.rotation.set(FALL_Z*.42*lean,0,-FALL_X*.42*lean);
  shape.current.scale.set(1+t*.38,Math.max(.001,1-slump),1+t*.44);
  shape.current.position.set(FALL_X*.26*t,-t*.12,FALL_Z*.26*t);
  shape.current.visible=t<.99;
  // Soaking: the sand darkens from the moment the water reaches it, and what's
  // left of the piece sinks into the wash as it flattens, instead of lying on top.
  const under=1-smooth((t-.5)/.45);
  for(const {material:m,dry,opacity} of soaked.current){if(dry&&'color' in m)(m as MeshStandardMaterial).color.copy(dry).multiplyScalar(1-.34*smooth(t/.6));m.opacity=opacity*under}

  dust.current.visible=t>0&&t<1;material.current.opacity=Math.sin(t*Math.PI)*.55;
  const a=geometry.getAttribute('position') as BufferAttribute;
  for(let i=0;i<a.count;i++){const angle=i*2.399,seed=(Math.sin(i*73.17)*437.2)%1,r=.25+Math.abs(seed)*.5+t*.9;a.setXYZ(i,x+Math.cos(angle)*r+FALL_X*.45*t,.04+Math.sin(t*Math.PI)*(.12+Math.abs(seed)*.24),z+Math.sin(angle)*r+FALL_Z*.45*t)}
  a.needsUpdate=true;

  if(!mesh||!count)return;
  if(brokeAt.current===null){mesh.visible=false;return}
  mesh.visible=true;
  const {m,q,q2,e,p:pos,s}=scratch;
  clumps.forEach((c,i)=>{
   const tau=since-c.delay;
   if(tau<0){s.set(0,0,0);m.compose(pos.set(x,0,z),q.identity(),s);mesh.setMatrixAt(i,m);return}
   // Free fall until the clump meets the sand (y = its own half height).
   const ground=c.size*.4;
   const disc=c.vy*c.vy+2*GRAVITY*Math.max(0,c.y-ground);
   const landT=(c.vy+Math.sqrt(disc))/GRAVITY;
   const flight=Math.min(tau,landT),after=Math.max(0,tau-landT);
   const slide=Math.min(after,.25)*(1-Math.min(after,.25)*2);   // a short skid on landing
   pos.set(
    x+c.x+c.vx*(flight+slide*.5),
    Math.max(ground,c.y+c.vy*flight-.5*GRAVITY*flight*flight)-after*after*.35,
    z+c.z+c.vz*(flight+slide*.5));
   // Tumbling in the air; settled flat once down.
   e.set(c.spin.x*flight,c.spin.y*flight,c.spin.z*flight);q.setFromEuler(e);
   q2.setFromAxisAngle(c.axis,flight*2.2);q.multiply(q2);
   const melt=smooth(after/LAND_SETTLE_S);
   s.set(c.size*(1+melt*.6),c.size*c.stretch*(1-melt*.75),c.size*(1+melt*.6)).multiplyScalar(1-smooth((after-LAND_SETTLE_S*.7)/(LAND_SETTLE_S*.5)));
   m.compose(pos,q,s);mesh.setMatrixAt(i,m);
  });
  mesh.instanceMatrix.needsUpdate=true;
  if(since>1)mesh.visible=false;
  // The clumps darken as the water soaks them.
  // The clumps darken as the water soaks them, then the wash takes them under.
  if(clumpMaterial.current){clumpMaterial.current.color.copy(dry).lerp(wet,smooth(since/.8));clumpMaterial.current.opacity=1-smooth((since-.55)/.4)}
 });

 return <>
  <group position={[x,0,z]}><group ref={shape}><group position={[-x,0,-z]}>{children}</group></group></group>
  {/* Drawn over the wave, like the flags, so the clumps show as they tumble into the surf. */}
  {count>0&&<instancedMesh ref={clumpMesh} args={[roughClump(),undefined,count]} visible={false} frustumCulled={false} castShadow receiveShadow renderOrder={ABOVE_WAVE}>
   <meshStandardMaterial ref={clumpMaterial} color={color} map={texture??null} roughness={1} flatShading transparent/>
  </instancedMesh>}
  <group ref={dust} visible={false}><points geometry={geometry} frustumCulled={false}><pointsMaterial ref={material} color="#d9bd87" size={.055} transparent depthWrite={false}/></points></group>
 </>;
}
