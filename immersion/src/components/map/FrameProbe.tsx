import {useRef,useEffect} from 'react';
import type {useFrame as frameHook} from '@react-three/fiber';
import {summariseFrameIntervals,type FrameMetrics} from '@/core/map/frameMetrics';
export function bindFrameProbe(useFrame:typeof frameHook){
 return function FrameProbe({active,nodes,quality,onSample}:{active:boolean;nodes:number;quality:string;onSample:(m:FrameMetrics)=>void}){
  const batch=useRef<number[]>([]);
  const skipFirst=useRef(true);
  useEffect(()=>{batch.current=[];skipFirst.current=true;},[active,nodes,quality]);
  useFrame(({gl},delta)=>{
   if(!active)return;
   if(skipFirst.current){skipFirst.current=false;return;}
   if(!Number.isFinite(delta)||delta<=0)return;
   const samples=batch.current;
   samples.push(delta*1000);
   if(samples.length<24&&!(samples.length>=8&&samples.reduce((s,v)=>s+v,0)>=1200))return;
   const result=summariseFrameIntervals(samples);batch.current=[];
   if(!result)return;
   const info=gl.info;
   onSample({...result,calls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures,nodes,quality});
  });
  return null;
 };
}
