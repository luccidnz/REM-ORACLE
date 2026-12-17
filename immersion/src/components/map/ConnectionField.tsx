import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, LineBasicMaterial, LineSegments, ShaderMaterial, Vector2 } from 'three';
import type {useFrame as frameHook} from '@react-three/fiber';
import type { DreamConnection, DreamRecord } from '@/core/models';
import { connectionColourForReasons } from '@/core/map/renderPolicy';

import { threadEmphasis,overviewThreadGain } from '@/core/map/mapExploration';
import {resonanceCurve,resonanceLight,resonancePulseProgress,resonancePulseRadius,resonancePulseOpacity,advancePulseAge} from '@/core/map/resonancePath';

const ARC_SEGMENTS = 10;

interface Props {
  dreams: DreamRecord[];
  connections: DreamConnection[];
  reduceMotion: boolean;
  colour?: string;
  maxAnimatedPulses?: number;
  selectedId?: string|null;
  waves?:boolean;
}

export function bindDreamConnections(useFrame:typeof frameHook){
 function DreamConnections({ dreams, connections, reduceMotion, colour = '#9A83FF', maxAnimatedPulses = 14,selectedId=null,waves=true }: Props) {
  const lines = useRef<LineSegments>(null);
  const dreamMap = useMemo(() => new Map(dreams.map((dream) => [dream.id, dream])), [dreams]);
  const visible = useMemo(() => connections.filter((connection) => dreamMap.has(connection.fromDreamId) && dreamMap.has(connection.toDreamId)), [connections, dreamMap]);
  const focused=useMemo(()=>selectedId?visible.filter(c=>c.fromDreamId===selectedId||c.toDreamId===selectedId).sort((a,b)=>b.score-a.score):[],[visible,selectedId]);
  const pulses=useMemo(()=>{const budget=Number.isFinite(maxAnimatedPulses)?Math.max(0,Math.floor(maxAnimatedPulses)):0;return waves&&!reduceMotion?(selectedId?focused:visible).slice(0,selectedId?budget:Math.min(3,budget)):[];},[waves,reduceMotion,selectedId,focused,visible,maxAnimatedPulses]);
  const geometry = useMemo(() => {
    const positions = new Float32Array(visible.length * ARC_SEGMENTS * 6);
    const colours = new Float32Array(visible.length * ARC_SEGMENTS * 6);
    visible.forEach((connection, index) => {
      const a = dreamMap.get(connection.fromDreamId)!;
      const b = dreamMap.get(connection.toDreamId)!;
      const semantic = new Color(connection.reasons.length ? connectionColourForReasons(connection.reasons) : colour);
      const emphasis=threadEmphasis(connection.score,Boolean(selectedId),connection.fromDreamId===selectedId||connection.toDreamId===selectedId)*overviewThreadGain(dreams.length,visible.length,Boolean(selectedId));
      const curve=resonanceCurve(a.position,b.position,connection.id);
      for (let segment = 0; segment < ARC_SEGMENTS; segment++) {
        for (let endpoint = 0; endpoint < 2; endpoint++) {
          const t = (segment + endpoint) / ARC_SEGMENTS;
          const offset = ((index * ARC_SEGMENTS + segment) * 2 + endpoint) * 3;
          const p=curve(t);
          positions.set([p.x,p.y,p.z],offset);
          const light=resonanceLight(t)*emphasis;
          colours.set([semantic.r * light, semantic.g * light, semantic.b * light], offset);
        }
      }
    });
    const result = new BufferGeometry();
    result.setAttribute('position', new BufferAttribute(positions, 3));
    result.setAttribute('color', new BufferAttribute(colours, 3));
    return result;
  }, [visible, dreamMap, colour,selectedId,dreams.length]);
  const material = useMemo(() => new LineBasicMaterial({ color: '#FFFFFF', vertexColors: true, transparent: true, opacity: 0.28, depthWrite: false, blending: AdditiveBlending }), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((state) => {
    if (lines.current) {
      const mat = lines.current.material as LineBasicMaterial;
      mat.opacity = reduceMotion||!waves ? 0.48 : 0.45 + Math.sin(state.clock.elapsedTime * 0.55) * 0.035;
    }
  });
  return (
    <group>
      <lineSegments ref={lines} geometry={geometry} material={material} />
      {pulses.length?<EnergyPulses connections={pulses} dreamMap={dreamMap} fallbackColour={colour} sourceId={selectedId}/>:null}
    </group>
  );
}

 // One draw call for all animated pulses. World-space radius and perspective
 // determine sprite diameter; no additional textures or per-pulse materials.
 function EnergyPulses({connections,dreamMap,fallbackColour,sourceId}:{connections:DreamConnection[];dreamMap:Map<string,DreamRecord>;fallbackColour:string;sourceId:string|null}){
  const age=useRef(0);
  useEffect(()=>{age.current=0;},[sourceId]);
  const viewport=useMemo(()=>new Vector2(),[]);
  const paths=useMemo(()=>connections.map((c,index)=>({
   curve:resonanceCurve(dreamMap.get(c.fromDreamId)!.position,dreamMap.get(c.toDreamId)!.position,c.id),
   score:c.score,reverse:sourceId===c.toDreamId,index,
   tint:new Color(c.reasons.length?connectionColourForReasons(c.reasons):fallbackColour)
  })),[connections,dreamMap,fallbackColour,sourceId]);
  const geometry=useMemo(()=>{
   const g=new BufferGeometry(),n=paths.length;
   const xyz=new Float32Array(n*3),radii=new Float32Array(n),opacity=new Float32Array(n),tints=new Float32Array(n*3);
   paths.forEach((p,i)=>{const point=p.curve(p.reverse?1:0);xyz.set([point.x,point.y,point.z],i*3);radii[i]=resonancePulseRadius(Boolean(sourceId),0);tints.set([p.tint.r,p.tint.g,p.tint.b],i*3);});
   g.setAttribute('position',new BufferAttribute(xyz,3).setUsage(DynamicDrawUsage));
   g.setAttribute('pulseRadius',new BufferAttribute(radii,1).setUsage(DynamicDrawUsage));
   g.setAttribute('pulseOpacity',new BufferAttribute(opacity,1).setUsage(DynamicDrawUsage));
   g.setAttribute('pulseTint',new BufferAttribute(tints,3));
   return g;
  },[paths,sourceId]);
  const material=useMemo(()=>new ShaderMaterial({
   uniforms:{uHeight:{value:1}},vertexShader:pulseVertex,fragmentShader:pulseFragment,
   transparent:true,depthWrite:false,blending:AdditiveBlending
  }),[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
  useFrame((state,delta)=>{
   age.current=advancePulseAge(age.current,delta);
   const height=state.gl.getDrawingBufferSize(viewport).y;
   material.uniforms.uHeight!.value=Number.isFinite(height)&&height>0?height:1;
   const positions=geometry.getAttribute('position') as BufferAttribute,radii=geometry.getAttribute('pulseRadius') as BufferAttribute,opacity=geometry.getAttribute('pulseOpacity') as BufferAttribute;
   paths.forEach((p,i)=>{
    const t=resonancePulseProgress(p.score,p.index,Boolean(sourceId),p.reverse,age.current,state.clock.elapsedTime);
    const point=p.curve(t);positions.setXYZ(i,point.x,point.y,point.z);radii.setX(i,resonancePulseRadius(Boolean(sourceId),t));opacity.setX(i,resonancePulseOpacity(t));
   });
   positions.needsUpdate=true;radii.needsUpdate=true;opacity.needsUpdate=true;
  });
  return <points geometry={geometry} material={material} frustumCulled={false} raycast={()=>null}/>;
 }
 return DreamConnections;
}
const pulseVertex=`
 attribute float pulseRadius;
 attribute vec3 pulseTint;
 attribute float pulseOpacity;
 uniform float uHeight;
 varying vec3 vTint;
 varying float vOpacity;
 void main(){
  vec4 mv=modelViewMatrix*vec4(position,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(pulseRadius*projectionMatrix[1][1]*uHeight/max(.08,-mv.z),1.0,24.0);
  vTint=pulseTint;vOpacity=pulseOpacity;
 }`;
const pulseFragment=`
 varying vec3 vTint;
 varying float vOpacity;
 void main(){
  float r=length(gl_PointCoord-vec2(.5))*2.0;
  float a=(1.0-smoothstep(.12,1.0,r))*.88*vOpacity;
  gl_FragColor=vec4(mix(vTint,vec3(1.0),.20*(1.0-smoothstep(0.0,.36,r))),a);
  #include <colorspace_fragment>
 }`;
