import {orbAppearance} from './orbAppearance.js';
export const DENSE_THRESHOLD=36;
export const BATCH_SIZE=12;
// Batch only static opaque sculptures. Preserve individual rendering for
// translucent veils, the selected sculpture and all resonating neighbours.
export function denseUniversePlan<T extends {id:string}>(dreams:readonly T[],selected:string|null,quality:'high'|'balanced'|'battery',resonance:ReadonlyMap<string,number>=new Map()){
 if(dreams.length<DENSE_THRESHOLD||quality==='high')return {individual:[...dreams],batches:[] as T[][],batchKeys:[] as number[]};
 const individual:T[]=[],buckets:T[][]=[];
 let opaqueIndex=0;
 for(const d of dreams){
  if(orbAppearance(d.id).family==='veil'){individual.push(d);continue;}
  const bucket=Math.floor(opaqueIndex++/BATCH_SIZE);
  if(d.id===selected||(resonance.get(d.id)??0)>0){individual.push(d);continue;}
  (buckets[bucket]??=[]).push(d);
 }
 // Fixed partitions: focusing a sculpture never shifts every subsequent batch.
 const batches:T[][]=[],batchKeys:number[]=[];
 buckets.forEach((b,i)=>{if(b.length){batches.push(b);batchKeys.push(i);}});
 return {individual,batches,batchKeys};
}
export type FaceRange={first:number;end:number;id:string};
export function batchFaceOwner(ranges:readonly FaceRange[],face:number|null|undefined){if(face==null||!Number.isInteger(face)||face<0)return null;return ranges.find(r=>face>=r.first&&face<r.end)?.id??null;}

// The exact inputs used to bake static geometry. Unchanged batches must not
// rebuild just because another dream becomes selected or a new array arrives.
type GeometryDream={id:string;position:{x:number;y:number;z:number};analysis:{emotionalIntensity:number};isLucid:boolean;isPinned:boolean;isFavourite:boolean};
export function denseGeometryKey(dreams:readonly GeometryDream[]){
 return JSON.stringify(dreams.map(d=>[d.id,d.position.x,d.position.y,d.position.z,d.analysis.emotionalIntensity,d.isLucid,d.isPinned,d.isFavourite]));
}
