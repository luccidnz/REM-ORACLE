import { compileDreamQuery, type DreamSearchable } from './dreamSearch.js';
import {orbAppearance,orbFamilies} from './orbAppearance.js';
import {dateValue} from './riverOfTime.js';
export type AtlasLens = 'all' | 'kept' | 'lucid' | 'linked' | 'visited' | 'unvisited' | 'recurring';

type AtlasDream = DreamSearchable & {
  id: string; title: string; content: string; dreamDate: string;
  isPinned: boolean; isFavourite: boolean; isLucid: boolean;
  analysis: { summary: string; symbols: readonly {label: string}[]; themes: readonly {label: string}[] };
};
export type AtlasMotif={key:string;label:string;count:number};
// Read-only recurring imagery index. Counts distinct IDs, never raw mentions,
// and is limited to the already permitted map scene supplied by the caller.
export function atlasRecurringIndex(dreams:readonly Pick<DreamSearchable,'id'|'analysis'>[]){
 const byKey=new Map<string,{label:string;ids:Set<string>}>();
 const byId=new Map<string,AtlasMotif[]>();
 for(const dream of dreams){
  const add=(kind:string,raw:string,label:string)=>{
   const value=raw.trim().toLowerCase();if(!value||!label.trim())return;
   const key=kind+':'+value;
   const group=byKey.get(key)??{label:label.trim(),ids:new Set<string>()};
   group.ids.add(dream.id);byKey.set(key,group);
  };
  for(const symbol of dream.analysis.symbols)add('symbol',symbol.canonical??symbol.label,symbol.label);
  for(const theme of dream.analysis.themes)add('theme',theme.label,theme.label);
 }
 for(const [key,group] of byKey){
  if(group.ids.size<2)continue;
  const motif={key,label:group.label,count:group.ids.size};
  for(const id of group.ids){const list=byId.get(id)??[];list.push(motif);byId.set(id,list);}
 }
 for(const list of byId.values())list.sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
 return byId;
}

export function atlasRecurringChoices(index:ReadonlyMap<string,readonly AtlasMotif[]>){
 const unique=new Map<string,AtlasMotif>();
 for(const motifs of index.values())for(const motif of motifs)unique.set(motif.key,motif);
 return [...unique.values()].sort((a,b)=>b.count-a.count||a.key.localeCompare(b.key));
}

type AtlasEdge = { fromDreamId: string; toDreamId: string; score: number };

export function atlasLinkedScores(connections: readonly AtlasEdge[], selectedId: string | null) {
  const result = new Map<string, number>();
  if (!selectedId) return result;
  for (const edge of connections) {
    const other: string | null = edge.fromDreamId === selectedId ? edge.toDreamId : edge.toDreamId === selectedId ? edge.fromDreamId : null;
    if (other && other !== selectedId && Number.isFinite(edge.score)) result.set(other, Math.max(result.get(other) ?? 0, Math.max(0,Math.min(1,edge.score))));
  }
  return result;
}

export function filterAtlasDreams<T extends AtlasDream>(dreams: readonly T[], query: string, lens: AtlasLens, linked: ReadonlyMap<string, number>,visited:ReadonlySet<string>=new Set(),recurring?:ReadonlyMap<string,readonly AtlasMotif[]>,recurringKey:string|null=null): T[] {
  const matches=compileDreamQuery(query);
  const echoes=lens==='recurring'?(recurring??atlasRecurringIndex(dreams)):undefined;
  return dreams.filter(d=>{
    if (lens === 'kept' && !d.isPinned && !d.isFavourite) return false;
    if (lens === 'lucid' && !d.isLucid) return false;
    if (lens === 'linked' && !linked.has(d.id)) return false;
    if(lens==='visited'&&!visited.has(d.id))return false;
    if(lens==='unvisited'&&visited.has(d.id))return false;
    if(lens==='recurring'&&(!echoes?.has(d.id)||(recurringKey!==null&&!echoes.get(d.id)?.some(m=>m.key===recurringKey))))return false;
    return matches(d);
  }).sort((a,b) => (lens === 'linked' ? (linked.get(b.id) ?? 0)-(linked.get(a.id) ?? 0) : 0)
    || Number(b.isPinned)-Number(a.isPinned) || Number(b.isFavourite)-Number(a.isFavourite)
    || Number(dateValue(a.dreamDate)===null)-Number(dateValue(b.dreamDate)===null)
    || b.dreamDate.localeCompare(a.dreamDate) || a.id.localeCompare(b.id));
}

export function rediscoverDream<T extends {id: string}>(dreams: readonly T[], selectedId: string | null, random = Math.random): T | undefined {
  if (!dreams.length) return undefined;
  const alternatives = dreams.filter(d => d.id !== selectedId);
  const pool = alternatives.length ? alternatives : dreams;
  const value = random();
  const index = Number.isFinite(value) ? Math.min(pool.length-1,Math.max(0,Math.floor(value*pool.length))) : 0;
  return pool[index];
}

// A local, session-only rediscovery cycle. Respect the current filtered pool;
// only recycle it after every candidate has been offered once.
export function rediscoverCycle<T extends {id:string}>(dreams:readonly T[],history:readonly string[],lastId:string|null,random=Math.random){
 const unique=[...new Map(dreams.map(d=>[d.id,d])).values()];
 if(!unique.length)return {dream:undefined,history:[...history]};
 const seen=new Set(history);
 const fresh=unique.filter(d=>!seen.has(d.id)&&d.id!==lastId);
 const unseen=unique.filter(d=>!seen.has(d.id));
 const exhausted=!unseen.length;
 const pool=fresh.length?fresh:unseen.length?unseen:unique;
 const dream=rediscoverDream(pool,lastId,random);
 if(!dream)return {dream,history:[...history]};
 const scope=new Set(unique.map(d=>d.id));
 const retained=exhausted?history.filter(id=>!scope.has(id)):history;
 return {dream,history:[...new Set([...retained,dream.id])]};
}

// Keep journey progress distinct from rediscovery rotation. Prefer dreams
// not yet visited, then cycle through the current allowed search/map scope.
// Never repeat the focused dream when another eligible candidate exists.
export function rediscoverJourney<T extends {id:string}>(dreams:readonly T[],visited:readonly string[],history:readonly string[],current:string|null,random=Math.random){
 const unique=[...new Map(dreams.map(d=>[d.id,d])).values()];
 const alternatives=unique.filter(d=>d.id!==current);
 const eligible=alternatives.length?alternatives:unique;
 const seen=new Set(visited);
 const prior=current&&unique.some(d=>d.id===current)?[...new Set([...history,current])]:history;
 const unseen=eligible.filter(d=>!seen.has(d.id));
 if(unseen.length){
  const dream=rediscoverDream(unseen,current,random);
  return {dream,history:dream?[...new Set([...prior,dream.id])]:[...prior]};
 }
 // Include the current dream in the cycle's scope, so its history is
 // recycled alongside the other candidates, not permanently excluded.
 return rediscoverCycle(unique,prior,current,random);
}

// Visual arrangement only: preserve the supplied filter scope, retain each
// record once, and keep existing Atlas rank within the same form/colour.
export function atlasSignatureOrder<T extends {id:string}>(dreams:readonly T[]):T[]{
 const unique=[...new Map(dreams.map(d=>[d.id,d])).values()];
 return unique.map((dream,index)=>{
  const a=orbAppearance(dream.id);
  return {dream,index,form:orbFamilies.indexOf(a.family),hue:a.paletteIndex};
 }).sort((a,b)=>a.form-b.form||a.hue-b.hue||a.index-b.index).map(x=>x.dream);
}
