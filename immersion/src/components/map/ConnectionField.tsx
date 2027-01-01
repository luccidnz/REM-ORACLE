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
  walkTarget?:string|null;
  selectedId?: string|null;
  waves?:boolean;
  quality?:'high'|'balanced'|'battery';
}

export function bindDreamConnections(useFrame:typeof frameHook){
 function DreamConnections({ dreams, connections, reduceMotion, colour = '#9A83FF', maxAnimatedPulses = 14,selectedId=null,walkTarget=null,waves=true,quality='balanced' }: Props) {
  const lines = useRef<LineSegments>(null);
  const dreamMap = useMemo(() => new Map(dreams.map((dream) => [dream.id, dream])), [dreams]);
  const visible = useMemo(() => connections.filter((connection) => dreamMap.has(connection.fromDreamId) && dreamMap.has(connection.toDreamId)), [connections, dreamMap]);
  const focused=useMemo(()=>selectedId?visible.filter(c=>c.fromDreamId===selectedId||c.toDreamId===selectedId).sort((a,b)=>b.score-a.score):[],[visible,selectedId]);
  const guide=useMemo(()=>walkTarget?focused.filter(c=>c.fromDreamId===walkTarget||c.toDreamId===walkTarget).slice(0,1):[],[walkTarget,focused]);
  const pulses=useMemo(()=>{const budget=Number.isFinite(maxAnimatedPulses)?Math.max(0,Math.floor(maxAnimatedPulses)):0;if(guide.length&&quality!=='battery'&&budget&&waves&&!reduceMotion)return guide;
    return waves&&!reduceMotion?(selectedId?focused:visible).slice(0,selectedId?budget:Math.min(3,budget)):[];},[guide,quality,waves,reduceMotion,selectedId,focused,visible,maxAnimatedPulses]);
  const ribbons=useMemo(()=>resonanceRibbonPlan(visible,selectedId,quality,dreams.length),[visible,selectedId,quality,dreams.length]);
  const geometry = useMemo(() => {
    const positions = new Float32Array(visible.length * ARC_SEGMENTS * 6);
    const colours = new Float32Array(visible.length * ARC_SEGMENTS * 6);
    visible.forEach((connection, index) => {
      const a = dreamMap.get(connection.fromDreamId)!;
      const b = dreamMap.get(connection.toDreamId)!;
      const semantic = new Color(connection.reasons.length ? connectionColourForReasons(connection.reasons) : colour);
      const emphasis=guide[0]===connection?2.2:threadEmphasis(connection.score,Boolean(selectedId),connection.fromDreamId===selectedId||connection.toDreamId===selectedId)*overviewThreadGain(dreams.length,visible.length,Boolean(selectedId));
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
  }, [guide,visible, dreamMap, colour,selectedId,dreams.length]);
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
      {pulses.length?<EnergyPulses guided={pulses===guide} connections={pulses} dreamMap={dreamMap} fallbackColour={colour} sourceId={selectedId}/>:null}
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
  const material=useMemo(()=>new ShaderMaterial({uniforms:{uTime:{value:0},uAnimate:{value:0},uHeight:{value:1}},vertexShader:ribbonVertex,fragmentShader:ribbonFragment,side:DoubleSide,transparent:true,depthWrite:false,depthTest:true,blending:AdditiveBlending}),[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
  const viewport=useMemo(()=>new Vector2(),[]);
  useFrame((state,delta)=>{
   if(animate)age.current=advancePulseAge(age.current,delta);
   material.uniforms.uTime!.value=age.current;
   material.uniforms.uAnimate!.value=animate?1:0;
   material.uniforms.uHeight!.value=Math.max(1,state.gl.getDrawingBufferSize(viewport).y);
  });
  return <mesh name="resonance-ribbon-field" geometry={geometry} material={material} frustumCulled={false} raycast={()=>null} renderOrder={1}/>;
 }

 // One draw call for all animated pulses. World-space radius and perspective
 // determine sprite diameter; no additional textures or per-pulse materials.
 function EnergyPulses({connections,dreamMap,fallbackColour,sourceId,guided}:{guided:boolean;connections:DreamConnection[];dreamMap:Map<string,DreamRecord>;fallbackColour:string;sourceId:string|null}){
  const age=useRef(0);
  useEffect(()=>{age.current=0;},[sourceId,guided]);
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
    const progress=Math.min(1,age.current/1.15);
    const t=guided?(p.reverse?1-progress:progress):resonancePulseProgress(p.score,p.index,Boolean(sourceId),p.reverse,age.current,state.clock.elapsedTime);
    const point=p.curve(t);positions.setXYZ(i,point.x,point.y,point.z);radii.setX(i,(guided?1.7:1)*resonancePulseRadius(Boolean(sourceId),t));opacity.setX(i,resonancePulseOpacity(t));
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
 uniform float uHeight;
 varying vec4 vMeta;
 varying vec3 vTint;
 void main(){
  vec4 centre=modelViewMatrix*vec4(position,1.0);
  vec3 tangent=mat3(modelViewMatrix)*ribbonTangent;
  vec2 n=vec2(-tangent.y,tangent.x);
  float length2=dot(n,n);
  n=length2>0.0000001?n*inversesqrt(length2):vec2(0.0,1.0);
  // A thin screen-space core stays visible on small displays; cap the
  // closest strands so they never become opaque walls during a dive.
  float unitsPerPixel=2.0*max(.08,-centre.z)/max(.001,uHeight*projectionMatrix[1][1]);
  float halfWidth=clamp(1.34*ribbonMeta.z/unitsPerPixel,2.25,10.0);
  centre.xy+=n*ribbonMeta.x*halfWidth*unitsPerPixel;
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
  float taper=smoothstep(.0,.10,t)*smoothstep(.0,.10,1.-t);
  float core=exp(-x*x*42.);
  float mist=(1.-x)*(1.-x);
  float offset=dot(vTint,vec3(3.1,5.7,1.9));
  float crest=.5+.5*cos(t*14.-uTime*1.36+offset);
  float surge=uAnimate*crest*crest*crest*crest;
  float split=x-.29-.13*sin(18.*t+offset-uAnimate*uTime*.62);
  float strand=exp(-split*split*88.);
  vec3 tint=mix(vTint,vec3(.85,1.,.98),core*(.25+.42*surge));
  float alpha=(mist*.23+core*.56+strand*.16)*taper*vMeta.w*(.78+.58*surge);
  gl_FragColor=vec4(tint,min(.92,alpha));
  #include <colorspace_fragment>
 }
`;
