import {useEffect,useMemo} from 'react';
import type {useFrame as frameHook} from '@react-three/fiber';
import {AdditiveBlending,BufferAttribute,BufferGeometry,Color,ShaderMaterial,Vector2} from 'three';
import type {DreamRecord} from '@/core/models';
import {overviewDreamWakes} from '@/core/map/overviewDreamWakes';

const vertex=`
 attribute float aWeight;
 attribute float aSize;
 attribute float aPhase;
 attribute vec3 aTint;
 uniform float uHeight;
 uniform float uTime;
 varying vec3 vTint;
 varying float vWeight;
 void main(){
  vec3 p=position;
  // Spatial drift stays inside the existing sculpture envelope.
  p.x+=.045*sin(uTime*.24+aPhase);
  p.y+=.055*sin(uTime*.32+aPhase);
  p.z+=.035*cos(uTime*.21+aPhase);
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(.10*aSize*uHeight*projectionMatrix[1][1]/max(1.0,-mv.z),1.35,4.6);
  vTint=aTint;
  vWeight=(.30+.70*aWeight)*(.84+.16*cos(uTime*.37+aPhase));
 }`;
const fragment=`
 varying vec3 vTint;
 varying float vWeight;
 void main(){
  vec2 p=gl_PointCoord-.5;
  float radius=length(p)*2.0;
  float core=1.0-smoothstep(.07,.62,radius);
  float haze=(1.0-smoothstep(.25,1.0,radius))*.24;
  gl_FragColor=vec4(vTint,(core+haze)*vWeight*.71);
  #include <colorspace_fragment>
 }`;

export function bindDreamWakeField(useFrame:typeof frameHook){
 return function DreamWakeField({dreams,quality,reduceMotion,focused}:{dreams:readonly DreamRecord[];quality:'high'|'balanced'|'battery';reduceMotion:boolean;focused:boolean}){
  const data=useMemo(()=>overviewDreamWakes(dreams,quality,focused),[dreams,quality,focused]);
  const geometry=useMemo(()=>{
   const g=new BufferGeometry();
   g.setAttribute('position',new BufferAttribute(new Float32Array(data.flatMap(p=>[p.x,p.y,p.z])),3));
   g.setAttribute('aWeight',new BufferAttribute(new Float32Array(data.map(p=>p.weight)),1));
   g.setAttribute('aSize',new BufferAttribute(new Float32Array(data.map(p=>p.size)),1));
   g.setAttribute('aPhase',new BufferAttribute(new Float32Array(data.map(p=>p.phase)),1));
   g.setAttribute('aTint',new BufferAttribute(new Float32Array(data.flatMap(p=>{const c=new Color(p.colour);return [c.r,c.g,c.b];})),3));
   if(data.length)g.computeBoundingSphere();
   return g;
  },[data]);
  const size=useMemo(()=>new Vector2(),[]);
  const material=useMemo(()=>new ShaderMaterial({uniforms:{uHeight:{value:1},uTime:{value:0}},vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,depthTest:true,blending:AdditiveBlending}),[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useEffect(()=>()=>material.dispose(),[material]);
  useFrame(({gl,clock})=>{
   if(!data.length)return;
   material.uniforms.uHeight!.value=Math.max(1,gl.getDrawingBufferSize(size).y);
   material.uniforms.uTime!.value=reduceMotion?0:clock.elapsedTime;
  });
  if(!data.length)return null;
  return <points name="dream-wake-field" geometry={geometry} material={material} raycast={()=>null}/>;
 };
}
