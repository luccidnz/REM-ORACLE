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
  // Five local wakes, each tied to the family silhouette instead of a
  // common spherical halo. Preserve the particle count and camera envelope.
  let x=Math.cos(angle)*r+bend,y=height,z=Math.sin(angle)*r*.78;
  switch(a.family){
   case 'veil': {
    const fold=2*Math.PI*(i%3)/3+a.phase+.55*Math.sin(height*2.1);
    const width=(u-.5)*2.6;
    x=Math.cos(fold)*width+bend;z=Math.sin(fold)*width*.85;break;
   }
   case 'helix': {
    const strand=height*3.5+a.phase+2*Math.PI*(i%3)/3+(u-.5)*.55;
    const radius=.60+.55*v;
    x=Math.cos(strand)*radius+bend;z=Math.sin(strand)*radius*.85;break;
   }
   case 'calyx': {
    const facet=Math.floor(u*6)*Math.PI/3+a.phase+(v-.5)*.22;
    const radius=.55+1.02*v;
    x=Math.cos(facet)*radius;y=height*.85;z=Math.sin(facet)*radius*.82;break;
   }
   case 'rift': {
    const fragment=Math.floor(u*5)*2*Math.PI/5+a.phase+(v-.5)*.48;
    const radius=.80+.75*v;
    x=Math.cos(fragment)*radius;y=height*.65+.25*Math.sin(fragment*2);z=Math.sin(fragment)*radius*.83;break;
   }
   case 'drift': {
    const flow=a.phase+(i%5)*2*Math.PI/5+u*2.6;
    const radius=.30+1.3*u;
    x=Math.cos(flow)*radius+.16*Math.sin(height);y=height*.84+.19*Math.sin(flow*2);z=Math.sin(flow)*radius*.80;break;
   }
  }
  return {x,y,z,weight:.22+.78*random(i,3),size:.52+.88*random(i,4)};
 });
}
