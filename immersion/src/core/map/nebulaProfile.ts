import {hashString} from '../../utils/hash.js';
// Stable directional field per atmosphere. No random state or stored preference.
export function nebulaProfile(themeKey:string){
 const n=hashString('nebula/'+themeKey)>>>0;
 const angle=(n&1023)/1024*Math.PI*2;
 return {cos:Math.cos(angle),sin:Math.sin(angle),fold:.75+((n>>>10)&255)/255*.5,offset:((n>>>18)&255)/255*2-1};
}
export function nebulaOctaveCount(octaves:number){return Number.isFinite(octaves)?Math.max(1,Math.min(4,Math.round(octaves))):1;}

// Each existing realm receives a distinct macrostructure, not a colour preset.
export function realmTopology(key:string):number{
 switch(key){case 'oracle':return 0;case 'abyss':case 'midnight':return 1;case 'aurora':case 'forest':return 2;case 'ocean':return 3;case 'ember':return 4;default:return (hashString('realm/'+key)>>>0)%5;}
}

// Accumulate only visible animation steps. Reduced motion freezes the current
// sky rather than snapping to another phase; suspended frames cannot leap.
export function advanceSkyTime(previous:number,delta:number,reduced:boolean){
 const time=Number.isFinite(previous)?Math.max(0,previous):0;
 return reduced?time:time+Math.max(0,Math.min(.1,Number.isFinite(delta)?delta:0));
}
