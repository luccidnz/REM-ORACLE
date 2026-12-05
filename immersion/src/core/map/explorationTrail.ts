export function appendTrail(trail:readonly string[],id:string,max=24):string[]{
 if(!id||trail[trail.length-1]===id)return trail as string[];
 return [...trail,id].slice(-Math.max(1,max));
}
export function previousTrailDream(trail:readonly string[],current:string|null,visible:ReadonlySet<string>):string|null{
 const end=current===trail[trail.length-1]?trail.length-2:trail.length-1;
 for(let i=end;i>=0;i--){const id=trail[i]!;if(id!==current&&visible.has(id))return id;}
 return null;
}
export function unseenNeighbour<T extends {id:string}>(ordered:readonly T[],trail:readonly string[],current:string|null):T|undefined{
 const visited=new Set(trail);
 const candidates=ordered.filter(d=>d.id!==current);
 return candidates.find(d=>!visited.has(d.id))??candidates[0];
}
