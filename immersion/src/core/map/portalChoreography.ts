import {orbAppearance,type OrbFamily} from './orbAppearance.js';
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
 return {...base,rotate:base.rotate+twist,spread,appearance,segments,echoScale:.92+appearance.spread*.18,echoOffset:Math.cos(appearance.phase)*18};
}
