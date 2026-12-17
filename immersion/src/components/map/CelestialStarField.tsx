import {useEffect,useMemo,useRef} from 'react';
import type {useFrame as frameHook} from '@react-three/fiber';
import {AdditiveBlending,Color,Points,ShaderMaterial,Vector2} from 'three';
import {createStarFieldGeometry} from './starFieldGeometry';
import {advanceSkyTime} from '@/core/map/nebulaProfile';

// A celestial background: camera rotation changes the visible sky, camera
// translation never moves stars into the dream field. One point draw.
const starVertex=`
 attribute float starSize;
 attribute vec3 color;
 uniform vec3 uTint;
 uniform float uHeight;
 varying vec3 vColour;
 varying float vMagnitude;
 void main(){
  vec3 direction=mat3(viewMatrix)*mat3(modelMatrix)*position;
  vec4 clip=projectionMatrix*vec4(direction,1.0);
  gl_Position=clip.xyww;
  // Distance along the ray, not camera-space Z, avoids oversized stars near
  // screen edges. Preserve the existing depth and magnitude distribution.
  gl_PointSize=clamp(.0475*starSize*uHeight*projectionMatrix[1][1]/max(1.0,length(direction)),1.0,5.0);
  vColour=color*uTint;
  vMagnitude=starSize;
 }`;
const starFragment=`
 varying vec3 vColour;
 varying float vMagnitude;
 void main(){
  vec2 p=gl_PointCoord-vec2(.5);
  float r=length(p)*2.0;
  float core=1.0-smoothstep(.02,.64,r);
  float halo=(1.0-smoothstep(.18,1.0,r))*.28;
  float luminous=smoothstep(1.35,2.3,vMagnitude);
  float alpha=(core+halo*luminous)*.72;
  gl_FragColor=vec4(mix(vColour,vec3(1.0),luminous*core*.16),alpha);
  #include <colorspace_fragment>
 }`;
export function bindStarField(useFrame:typeof frameHook){
 return function StarField({count=900,radius=48,reduceMotion=false,colour='#DCCEFF'}:{count?:number;radius?:number;reduceMotion?:boolean;colour?:string}){
  const points=useRef<Points>(null),age=useRef(0);
  const bufferSize=useMemo(()=>new Vector2(),[]);
  const geometry=useMemo(()=>createStarFieldGeometry(count,radius),[count,radius]);
  const material=useMemo(()=>new ShaderMaterial({uniforms:{uTint:{value:new Color(colour)},uHeight:{value:1}},vertexShader:starVertex,fragmentShader:starFragment,transparent:true,depthWrite:false,depthTest:true,blending:AdditiveBlending}),[colour]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
  useFrame((state,delta)=>{
   age.current=advanceSkyTime(age.current,delta,reduceMotion);
   const h=state.gl.getDrawingBufferSize(bufferSize).y;
   material.uniforms.uHeight!.value=Number.isFinite(h)&&h>0?h:1;
   if(points.current){points.current.rotation.y=age.current*.004;points.current.rotation.x=Math.sin(age.current*.03)*.025;}
  });
  return <points name="celestial-star-field" ref={points} geometry={geometry} material={material} frustumCulled={false} renderOrder={-90} raycast={()=>null}/>;
 };
}
