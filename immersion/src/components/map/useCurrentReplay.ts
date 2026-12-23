import {useCallback,useEffect,useRef,useState} from 'react';
import {AppState} from 'react-native';
import {currentBeatMs,replayLeg,type Phenomenon} from '@/core/map/phenomena';

type Beat={key:string;from:string;to:string;started:number};
export function useCurrentReplay(event:Phenomenon|undefined,selected:string|null,enabled:boolean,move:(id:string)=>void){
 const [beat,setBeat]=useState<Beat|null>(null);
 const generation=useRef(0);
 const moveRef=useRef(move);
 useEffect(()=>{moveRef.current=move;},[move]);
 const stop=useCallback(()=>{generation.current++;setBeat(null);},[]);
 const key=event?.key;
 const next=replayLeg(event,selected);
 const live=beat&&enabled&&key===beat.key&&selected===beat.from&&next?.to===beat.to?beat:null;
 const start=()=>{
  const leg=replayLeg(event,selected,true);
  if(!leg||!key||!enabled)return;
  generation.current++;
  if(leg.from!==selected)move(leg.from);
  setBeat({...leg,key,started:performance.now()});
 };
 useEffect(()=>{
  if(!live){if(beat)stop();return;}
  const token=generation.current;
  const sub=AppState.addEventListener('change',state=>{if(state!=='active')stop();});
  const timer=setTimeout(()=>{
   if(token!==generation.current)return;
   if(AppState.currentState&&AppState.currentState!=='active'){stop();return;}
   const leg=replayLeg(event,live.to);
   moveRef.current(live.to);
   setBeat(leg?{...leg,key:live.key,started:performance.now()}:null);
  },Math.max(0,currentBeatMs-(performance.now()-live.started)));
  return ()=>{clearTimeout(timer);sub.remove();};
 },[beat,live,event,stop]);
 return {live,start,stop};
}
