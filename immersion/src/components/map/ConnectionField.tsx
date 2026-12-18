import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, DoubleSide, LineBasicMaterial, LineSegments, ShaderMaterial, Vector2 } from 'three';
import type {useFrame as frameHook} from '@react-three/fiber';
import type { DreamConnection, DreamRecord } from '@/core/models';
import { connectionColourForReasons } from '@/core/map/renderPolicy';

import { threadEmphasis,overviewThreadGain } from '@/core/map/mapExploration';
import {resonanceCurve,resonanceLight,resonancePulseProgress,resonancePulseRadius,resonancePulseOpacity,advancePulseAge,resonanceRibbonPlan,resonanceRibbonWidth} from '@/core/map/resonancePath';

const ARC_SEGMENTS = 10;

interface Props {
  dreams: DreamRecord[];
  connections: DreamConnection[];
  reduceMotion: boolean;
  colour?: string;
  maxAnimatedPulses?: number;
  selectedId?: string|null;
  waves?:boolean;
  quality?:'high'|'balanced'|'battery';
}

export function bindDreamConnections(useFrame:typeof frameHook){
 function DreamConnections({ dreams, connections, reduceMotion, colour = '#9A83FF', maxAnimatedPulses = 14,selectedId=null,waves=true,quality='balanced' }: Props) {
  const lines = useRef<LineSegments>(null);
  const dreamMap = useMemo(() => new Map(dreams.map((dream) => [dream.id, dream])), [dreams]);
  const visible = useMemo(() => connections.filter((connection) => dreamMap.has(connection.fromDreamId) && dreamMap.has(connection.toDreamId)), [connections, dreamMap]);
  const focused=useMemo(()=>selectedId?visible.filter(c=>c.fromDreamId===selectedId||c.toDreamId===selectedId).sort((a,b)=>b.score-a.score):[],[visible,selectedId]);
  const pulses=useMemo(()=>{const budget=Number.isFinite(maxAnimatedPulses)?Math.max(0,Math.floor(maxAnimatedPulses)):0;return waves&&!reduceMotion?(selectedId?focused:visible).slice(0,selectedId?budget:Math.min(3,budget)):[];},[waves,reduceMotion,selectedId,focused,visible,maxAnimatedPulses]);
  const ribbons=useMemo(()=>resonanceRibbonPlan(visible,selectedId,quality,dreams.length),[visible,selectedId,quality,dreams.length]);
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
      <lineSegments ref={lines} geometry={geometry} material={material} raycast={()=>null} />
      {ribbons.length?<ResonanceRibbons connections={ribbons} dreamMap={dreamMap} fallbackColour={colour} focused={Boolean(selectedId)} animate={waves&&!reduceMotion}/>:null}
      {pulses.length?<EnergyPulses connections={pulses} dreamMap={dreamMap} fallbackColour={colour} sourceId={selectedId}/>:null}
    </group>
  );
}

 // A single camera-facing ribbon batch for a small, bounded subset of semantic
 // links. The tapered translucent lanes have a bright filament and softer
 // envelope, without postprocessing, blending unrelated dreams, or hit targets.
 function ResonanceRibbons({connections,dreamMap,fallbackColour,focused,animate}:{connections:DreamConnection[];dreamMap:Map<string,DreamRecord>;fallbackColour:string;focused:boolean;animate:boolean}){
  const age=useRef(0);
  const geometry=useMemo(()=>{
   const g=new BufferGeometry(),segments=22,n=connections.length*(segments+1)*2;
   const centres=new Float32Array(n*3),tangents=new Float32Array(n*3),tints=new Float32Array(n*3),meta=new Float32Array(n*4);
   const indices=new Uint16Array(connections.length*segments*6);
   connections.forEach((edge,i)=>{
    const from=dreamMap.get(edge.fromDreamId)!,to=dreamMap.get(edge.toDreamId)!;
    const curve=resonanceCurve(from.position,to.position,edge.id);
    const tint=new Color(edge.reasons.length?connectionColourForReasons(edge.reasons):fallbackColour);
    const strength=Math.max(0,Math.min(1,edge.score));
    for(let j=0;j<=segments;j++){
     const t=j/segments,p=curve(t),a=curve(Math.max(0,t-.025)),b=curve(Math.min(1,t+.025));
     for(let side=0;side<2;side++){
      const k=i*(segments+1)*2+j*2+side;
      centres.set([p.x,p.y,p.z],k*3);
      tangents.set([b.x-a.x,b.y-a.y,b.z-a.z],k*3);
      tints.set([tint.r,tint.g,tint.b],k*3);
      meta.set([side?1:-1,t,resonanceRibbonWidth(strength,t,focused),(.6+.4*strength)*(focused?1:.62)],k*4);
     }
     if(j<segments){const k=i*(segments+1)*2+j*2,o=(i*segments+j)*6;indices.set([k,k+1,k+2,k+1,k+3,k+2],o);}
    }
   });
   g.setAttribute('position',new BufferAttribute(centres,3));g.setAttribute('ribbonTangent',new BufferAttribute(tangents,3));
   g.setAttribute('ribbonTint',new BufferAttribute(tints,3));g.setAttribute('ribbonMeta',new BufferAttribute(meta,4));g.setIndex(new BufferAttribute(indices,1));
   g.userData.ribbonCount=connections.length;
   return g;
  },[connections,dreamMap,fallbackColour,focused]);
  const material=useMemo(()=>new ShaderMaterial({uniforms:{uTime:{value:0},uAnimate:{value:0}},vertexShader:ribbonVertex,fragmentShader:ribbonFragment,side:DoubleSide,transparent:true,depthWrite:false,depthTest:true,blending:AdditiveBlending}),[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
  useFrame((_state,delta)=>{if(animate)age.current=advancePulseAge(age.current,delta);material.uniforms.uTime!.value=age.current;material.uniforms.uAnimate!.value=animate?1:0;});
  return <mesh name="resonance-ribbon-field" geometry={geometry} material={material} frustumCulled={false} raycast={()=>null} renderOrder={1}/>;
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

const ribbonVertex=`
 attribute vec3 ribbonTangent;
 attribute vec3 ribbonTint;
 attribute vec4 ribbonMeta;
 varying vec4 vMeta;
 varying vec3 vTint;
 void main(){
  vec4 centre=modelViewMatrix*vec4(position,1.0);
  vec3 tangent=mat3(modelViewMatrix)*ribbonTangent;
  vec2 n=vec2(-tangent.y,tangent.x);
  float length2=dot(n,n);
  n=length2>0.0000001?n*inversesqrt(length2):vec2(0.0,1.0);
  centre.xy+=n*ribbonMeta.x*ribbonMeta.z;
  gl_Position=projectionMatrix*centre;
  vMeta=ribbonMeta;vTint=ribbonTint;
 }
`;
const ribbonFragment=`
 varying vec4 vMeta;
 varying vec3 vTint;
 uniform float uTime;
 uniform float uAnimate;
 void main(){
  float x=abs(vMeta.x),t=vMeta.y;
  float soft=pow(max(0.0,1.0-x),2.0);
  float filament=exp(-x*x*54.0);
  float sideLobe=(x-.42)*7.0;
  float flank=exp(-sideLobe*sideLobe)*.09;
  float taper=smoothstep(0.0,.09,t)*smoothstep(0.0,.09,1.0-t);
  float phase=.5+.5*sin(t*22.0-uTime*2.0);
  float flow=mix(.86,.72+.28*phase,uAnimate);
  vec3 tint=mix(vTint,vec3(1.0),filament*.30);
  float alpha=(soft*.17+filament*.45+flank)*taper*vMeta.w*flow;
  gl_FragColor=vec4(tint,alpha);
  #include <colorspace_fragment>
 }
`;
