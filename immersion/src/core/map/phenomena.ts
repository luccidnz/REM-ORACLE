// A phenomenon is an evidence-backed event in the currently visible dream scene.
// No random seeds, clock dependence, network access or writes to the dream vault.
export type PhenomenonKind='genesis'|'return'|'lucid'|'current';
type HistoryStop={id:string;date:string};
type CurrentHistory={label:string;stops:HistoryStop[]};
export type Phenomenon={history?:CurrentHistory;key:string;kind:PhenomenonKind;title:string;detail:string;ids:string[]};
type DreamEvidence={id:string;dreamDate:string;isLucid:boolean;analysis:{symbols:readonly {canonical:string;label:string}[];themes:readonly {label:string}[]}};
const DAY=86400000;
function day(value:string){
 const n=Date.parse(value);
 return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:null;
}
export const phenomenonColours:Record<PhenomenonKind,string>={genesis:'#73F5C4',return:'#F2B66A',lucid:'#BBA5FF',current:'#FF98C5'};
export function derivePhenomena(dreams:readonly DreamEvidence[]):Phenomenon[]{
 const sorted=[...new Map(dreams.map(d=>[d.id,d])).values()].filter(d=>day(d.dreamDate)!==null)
  .sort((a,b)=>day(a.dreamDate)!-day(b.dreamDate)!||a.id.localeCompare(b.id));
 const motifs=new Map<string,{label:string;prior:DreamEvidence;stops:HistoryStop[];latestGap:number}>();
 const events=new Map<string,Phenomenon>();
 const add=(kind:PhenomenonKind,ids:string[],label:string,detail:string,history?:CurrentHistory)=>{
  const key=JSON.stringify([kind,...ids]);
  if(!events.has(key))events.set(key,{key,kind,title:label,detail,ids,...(history?{history}:{})});
 };
 const lucid:DreamEvidence[]=[];
 for(const d of sorted){
  const terms=new Map([...d.analysis.symbols.map(s=>['symbol:'+s.canonical.trim().toLowerCase(),s.label.trim()] as const),
   ...d.analysis.themes.map(t=>['theme:'+t.label.trim().toLowerCase(),t.label.trim()] as const)]);
  for(const [key,label] of [...terms].sort(([a],[b])=>a.localeCompare(b))){
   if(!label||key.endsWith(':'))continue;
   const previous=motifs.get(key);
   const latestGap=previous?(day(d.dreamDate)!-day(previous.prior.dreamDate)!)/DAY:0;
   if(previous){
    const ids=[previous.prior.id,d.id],gap=latestGap;
    if(previous.stops.length===1)add('genesis',ids,'Motif genesis',label+' · first recurrence in this view');
    if(gap>=30)add('return',ids,'Temporal rift',label+' · '+gap+' days between appearances');
   }
   const stops=previous?.stops??[];
   stops.push({id:d.id,date:d.dreamDate});
   motifs.set(key,{label,prior:d,latestGap,stops});
  }
  if(d.isLucid){
   lucid.push(d);
   if(lucid.length%3===0)add('lucid',lucid.slice(-3).map(x=>x.id),'Lucid bloom','Three dreams marked lucid in this view');
  }
 }
 // Keep only the latest trio per motif. A long break already has a rift.
 for(const m of motifs.values()){
  if(m.stops.length>=3&&m.latestGap<30){
   add('current',m.stops.slice(-3).map(s=>s.id),'Dream current',m.label+' · latest 3 of '+m.stops.length+' dreams',{label:m.label,stops:m.stops});
  }
 }
 // A long-gap first recurrence is one rift, rather than two competing markers.
 for(const e of events.values())if(e.kind==='return')events.delete(JSON.stringify(['genesis',...e.ids]));
 const order=new Map(sorted.map((d,i)=>[d.id,i]));
 return [...events.values()].sort((a,b)=>(order.get(b.ids.at(-1)!)??0)-(order.get(a.ids.at(-1)!)??0)||a.key.localeCompare(b.key)).slice(0,12);
}
export function phenomenonStep(events:readonly Phenomenon[],key:string|null){
 if(!events.length)return null;
 const i=events.findIndex(e=>e.key===key);
 return events[(i+1)%events.length]??null;
}
export function evidenceStep(event:Phenomenon,selectedId:string|null){
 const stops=event.history?.stops;
 if(stops?.length)return stops[(stops.findIndex(s=>s.id===selectedId)+1)%stops.length]?.id??null;
 const i=event.ids.findIndex(id=>id===selectedId);
 return event.ids[(i+1)%event.ids.length]??null;
}

