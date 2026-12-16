import {orbAppearance,type OrbFamily} from './orbAppearance.js';
import {astralDust} from './astralDust.js';
import {astralLines} from './astralGeometry.js';
const choreography:Record<OrbFamily,{label:string;scale:number;rotate:number;spread:number;duration:number}>={
 veil:{label:'Unfolding the veil',scale:2.8,rotate:-18,spread:1.28,duration:1120},
 helix:{label:'Unwinding the helix',scale:2.35,rotate:88,spread:.92,duration:1150},
 calyx:{label:'Opening the calyx',scale:2.65,rotate:9,spread:1.35,duration:1200},
 rift:{label:'Crossing the rift',scale:3.05,rotate:-28,spread:1.52,duration:1080},
 drift:{label:'Following the drift',scale:2.5,rotate:28,spread:1.12,duration:1170},
};
export function portalChoreography(id:string){
 const appearance=orbAppearance(id);
 const segments=astralLines(appearance,100);
 const base=choreography[appearance.family];
 // The ID supplies a restrained individual trajectory within its family.
 const twist=Math.sin(appearance.phase)*12,spread=base.spread*(.96+.08*(appearance.stretch-.86)/.34);
 // A bounded wake derived from the same family particles used on the map.
 const wake=astralDust(id,appearance,'balanced').slice(0,20).map(p=>({x:p.x/4.8,y:-p.y/4.8,size:p.size,weight:p.weight}));
 return {...base,rotate:base.rotate+twist,spread,appearance,segments,wake,echoScale:.92+appearance.spread*.18,echoOffset:Math.cos(appearance.phase)*18};
}

// Treat an inactive app or hidden document as a cancelled portal, not a
// deferred navigation. Unknown startup state does not by itself block entry.
export function portalCanEnter(appState:string|null|undefined,hidden:boolean){
 return !hidden&&appState!=='background'&&appState!=='inactive';
}
