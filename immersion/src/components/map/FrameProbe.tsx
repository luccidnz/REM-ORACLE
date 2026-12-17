import {useRef,useEffect} from 'react';
import {AppState} from 'react-native';
import type {useFrame as frameHook} from '@react-three/fiber';
import {summariseFrameIntervals,type FrameMetrics} from '@/core/map/frameMetrics';
export function bindFrameProbe(useFrame:typeof frameHook){
 return function FrameProbe({active,nodes,quality,scope,onSample}:{active:boolean;nodes:number;quality:string;scope:string;onSample:(m:FrameMetrics)=>void}){
  const batch=useRef<number[]>([]);
  const skipFirst=useRef(true);
  const elapsed=useRef(0);
  useEffect(()=>{
   const reset=()=>{batch.current=[];elapsed.current=0;skipFirst.current=true;};
   reset();
   // Browser suspension is not rendering load. Discard both the old batch
   // and the first resumed delta rather than treating time in a hidden tab
   // as an extremely slow GPU frame.
   const app=AppState.addEventListener('change',reset);
   if(typeof document!=='undefined')document.addEventListener('visibilitychange',reset);
   return()=>{app.remove();if(typeof document!=='undefined')document.removeEventListener('visibilitychange',reset);};
  },[active,nodes,quality,scope]);
  useFrame(({gl},delta)=>{
   if(!active||AppState.currentState==='background'||AppState.currentState==='inactive'||(typeof document!=='undefined'&&document.hidden))return;
   if(skipFirst.current){skipFirst.current=false;return;}
   if(!Number.isFinite(delta)||delta<=0)return;
   const samples=batch.current;
   samples.push(delta*1000);elapsed.current+=delta*1000;
   // Sample for a sustained interval (or bounded high-refresh buffer).
   if(elapsed.current<5000&&samples.length<1200)return;
   if(samples.length<8)return;
   const result=summariseFrameIntervals(samples);batch.current=[];elapsed.current=0;
   if(!result)return;
   const info=gl.info;
   onSample({...result,calls:info.render.calls,triangles:info.render.triangles,geometries:info.memory.geometries,textures:info.memory.textures,nodes,quality});
  });
  return null;
 };
}
