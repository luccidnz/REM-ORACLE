import {orbAppearance} from './orbAppearance.js';
export const DENSE_THRESHOLD=36;
export const BATCH_SIZE=12;
// Only static opaque overview sculptures are batched. Translucent veils and
// the selected/echo animation path retain their original independent meshes.
export function denseUniversePlan<T extends {id:string}>(dreams:readonly T[],selected:string|null,quality:'high'|'balanced'|'battery'){
 if(selected||dreams.length<DENSE_THRESHOLD||quality==='high')return {individual:[...dreams],batches:[] as T[][]};
 const individual:T[]=[],batches:T[][]=[];
 for(const d of dreams){if(orbAppearance(d.id).family==='veil'){individual.push(d);continue;}let last=batches.at(-1);if(!last||last.length>=BATCH_SIZE){last=[];batches.push(last);}last.push(d);}
 return {individual,batches};
}
export type FaceRange={first:number;end:number;id:string};
export function batchFaceOwner(ranges:readonly FaceRange[],face:number|undefined){if(face===undefined||!Number.isInteger(face)||face<0)return null;return ranges.find(r=>face>=r.first&&face<r.end)?.id??null;}
