export type CameraCommand={kind:'in'|'out'|'reset'|'left'|'right';sequence:number};
type MapDream={id:string;isPinned:boolean;isFavourite:boolean;dreamDate:string;createdAt:string;clusterId:string};
function limit(value:unknown,fallback:number){return typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.floor(value)):fallback;}
function rank(a:MapDream,b:MapDream){return Number(b.isPinned)-Number(a.isPinned)||Number(b.isFavourite)-Number(a.isFavourite)||b.dreamDate.localeCompare(a.dreamDate)||b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id);}
// Selection changes membership only when the selected dream is outside the
// eligible slice. Existing membership and order otherwise stay stable.
export function selectMapDreams<T extends MapDream>(dreams:readonly T[],selected:string|null,nodeCap:unknown,clusterCap:unknown):T[]{
 const ranked=dreams.slice().sort(rank);
 const n=limit(nodeCap,ranked.length);
 let result=ranked.slice(0,n);
 const focus=ranked.find(d=>d.id===selected);
 if(focus&&n>0&&!result.some(d=>d.id===focus.id))result=[...result.slice(0,n-1),focus].sort(rank);
 const maxClusters=limit(clusterCap,result.length);
 if(maxClusters===0)return [];
 const permitted=new Set<string>();
 for(const d of result){if(permitted.size>=maxClusters)break;permitted.add(d.clusterId);}
 if(focus&&result.some(d=>d.id===focus.id)&&!permitted.has(focus.clusterId)){
   const last=[...permitted].at(-1);
   if(last!==undefined)permitted.delete(last);
   permitted.add(focus.clusterId);
 }
 return result.filter(d=>permitted.has(d.clusterId));
}
export function zoomDistance(distance:number,kind:'in'|'out',max=28){
 const upper=Number.isFinite(max)?Math.max(2.4,max):28;
 const value=Number.isFinite(distance)?distance:12;
 return Math.max(2.4,Math.min(upper,value*(kind==='in'?.78:1/.78)));
}

// Narrow portrait viewports need extra distance to frame the full signature.
export function focusDistanceForViewport(width:number,height:number,base=3.4){
 const aspect=Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0?width/height:1;
 const distance=Number.isFinite(base)&&base>0?base:3.4;
 return Math.max(distance,Math.min(distance*2.15,distance*.76/Math.max(.24,aspect)));
}

export function orbitYaw(yaw:number,kind:'left'|'right'){
 const current=Number.isFinite(yaw)?yaw:0;
 return Math.atan2(Math.sin(current+(kind==='left'?.42:-.42)),Math.cos(current+(kind==='left'?.42:-.42)));
}
