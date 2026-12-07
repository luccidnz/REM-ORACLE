import {useCallback,useEffect,useRef,useState} from 'react';
import {DEFAULT_UNIVERSE,parseUniversePreferences,type UniversePreferences} from '@/core/map/universePreferences';
import {loadUniverse,saveUniverse} from './universeStorage';
export function useUniversePreferences(){
  const [value,setValue]=useState<UniversePreferences>(DEFAULT_UNIVERSE);
  const [ready,setReady]=useState(false);
  const [error,setError]=useState(false);
  const current=useRef(value);
  const mounted=useRef(false);
  const hydrated=useRef(false);
  const writes=useRef<Promise<void>>(Promise.resolve());
  useEffect(()=>{
    let alive=true;mounted.current=true;hydrated.current=false;
    void loadUniverse().then(raw=>{if(alive){current.current=parseUniversePreferences(raw);setValue(current.current);}}).catch(()=>{if(alive)setError(true);}).finally(()=>{if(alive){hydrated.current=true;setReady(true);}});
    return()=>{alive=false;mounted.current=false;};
  },[]);
  const update=useCallback((patch:Partial<UniversePreferences>)=>{
    if(!mounted.current||!hydrated.current)return;
    const next=parseUniversePreferences(JSON.stringify({...current.current,...patch}));current.current=next;setValue(next);
    writes.current=writes.current.catch(()=>undefined).then(()=>saveUniverse(JSON.stringify(next))).then(()=>{if(mounted.current)setError(false);}).catch(()=>{if(mounted.current)setError(true);});
  },[]);
  return {value,ready,error,update};
}
