import {hashString} from '../../utils/hash.js';
// Stable directional field per atmosphere. No random state or stored preference.
export function nebulaProfile(themeKey:string){
 const n=hashString('nebula/'+themeKey)>>>0;
 const angle=(n&1023)/1024*Math.PI*2;
 return {cos:Math.cos(angle),sin:Math.sin(angle),fold:.75+((n>>>10)&255)/255*.5,offset:((n>>>18)&255)/255*2-1};
}
export function nebulaOctaveCount(octaves:number){return Number.isFinite(octaves)?Math.max(1,Math.min(4,Math.round(octaves))):1;}
