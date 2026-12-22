import {useMemo,useRef} from 'react';
import type {useFrame as frameHook} from '@react-three/fiber';
import {AdditiveBlending,CatmullRomCurve3,Vector3,type Group,type Mesh} from 'three';
import type {Phenomenon,PhenomenonPath} from '@/core/map/phenomena';
import {replayFraction,passageDestination,phenomenonBeacons,phenomenonColours,phenomenonPaths} from '@/core/map/phenomena';
type Point={id:string;position:{x:number;y:number;z:number}};
export function bindPhenomenonField(useFrame:typeof frameHook){
 function Gate({event,point,index,reduceMotion,onTravel,active}:{active:boolean;event:Phenomenon;point:Point;index:number;reduceMotion:boolean;onTravel:(id:string)=>void}){
  const spin=useRef<Group>(null);
  const colour=phenomenonColours[event.kind];
  useFrame(({clock})=>{if(spin.current){spin.current.rotation.y=reduceMotion?index*.7:clock.elapsedTime*.19+index*.7;spin.current.rotation.z=.3;}});
  const travel=()=>onTravel(point.id);
  return <group position={[point.position.x,point.position.y,point.position.z]} name={'phenomenon-'+event.kind}>
   {active&&event.kind==='current'?<group name="current-crown">
    <mesh rotation={[Math.PI*.39,0,.2]} raycast={()=>null}><torusGeometry args={[1.37,.027,6,56]}/><meshBasicMaterial color="#FFF1CA" transparent opacity={.92}/></mesh>
    <mesh position={[0,1.88,0]} scale={[.14,.26,.14]} raycast={()=>null}><octahedronGeometry args={[1,0]}/><meshBasicMaterial color="#FFF1CA"/></mesh>
   </group>:null}
   <group ref={spin}>
    {event.kind==='current'?<>
     {[0,1,2].map(i=><group key={i} rotation={[0,0,i*2*Math.PI/3]}>
      <mesh position={[0,.75,0]} rotation={[.45,0,0]} scale={[.56,1,1]} onClick={e=>{e.stopPropagation();travel();}}>
       <torusGeometry args={[.81,.035,6,40]}/><meshBasicMaterial color={colour} transparent opacity={.86}/>
      </mesh>
      <mesh position={[0,1.5,.33]} scale={[.075,.18,.075]} raycast={()=>null}><octahedronGeometry args={[1,0]}/><meshBasicMaterial color="#FFE3EF"/></mesh>
     </group>)}
    </>:event.kind==='genesis'?<>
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
 function Passage({path,event,reduceMotion,index,onTravel,selected,started}:{started:number|null;selected:string|null;path:PhenomenonPath;event:Phenomenon;reduceMotion:boolean;index:number;onTravel:(id:string)=>void}){
  const curve=useMemo(()=>new CatmullRomCurve3(path.points.map(p=>new Vector3(...p))),[path]);
  const pulse=useRef<Mesh>(null);
  const tail=useRef<Group>(null);
  const cross=()=>onTravel(passageDestination(path,selected));
  const guided=started!==null&&!reduceMotion;
  const colour=guided?'#FFE09C':phenomenonColours[event.kind];
  useFrame(({clock})=>{
   const t=started!==null&&!reduceMotion?replayFraction(performance.now()-started):reduceMotion ? .5 : (clock.elapsedTime*.16+index*.31)%1;
   if(pulse.current)curve.getPointAt(t,pulse.current.position);
   if(tail.current){
    for(let i=0;i<tail.current.children.length;i++){
     const spark=tail.current.children[i]!,u=t-(i+1)*.032;
     spark.visible=u>0;
     if(spark.visible)curve.getPointAt(u,spark.position);
    }
   }
  });
  return <group name="dream-passage">
   <mesh raycast={()=>null}><tubeGeometry args={[curve,40,.065,6,false]}/><meshBasicMaterial color={colour} transparent opacity={guided ? .38 : .13} depthWrite={false} blending={AdditiveBlending}/></mesh>
   <mesh raycast={()=>null}><tubeGeometry args={[curve,40,.018,5,false]}/><meshBasicMaterial color={colour} transparent opacity={.68} depthWrite={false}/></mesh>
   <mesh name="passage-touch" onClick={e=>{if(e.delta>6)return;e.stopPropagation();cross();}}>
    <tubeGeometry args={[curve,32,.16,6,false]}/><meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false}/>
   </mesh>
   {!reduceMotion?<group ref={tail} name="passage-tail">
    {[.079,.058,.039,.024].map((r,i)=><mesh key={r} raycast={()=>null}>
     <octahedronGeometry args={[r,0]}/><meshBasicMaterial color={colour} transparent opacity={.88-i*.18} depthWrite={false} blending={AdditiveBlending}/>
    </mesh>)}
   </group>:null}
   <mesh name={guided?'replay-comet':'passage-comet'} ref={pulse} scale={guided?1.65:1} position={curve.getPointAt(.5)} raycast={()=>null}>
    <octahedronGeometry args={[.115,0]}/><meshBasicMaterial color={colour}/>
   </mesh>
  </group>;
 }
 function Beacon({event,point,reduceMotion,onDiscover}:{event:Phenomenon;point:Point;reduceMotion:boolean;onDiscover:(key:string)=>void}){
  const spin=useRef<Group>(null);
  const colour=phenomenonColours[event.kind];
  useFrame(({clock})=>{if(spin.current)spin.current.rotation.y=reduceMotion ? .4 : clock.elapsedTime*.24;});
  return <group name="dream-beacon" position={[point.position.x,point.position.y+1.05,point.position.z]}>
   <group ref={spin} rotation={[.28,.4,.2]}>
    <mesh onClick={e=>{e.stopPropagation();onDiscover(event.key);}}><octahedronGeometry args={[.29,0]}/><meshBasicMaterial color={colour} transparent opacity={.86}/></mesh>
    <mesh raycast={()=>null}><octahedronGeometry args={[.43,0]}/><meshBasicMaterial color={colour} wireframe transparent opacity={.62}/></mesh>
    <mesh rotation={[Math.PI/2,0,0]} raycast={()=>null}><torusGeometry args={[.43,.018,6,24]}/><meshBasicMaterial color={colour}/></mesh>
   </group>
  </group>;
 }
 return function PhenomenonField({event,events,dreams,reduceMotion,limit=6,onTravel,onDiscover,selected,replay}:{replay:{from:string;to:string;started:number}|null;selected:string|null;event?:Phenomenon|undefined;events:readonly Phenomenon[];dreams:readonly Point[];reduceMotion:boolean;limit?:number;onTravel:(id:string)=>void;onDiscover:(key:string)=>void}){
  const passages=useMemo(()=>event?phenomenonPaths(event,dreams):[],[event,dreams]);
  const survey=useMemo(()=>event?[]:phenomenonBeacons(events,limit),[event,events,limit]);
  return event?<>{event.ids.map((id,index)=>{const point=dreams.find(d=>d.id===id);return point?<Gate active={selected===id} key={event.key+id} event={event} point={point} index={index} reduceMotion={reduceMotion} onTravel={onTravel}/>:null;})}
   {passages.map((path,index)=><Passage started={replay&&path.from===replay.from&&path.to===replay.to?replay.started:null} selected={selected} key={event.key+':'+index} path={path} event={event} index={index} reduceMotion={reduceMotion} onTravel={onTravel}/>)}
  </>:<>{survey.map(({event,id})=>{const point=dreams.find(d=>d.id===id);return point?<Beacon key={event.key} event={event} point={point} reduceMotion={reduceMotion} onDiscover={onDiscover}/>:null;})}</>;
 };
}
