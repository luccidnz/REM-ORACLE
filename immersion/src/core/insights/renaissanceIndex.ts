import type { DreamRecord } from '../models.js';
import { explicitFeelingCues, type FeelingCue } from '../analysis/dreamNarrative.js';
import { readingPresentation } from '../analysis/readingPresentation.js';

// Memory-only, scoped by the caller's already-entitled records. The saved
// vault, map position, graph and analysis objects are never written.
const refreshBudget = 128;
type Cached = { content:string; title:string; createdAt:string; isLucid:boolean; saved:DreamRecord['analysis']; record:DreamRecord; refreshed:boolean; failed:boolean };
const cache = new WeakMap<DreamRecord,Cached>();
function eligible(d:DreamRecord){
 return d.analysis.source==='local-oracle-v1' && /^local-oracle-1\.(?:[01](?:\.\d+)?|2\.[0-8])$/.test(d.analysis.engineVersion??'');
}
export function observatoryIndex(records:readonly DreamRecord[]){
 let refreshed=0, deferred=0, failed=0, attempts=0;
 const dreams=records.map(d=>{
  if(!eligible(d))return d;
  const prior=cache.get(d);
  if(prior && prior.content===d.content && prior.title===d.title && prior.createdAt===d.createdAt && prior.isLucid===d.isLucid && prior.saved===d.analysis){
   if(prior.refreshed)refreshed++;else if(prior.failed)failed++;
   return prior.record;
  }
  if(attempts>=refreshBudget){deferred++;return d;}
  attempts++;
  let record=d, didRefresh=false, error=false;
  try{const p=readingPresentation(d);if(p.recomputed){record={...d,analysis:p.analysis};didRefresh=true;}else error=true;}
  catch{error=true;}
  if(didRefresh)refreshed++;else if(error)failed++;
  cache.set(d,{content:d.content,title:d.title,createdAt:d.createdAt,isLucid:d.isLucid,saved:d.analysis,record,refreshed:didRefresh,failed:error});
  return record;
 });
 return {dreams,refreshed,deferred,failed};
}

export const feelingPhases=['dream','waking','unspecified'] as const;
export type FeelingPhase=typeof feelingPhases[number];
type FeelingEntry={id:string;title:string;dreamDate:string;content:string};
type FeelingRecord={id:string;title:string;date:string;feelings:Record<FeelingPhase,string[]>};
type FeelingRow={feeling:string;ids:string[]};
// Cache wording cues separately so a changed analysis does not alter reported feelings.
const cueCache=new WeakMap<FeelingEntry,{content:string;cues:FeelingCue[]}>();
function cuesFor(d:FeelingEntry){
 const saved=cueCache.get(d);
 if(saved?.content===d.content)return saved.cues;
 const cues=explicitFeelingCues(d.content);
 cueCache.set(d,{content:d.content,cues});return cues;
}
export function feelingObservatory(dreams:readonly FeelingEntry[]){
 const unique=[...new Map(dreams.map(d=>[d.id,d])).values()];
 const rows:FeelingRecord[]=[];
 const counts:Record<FeelingPhase,Map<string,string[]>>={dream:new Map(),waking:new Map(),unspecified:new Map()};
 for(const d of unique){
  const feelings:FeelingRecord['feelings']={dream:[],waking:[],unspecified:[]};
  for(const cue of cuesFor(d)){const bucket=feelings[cue.phase];if(!bucket.includes(cue.feeling))bucket.push(cue.feeling);}
  if(!feelingPhases.some(p=>feelings[p].length))continue;
  rows.push({id:d.id,title:d.title,date:d.dreamDate,feelings});
  for(const phase of feelingPhases)for(const feeling of feelings[phase]){
   const ids=counts[phase].get(feeling)??[];ids.push(d.id);counts[phase].set(feeling,ids);
  }
 }
 const phases=feelingPhases.map(phase=>{
  const feelings:FeelingRow[]=[...counts[phase]].map(([feeling,ids])=>({feeling,ids})).sort((a,b)=>b.ids.length-a.ids.length||a.feeling.localeCompare(b.feeling));
  return {phase,count:rows.filter(r=>r.feelings[phase].length).length,feelings};
 });
 const paired=rows.filter(r=>r.feelings.dream.length&&r.feelings.waking.length);
 return {total:unique.length,reported:rows.length,rows,phases,paired};
}
