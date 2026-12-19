import {skyProjection} from './nebulaShaders';
import {useEffect,useMemo,useRef} from 'react';
import type {useFrame as frameHook} from '@react-three/fiber';
import {AdditiveBlending,Color,Points,ShaderMaterial,Vector2} from 'three';
import {createStarFieldGeometry} from './starFieldGeometry';
import {advanceSkyTime} from '@/core/map/nebulaProfile';

// A celestial background: most points remain at infinity; a stable minority
// is rendered at actual spatial depth for restrained orbit/zoom parallax.
// Both share a single point draw.
const starVertex=`
 attribute float starSize;
 attribute float starLayer;
 attribute vec3 color;
 uniform vec3 uTint;
 uniform float uHeight;
 uniform float uDepthGain;
 varying vec3 vColour;
 varying float vMagnitude;
 varying float vVisibility;
 void main(){
  vec3 direction=mat3(viewMatrix)*mat3(modelMatrix)*position;
  vec4 clip=projectionMatrix*vec4(direction,1.0);
  ${skyProjection}
  gl_Position=clip.xyww;
  vVisibility=1.0;
  // Distance along the ray, not camera-space Z, avoids oversized stars near
  // screen edges. Preserve the existing depth and magnitude distribution.
  gl_PointSize=clamp(.080*starSize*uHeight*1.9626105/max(1.0,length(direction)),1.4,5.6);
  // Real, bounded perspective depth in the same point batch. Near particles
  // are small and muted; they cannot become lookalike dream nodes.
  if(starLayer>.5&&uDepthGain>.0){
   vec4 local=modelViewMatrix*vec4(position,1.0);
   gl_Position=projectionMatrix*local;
   float distance=max(.01,-local.z);
   gl_PointSize=clamp(.034*starSize*uHeight*projectionMatrix[1][1]/distance,1.0,4.4);
   vVisibility=uDepthGain*.68*smoothstep(1.5,5.0,distance)*(1.0-smoothstep(70.0,145.0,distance));
  }
  vColour=color*uTint;
  vMagnitude=starSize;
 }`;
const starFragment=`
 varying vec3 vColour;
 varying float vMagnitude;
 varying float vVisibility;
 void main(){
  vec2 p=gl_PointCoord-vec2(.5);
  float r=length(p)*2.0;
  float core=1.0-smoothstep(.02,.64,r);
  float halo=(1.0-smoothstep(.18,1.0,r))*.28;
  float luminous=smoothstep(1.35,2.3,vMagnitude);
  float spike=(1.0-smoothstep(.025,.17,min(abs(p.x),abs(p.y))))*(1.0-smoothstep(.12,.52,max(abs(p.x),abs(p.y))));
  float alpha=(core+halo*luminous+spike*luminous*.22)*.84*vVisibility;
  gl_FragColor=vec4(mix(vColour,vec3(1.0),luminous*core*.16),alpha);
  #include <colorspace_fragment>
 }`;
export function bindStarField(useFrame:typeof frameHook){
 return function StarField({count=900,radius=48,reduceMotion=false,colour='#DCCEFF',anchor=[0,0,0],depthGain=1}:{count?:number;radius?:number;reduceMotion?:boolean;colour?:string;anchor?:[number,number,number];depthGain?:number}){
  const points=useRef<Points>(null),age=useRef(0);
  const bufferSize=useMemo(()=>new Vector2(),[]);
  const geometry=useMemo(()=>createStarFieldGeometry(count,radius),[count,radius]);
  const material=useMemo(()=>new ShaderMaterial({uniforms:{uTint:{value:new Color(colour)},uHeight:{value:1},uDepthGain:{value:depthGain}},vertexShader:starVertex,fragmentShader:starFragment,transparent:true,depthWrite:false,depthTest:true,blending:AdditiveBlending}),[colour]);
  useEffect(()=>{material.uniforms.uDepthGain!.value=depthGain;},[material,depthGain]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
  useFrame((state,delta)=>{
   age.current=advanceSkyTime(age.current,delta,reduceMotion);
   const h=state.gl.getDrawingBufferSize(bufferSize).y;
   material.uniforms.uHeight!.value=Number.isFinite(h)&&h>0?h:1;
   if(points.current){points.current.rotation.y=age.current*.004;points.current.rotation.x=Math.sin(age.current*.03)*.025;}
  });
  return <points name="celestial-star-field" ref={points} position={anchor} geometry={geometry} material={material} frustumCulled={false} renderOrder={-90} raycast={()=>null}/>;
 };
}
