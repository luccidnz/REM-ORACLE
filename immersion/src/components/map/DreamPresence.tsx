import {useEffect,useMemo,useRef} from 'react';
import type {useFrame as frameHook} from '@react-three/fiber';
import {AdditiveBlending,BufferGeometry,Float32BufferAttribute,Color,Points,ShaderMaterial} from 'three';
import {orbAppearance} from '@/core/map/orbAppearance';
import {astralDust} from '@/core/map/astralDust';
const vertex=`
 attribute float weight;
 attribute float pointSize;
 uniform float uTime;
 varying float vWeight;
 void main(){
  vec3 p=position;
  p.y+=.06*sin(uTime*.45+position.x*3.0);
  p.x+=.04*sin(uTime*.31+position.z*4.0);
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(pointSize*17.0/max(1.0,-mv.z),1.0,5.0);
  vWeight=weight*(.74+.26*sin(uTime*.5+position.y*4.0));
 }`;
const fragment=`
 uniform vec3 uTint;
 uniform vec3 uAccent;
 varying float vWeight;
 void main(){
  float r=length(gl_PointCoord-vec2(.5));
  float alpha=(1.0-smoothstep(.06,.5,r))*vWeight*.48;
  vec3 tint=mix(uTint,uAccent,smoothstep(.58,1.0,vWeight)*.55);
  gl_FragColor=vec4(tint,alpha);
  #include <colorspace_fragment>
 }`;
export function bindDreamPresence(useFrame:typeof frameHook){
 return function DreamPresence({dreamId,quality,reduceMotion}:{dreamId:string;quality:'high'|'balanced';reduceMotion:boolean}){
  const ref=useRef<Points>(null);
  const shape=useMemo(()=>orbAppearance(dreamId),[dreamId]);
  const geometry=useMemo(()=>{const g=new BufferGeometry(),dust=astralDust(dreamId,shape,quality);g.setAttribute('position',new Float32BufferAttribute(dust.flatMap(p=>[p.x,p.y,p.z]),3));g.setAttribute('weight',new Float32BufferAttribute(dust.map(p=>p.weight),1));g.setAttribute('pointSize',new Float32BufferAttribute(dust.map(p=>p.size),1));g.computeBoundingSphere();return g;},[dreamId,shape,quality]);
  const material=useMemo(()=>new ShaderMaterial({uniforms:{uTime:{value:0},uTint:{value:new Color(shape.glow)},uAccent:{value:new Color(shape.accent)}},vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,blending:AdditiveBlending}),[shape]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useEffect(()=>()=>material.dispose(),[material]);
  useFrame(({clock})=>{material.uniforms.uTime!.value=reduceMotion?0:clock.elapsedTime;if(ref.current)ref.current.rotation.y=reduceMotion?0:clock.elapsedTime*.035;});
  return <points ref={ref} geometry={geometry} material={material} raycast={()=>null}/>;
 };
}
