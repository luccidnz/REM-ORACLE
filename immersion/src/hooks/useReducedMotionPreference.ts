import { useEffect, useState } from 'react';
import { AccessibilityInfo,Platform } from 'react-native';
import { useSettingsStore } from '@/stores/useSettingsStore';

function webMotionQuery(){
 if(Platform.OS!=='web'||typeof window==='undefined'||typeof window.matchMedia!=='function')return null;
 return window.matchMedia('(prefers-reduced-motion: reduce)');
}
/** The vault preference can reduce motion further than the operating system. */
export function useReducedMotionPreference() {
 const local=useSettingsStore(settings=>settings.reduceMotion);
 const [system,setSystem]=useState(()=>webMotionQuery()?.matches??false);
 useEffect(()=>{
  let current=true,changed=false;
  const query=webMotionQuery();
  if(query){
   const update=()=>{if(current)setSystem(query.matches);};
   if(typeof query.addEventListener==='function')query.addEventListener('change',update);
   else query.addListener(update);
   update();
   return()=>{current=false;if(typeof query.removeEventListener==='function')query.removeEventListener('change',update);else query.removeListener(update);};
  }
  const listener=AccessibilityInfo.addEventListener('reduceMotionChanged',value=>{changed=true;if(current)setSystem(value);});
  void AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(current&&!changed)setSystem(value);}).catch(()=>undefined);
  return()=>{current=false;listener?.remove();};
 },[]);
 return local||system;
}
