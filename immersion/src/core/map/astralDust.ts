import {hashString} from '../../utils/hash.js';
import type {OrbAppearance} from './orbAppearance.js';
// A small nonuniform wake, never a spherical ornament or permanent particle cloud.
// Positions are generated deterministically for a dream and only rendered on focus.
export function astralDust(id:string,a:OrbAppearance,quality:'high'|'balanced'|'battery'){
 const count=quality==='high'?64:quality==='balanced'?32:0;
 const random=(i:number,channel:number)=>hashString(id+':dust:'+i+':'+channel)/4294967296;
 return Array.from({length:count},(_,i)=>{
  const u=random(i,0),v=random(i,1),w=random(i,2),angle=u*Math.PI*2+a.phase;
  const r=.72+1.03*Math.pow(v,.75),height=(w-.5)*2.8;
  const bend=.23*Math.sin(height*2.4+a.phase);
  const x=Math.cos(angle)*r+bend,y=height,z=Math.sin(angle)*r*.78;
  return {x,y,z,weight:.22+.78*random(i,3),size:.52+.88*random(i,4)};
 });
}
