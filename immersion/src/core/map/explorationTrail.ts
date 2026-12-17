export function appendTrail(trail:readonly string[],id:string,max=24):string[]{
 if(!id||trail[trail.length-1]===id)return trail as string[];
 return [...trail,id].slice(-Math.max(1,max));
}
export function previousTrailDream(trail:readonly string[],current:string|null,visible:ReadonlySet<string>):string|null{
 const end=current===trail[trail.length-1]?trail.length-2:trail.length-1;
 for(let i=end;i>=0;i--){const id=trail[i]!;if(id!==current&&visible.has(id))return id;}
 return null;
}
export function unseenNeighbour<T extends {id:string}>(ordered:readonly T[],trail:readonly string[],current:string|null,previous:string|null=null):T|undefined{
 const visited=new Set(trail);
 const candidates=ordered.filter(d=>d.id!==current);
 // Once direct neighbours have been visited, prefer a different route
 // rather than bouncing between two strongest echoes indefinitely.
 return candidates.find(d=>!visited.has(d.id))??candidates.find(d=>d.id!==previous)??candidates[0];
}

export function rememberVisit(visited:readonly string[],id:string):string[]{
 if(!id||visited.includes(id))return visited as string[];
 return [...visited,id];
}
export function unvisitedPool<T extends {id:string}>(dreams:readonly T[],visited:readonly string[]):readonly T[]{
 const known=new Set(visited),unseen=dreams.filter(d=>!known.has(d.id));
 return unseen.length?unseen:dreams;
}

export function journeyProgress(dreams:readonly {id:string}[],visited:readonly string[]){
 const ids=new Set(dreams.map(d=>d.id)),seen=new Set(visited);
 let explored=0;for(const id of ids)if(seen.has(id))explored++;
 return {total:ids.size,explored,remaining:ids.size-explored};
}

// A session-local navigation cursor, distinct from the set of explored dreams.
// Back/forward skips unavailable entries but retains them if the scope returns.
export type DreamTrail={entries:string[];cursor:number};
export function emptyDreamTrail():DreamTrail{return {entries:[],cursor:-1};}
export function recordDreamTrail(trail:DreamTrail,id:string,max=24):DreamTrail{
 if(!id||trail.entries[trail.cursor]===id)return trail;
 const limit=Number.isFinite(max)?Math.max(1,Math.floor(max)):24;
 const entries=[...trail.entries.slice(0,trail.cursor+1),id].slice(-limit);
 return {entries,cursor:entries.length-1};
}
export function trailDestination(trail:DreamTrail,direction:-1|1,visible:ReadonlySet<string>,current:string|null){
 for(let i=trail.cursor+direction;i>=0&&i<trail.entries.length;i+=direction){
  const id=trail.entries[i]!;
  if(id!==current&&visible.has(id))return {id,cursor:i};
 }
 return null;
}
export function pruneDreamTrail(trail:DreamTrail,existing:ReadonlySet<string>):DreamTrail{
 if(trail.entries.every(id=>existing.has(id)))return trail;
 const entries:string[]=[];
 let cursor=-1;
 for(let i=0;i<trail.entries.length;i++){
  const id=trail.entries[i]!;
  if(!existing.has(id))continue;
  entries.push(id);if(i<=trail.cursor)cursor=entries.length-1;
 }
 // If all earlier entries were deleted, keep the cursor before the first
 // remaining entry. Forward navigation can still reach surviving dreams.
 return {entries,cursor};
}
