import {useMemo} from 'react';
import {DoubleSide,Shape} from 'three';
import {LEDGE_HEIGHT,type Spot} from './ledge';
import {ABOVE_WAVE} from './incoming-wave';
import {useVice} from '@/lib/vice';
import {ViceFlag} from './vice-flag';
import {CandyCane,CandyCaneEmblem} from './christmas-pieces';

/** A single physical supply: the crate stays after the fifth flag is taken. */
export function FlagBox({at,available,dark,onPick}:{at:Spot;available:number;dark:boolean;onPick:()=>void}){
 const flag=useMemo(()=>{const s=new Shape();s.moveTo(0,0);s.lineTo(.31,-.1);s.lineTo(0,-.2);s.closePath();return s},[]);
 const vice=useVice();
 const wood=dark?'#98744d':'#bf935c',edge=dark?'#765b3c':'#97703e';
 return <group position={[at.x,LEDGE_HEIGHT,at.z]} rotation={[0,-.12,0]}
  onPointerDown={e=>e.stopPropagation()} onPointerUp={e=>e.stopPropagation()}
  onPointerMove={e=>e.stopPropagation()}
  onClick={e=>{e.stopPropagation();onPick()}}>
  <mesh position={[0,.055,0]} receiveShadow castShadow><boxGeometry args={[1.3,.1,.65]}/><meshStandardMaterial color={edge} roughness={1}/></mesh>
  {/* Separate slats leave the top visibly open. */}
  {[-1,1].map(side=><group key={side}>
   {[.17,.34].map(y=><mesh key={y} position={[0,y,side*.32]} castShadow receiveShadow><boxGeometry args={[1.32,.145,.065]}/><meshStandardMaterial color={wood} roughness={.95}/></mesh>)}
   <mesh position={[side*.63,.25,0]} castShadow receiveShadow><boxGeometry args={[.065,.4,.65]}/><meshStandardMaterial color={wood} roughness={.95}/></mesh>
  </group>)}
  {[-.55,.55].flatMap(x=>[-.25,.25].map(z=><mesh key={x+','+z} position={[x,.27,z]} castShadow><boxGeometry args={[.09,.44,.08]}/><meshStandardMaterial color={edge} roughness={1}/></mesh>))}
  {/* What's inside is stamped on the front of the box. */}
  <group position={[-.09,.28,.357]}>
   {vice?<>
    <mesh position={[0,-.045,0]}><boxGeometry args={[.016,.17,.006]}/><meshStandardMaterial color="#533e28"/></mesh>
    <mesh position={[0,.04,.004]} scale={.4}><shapeGeometry args={[flag]}/><meshStandardMaterial color="#763f2b" side={DoubleSide}/></mesh>
   </>:<CandyCaneEmblem/>}
  </group>
  {Array.from({length:available},(_,i)=><group key={i} position={[-.47+i*.22,.105,i%2?.11:-.09]} rotation={[0,-.12+i*.08,(2-i)*.045]}>
   {/* The crate's flags are the planted flag at .55 (.31 of .56 wide); its candy canes are the planted ones a size up, since they lean on the slats. */}
   {vice?<>
    <mesh position={[0,.51,0]} castShadow renderOrder={ABOVE_WAVE}><cylinderGeometry args={[.018,.018,1.02,8]}/><meshStandardMaterial color="#765235" roughness={.8} transparent/></mesh>
    <ViceFlag dark={dark} position={[.018,1.02,0]} scale={.55}/>
   </>:<CandyCane scale={1.12} turn={i%2?.35:-.25}/>}
  </group>)}
  {/* Generous tap target, including the empty crate, without building beneath it. */}
  <mesh position={[.05,.58,0]}><boxGeometry args={[1.5,1.2,.8]}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/></mesh>
 </group>
}