// A survey reveals at most one beacon per anchor, without pulling hidden dreams
// into view. Priority follows the already chronological event catalogue.
export function phenomenonBeacons(events:readonly Phenomenon[],limit=6){
 const seen=new Set<string>(),result:{event:Phenomenon;id:string}[]=[];
 const cap=Number.isFinite(limit)?Math.max(0,Math.min(6,Math.floor(limit))):6;
 for(const event of events){
  if(result.length>=cap)break;
  const id=event.ids.at(-1);if(!id||seen.has(id))continue;
  seen.add(id);result.push({event,id});
 }
 return result;
}
type Position={x:number;y:number;z:number};
type PlacedDream={id:string;position:Position};
export type PathVector=[number,number,number];
export type PhenomenonPath={from:string;to:string;points:[PathVector,PathVector,PathVector,PathVector]};
// Deterministic curved passages use only the current renderer's composed positions.
// Invalid, coincident, or missing endpoints never generate a fabricated passage.
export function phenomenonPaths(event:Phenomenon,dreams:readonly PlacedDream[]):PhenomenonPath[]{
 const byId=new Map(dreams.map(d=>[d.id,d.position]));
 const output:PhenomenonPath[]=[];
 let hash=0;for(const ch of event.key)hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;
 for(let i=1;i<Math.min(event.ids.length,3);i++){
  const from=event.ids[i-1]!,to=event.ids[i]!,a=byId.get(from),b=byId.get(to);
  if(!a||!b||from===to||![a.x,a.y,a.z,b.x,b.y,b.z].every(Number.isFinite))continue;
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,length=Math.hypot(dx,dy,dz);
  if(!Number.isFinite(length)||length<.001)continue;
  // Choose a nonparallel axis then make a perpendicular bow, stable under re-render.
  const x=Math.abs(dx/length)<.8?1:0,y=x===1?0:1;
  const cx=-dz*y,cy=dz*x,cz=dx*y-dy*x,n=Math.hypot(cx,cy,cz);
  const sign=((hash+i)%2)?1:-1,bend=Math.min(2.8,length*.26)*sign/n;
  const point=(t:number,offset:number):PathVector=>[a.x+dx*t+cx*bend*offset,a.y+dy*t+cy*bend*offset,a.z+dz*t+cz*bend*offset];
  output.push({from,to,points:[[a.x,a.y,a.z],point(.32,1),point(.68,event.kind==='return'?-.75:.85),[b.x,b.y,b.z]]});
 }
 return output;
}

// Fit the visible evidence and the bends of its passages. Face the widest
// horizontal span side-on so a deep route does not collapse into one dot.
export function passageSurvey(event:Phenomenon,dreams:readonly PlacedDream[]){
 if(event.ids.length<2||event.ids.length>3||new Set(event.ids).size!==event.ids.length)return null;
 const paths=phenomenonPaths(event,dreams);
 if(paths.length!==event.ids.length-1)return null;
 const points=paths.flatMap(p=>p.points.map(([x,y,z])=>({position:{x,y,z}})));
 if(points.some(p=>!Object.values(p.position).every(Number.isFinite)))return null;
 const anchors=[paths[0]!.points[0],...paths.map(p=>p.points[3])];
 let yaw=0,widest=0;
 for(const a of anchors)for(const b of anchors){
  const dx=b[0]-a[0],dz=b[2]-a[2],span=Math.hypot(dx,dz);
  if(span>widest){widest=span;yaw=Math.atan2(-dz,dx);}
 }
 return {points,yaw};
}

export function passageDestination(path:Pick<PhenomenonPath,'from'|'to'>,selected:string|null){
 return selected===path.to?path.from:path.to;
}

// Rebuild the visible trio from the selected dream, never a saved array index.
// The event key stays fixed so moving through time keeps the camera in Route.
export function currentView(event:Phenomenon|undefined,selected:string|null){
 if(event?.kind!=='current'||!event.history)return null;
 const {label,stops}=event.history;
 const i=stops.findIndex(s=>s.id===selected);
 if(i<0||stops.length<3)return null;
 const start=Math.min(Math.max(0,i-1),stops.length-3);
 const ids=stops.slice(start,start+3).map(s=>s.id);
 const here=stops[i]!,prior=stops[i-1];
 const gap=prior?(day(here.date)!-day(prior.date)!)/DAY:null;
 const [year,month,date]=here.date.split('-');
 const shortDate=Number(date)+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(month)-1]+' '+year;
 const elapsed=gap===null?'First appearance':gap===0?'Same day':gap===1?'1 day later':gap+' days later';
 return {event:{...event,ids},label,progress:(i+1)+' of '+stops.length,shortDate,elapsed,
  earlier:prior?.id,later:stops[i+1]?.id};
}

// Replay shares a monotonic clock with the 3D tracer. Never loop at the end.
export const currentBeatMs=4800;
export function replayLeg(event:Phenomenon|undefined,selected:string|null,restart=false){
 if(event?.kind!=='current'||!event.history||!selected)return null;
 const stops=event.history.stops;
 const index=stops.findIndex(s=>s.id===selected);
 if(index<0||stops.length<3)return null;
 const start=restart&&index===stops.length-1?0:index;
 const from=stops[start]?.id,to=stops[start+1]?.id;
 return from&&to&&from!==to?{from,to}:null;
}
export function replayFraction(elapsed:number){
 const t=Number.isFinite(elapsed)?Math.min(1,Math.max(0,(elapsed/currentBeatMs-.14)/.8)):0;
 return t*t*(3-2*t);
}
