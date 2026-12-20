import {useRef} from 'react';
import type {useFrame as frameHook} from '@react-three/fiber';
import type {Group} from 'three';
import type {Phenomenon} from '@/core/map/phenomena';
import {phenomenonColours} from '@/core/map/phenomena';
type Point={id:string;position:{x:number;y:number;z:number}};
export function bindPhenomenonField(useFrame:typeof frameHook){
 function Gate({event,point,index,reduceMotion,onTravel}:{event:Phenomenon;point:Point;index:number;reduceMotion:boolean;onTravel:(id:string)=>void}){
  const spin=useRef<Group>(null);
  const colour=phenomenonColours[event.kind];
  useFrame(({clock})=>{if(spin.current){spin.current.rotation.y=reduceMotion?index*.7:clock.elapsedTime*.19+index*.7;spin.current.rotation.z=.3;}});
  const travel=()=>onTravel(point.id);
  return <group position={[point.position.x,point.position.y,point.position.z]} name={'phenomenon-'+event.kind}>
   <group ref={spin}>
    {event.kind==='genesis'?<>
     <mesh rotation={[Math.PI/2,0,0]} onClick={e=>{e.stopPropagation();travel();}}><torusGeometry args={[1.16,.025,8,48]}/><meshBasicMaterial color={colour}/></mesh>
     {[0,1,2,3,4,5].map(i=><mesh key={i} position={[1.16*Math.cos(i*Math.PI/3),0,1.16*Math.sin(i*Math.PI/3)]} raycast={()=>null}><octahedronGeometry args={[.11,0]}/><meshBasicMaterial color={colour}/></mesh>)}
    </>:event.kind==='return'?<>
     {[0,1,2].map(i=><mesh key={i} rotation={[0,i*Math.PI/3,.24]} onClick={e=>{e.stopPropagation();travel();}}><torusGeometry args={[1.15+i*.13,.028,8,48,Math.PI*1.65]}/><meshBasicMaterial color={colour} transparent opacity={.83}/></mesh>)}
    </>:<>
     {[0,1,2,3,4,5].map(i=><mesh key={i} position={[1.15*Math.cos(i*Math.PI/3),1.15*Math.sin(i*Math.PI/3),0]} rotation={[0,0,i*Math.PI/3]} onClick={e=>{e.stopPropagation();travel();}}><octahedronGeometry args={[.22,0]}/><meshBasicMaterial color={colour} wireframe/></mesh>)}
     <mesh raycast={()=>null}><torusGeometry args={[1.15,.016,6,36]}/><meshBasicMaterial color={colour}/></mesh>
    </>}
   </group>
  </group>;
 }
 return function PhenomenonField({event,dreams,reduceMotion,onTravel}:{event:Phenomenon;dreams:readonly Point[];reduceMotion:boolean;onTravel:(id:string)=>void}){
  return <>{event.ids.map((id,index)=>{const point=dreams.find(d=>d.id===id);return point?<Gate key={event.key+id} event={event} point={point} index={index} reduceMotion={reduceMotion} onTravel={onTravel}/>:null;})}</>;
 };
}
