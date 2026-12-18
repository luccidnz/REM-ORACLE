import { dateValue,compareCalendarDays } from './riverOfTime.js';
import { hashString } from '../../utils/hash.js';

type Motif = { key: string; label: string };
type DreamLike = {
  id: string; title: string; dreamDate: string; createdAt?:string; isLucid: boolean;
  position: {x:number;y:number;z:number};
  analysis: {symbols: readonly {canonical:string;label:string}[]; themes: readonly {label:string}[]; dominantMood:string};
};
type EdgeLike = {fromDreamId:string;toDreamId:string;score:number};

export function motifs(dream: DreamLike): Motif[] {
  const values = [
    ...dream.analysis.symbols.map(s=>({key:'symbol:'+s.canonical,label:s.label})),
    ...dream.analysis.themes.map(t=>({key:'theme:'+t.label.trim().toLowerCase(),label:t.label})),
  ].filter(m=>m.label.trim());
  return [...new Map(values.map(m=>[m.key,m])).values()];
}
export function recurringMotifs(dreams: readonly DreamLike[]) {
  const groups = new Map<string,{key:string;label:string;ids:Set<string>}>();
  for(const d of dreams) for(const m of motifs(d)) {
    const group = groups.get(m.key) ?? {...m,ids:new Set<string>()};
    group.ids.add(d.id); groups.set(m.key,group);
  }
  return [...groups.values()].filter(g=>g.ids.size>=2).sort((a,b)=>b.ids.size-a.ids.size||a.key.localeCompare(b.key));
}

// Greedily assign each dream to one recurring motif; never duplicate or hide a dream.
// Stable insertion order uses recording time when available. Group reassignment
// after a change in motif prevalence remains intentional, not persisted data.
// Unassigned dreams remain in the independent outer field.
export const constellationForms=['Crescent','Spiral','Branch','Wave','Crown'] as const;
export type ConstellationForm=typeof constellationForms[number];
export function constellationForm(key:string):ConstellationForm{return constellationForms[hashString(key)%constellationForms.length]!;}
function recordingOrder(a:DreamLike,b:DreamLike){return (a.createdAt||a.dreamDate).localeCompare(b.createdAt||b.dreamDate)||a.id.localeCompare(b.id);}
const formationSlots=[2,9,5,0,11,3,8,1,10,4,7,6] as const;
const anchorSlots=[0,4,2,6,1,5,3,7] as const;
export function livingConstellations<T extends DreamLike>(dreams:readonly T[], maxGroups=8) {
  const claimed=new Set<string>();
  const byId=new Map(dreams.map(d=>[d.id,d]));
  const compareIds=(a:string,b:string)=>recordingOrder(byId.get(a)!,byId.get(b)!);
  const groupLimit=Number.isFinite(maxGroups)?Math.max(0,Math.min(8,Math.floor(maxGroups))):8;
  const groups: {key:string;label:string;ids:string[];allIds:string[];form:ConstellationForm}[]=[];
  for(const m of recurringMotifs(dreams)) {
    if(groups.length>=groupLimit) break;
    const ids=[...m.ids].filter(id=>!claimed.has(id)).sort(compareIds);
    if(ids.length<2) continue;
    ids.forEach(id=>claimed.add(id));
    groups.push({key:m.key,label:m.label,ids,allIds:[...m.ids].sort(),form:constellationForm(m.key)});
  }
  groups.sort((a,b)=>compareIds(a.ids[0]!,b.ids[0]!)||a.key.localeCompare(b.key));
  const positions=new Map<string,DreamLike['position']>();
  const orbit=5.5;
  groups.forEach((g,i)=>{
    const centreAngle=2*Math.PI*anchorSlots[i]!/anchorSlots.length;
    const cx=Math.cos(centreAngle)*orbit, cy=Math.sin(centreAngle)*orbit*.84;
    const phase=(hashString(g.key)%360)*Math.PI/180;
    // Give each motif a deterministic silhouette, with additional depth layers for large groups.
    const perLayer=12;
    // Fill a fixed, distributed sequence of slots instead of stretching every
    // existing member along the curve whenever a dream is added.
    g.ids.forEach((id,j)=>{
      const layer=Math.floor(j/perLayer),k=formationSlots[j%perLayer]!;
      const u=k/(perLayer-1);
      let x=0,y=0;
      const a=u*Math.PI*1.55-.775*Math.PI;
      switch(g.form){
        case 'Crescent': x=Math.cos(a)*1.42-.42;y=Math.sin(a)*1.42;break;
        case 'Spiral': {const r=.3+1.25*u;const t=u*Math.PI*2.3;x=Math.cos(t)*r;y=Math.sin(t)*r;break;}
        case 'Branch': x=(k===0?0:(k%2?1:-1))*(.35+u*.95);y=(u-.5)*2.5;break;
        case 'Wave': x=(u-.5)*2.8;y=.75*Math.sin(u*Math.PI*2);break;
        case 'Crown': {const t=2*Math.PI*k/perLayer;const r=k%2?1:1.48;x=Math.cos(t)*r;y=Math.sin(t)*r;break;}
      }
      // Fixed enlargement reduces close-node overlap while retaining insertion slots.
      const scale=1.28+Math.min(layer,4)*.12;
      const layerAngle=phase+layer*.19;
      const rotatedX=(x*Math.cos(layerAngle)-y*Math.sin(layerAngle))*scale;
      const rotatedY=(x*Math.sin(layerAngle)+y*Math.cos(layerAngle))*scale;
      const depth=layer===0?0:((layer*.618033988749895)%1-.5)*8.5;
      positions.set(id,{x:cx+rotatedX,y:cy+rotatedY,z:depth+((hashString(id)%101)/100-.5)*.55});
    });
  });
  dreams.filter(d=>!claimed.has(d.id)).slice().sort(recordingOrder).forEach((d,i)=>{
    const a=i*2.399963229728653;
    const r=groups.length?7.0+Math.min(3.5,.22*Math.sqrt(i)):Math.min(10,.9+.8*Math.sqrt(i));
    const depth=(i%11-5)*.48+((hashString(d.id)%101)/100-.5)*.6;
    positions.set(d.id,{x:Math.cos(a)*r,y:Math.sin(a)*r*.72,z:depth});
  });
  return {groups,dreams:dreams.map(d=>({...d,position:positions.get(d.id)??d.position}))};
}
export function constellationFrame(dreams:readonly DreamLike[],ids:readonly string[]){
  const permitted=new Set(ids),members=dreams.filter(d=>permitted.has(d.id));
  if(!members.length)return null;
  const target:[number,number,number]=[0,0,0];
  for(const d of members){target[0]+=d.position.x;target[1]+=d.position.y;target[2]+=d.position.z;}
  target[0]/=members.length;target[1]/=members.length;target[2]/=members.length;
  const radius=members.reduce((r,d)=>Math.max(r,Math.hypot(d.position.x-target[0],d.position.y-target[1],d.position.z-target[2])),0);
  return {target,distance:Math.max(6,Math.min(38,radius*3.5+3))};
}
export function directResonance(edges:readonly EdgeLike[], selected:string|null) {
  const scores=new Map<string,number>();
  if(!selected)return scores;
  for(const e of edges){
    const other: string | null = e.fromDreamId===selected?e.toDreamId:e.toDreamId===selected?e.fromDreamId:null;
    if(!other||other===selected||!Number.isFinite(e.score))continue;
    scores.set(other,Math.max(scores.get(other)??0,Math.max(0,Math.min(1,e.score))));
  }
  return scores;
}
export function compareDreams(a:DreamLike,b:DreamLike) {
  const am=motifs(a),bm=motifs(b),ak=new Set(am.map(m=>m.key)),bk=new Set(bm.map(m=>m.key));
  return {shared:am.filter(m=>bk.has(m.key)),onlyA:am.filter(m=>!bk.has(m.key)),onlyB:bm.filter(m=>!ak.has(m.key)),
    daysApart:calendarSpan(a.dreamDate,b.dreamDate)};
}
function calendarSpan(a:string,b:string){const av=dateValue(a),bv=dateValue(b);return av===null||bv===null?NaN:Math.abs(av-bv)/86400000;}
export function chronology(a:DreamLike,b:DreamLike){return compareCalendarDays(a.dreamDate,b.dreamDate)||(a.createdAt??'').localeCompare(b.createdAt??'')||a.id.localeCompare(b.id);}
// Chronological evidence, not a spiritual or psychological diagnosis. Scope is
// exactly the supplied insight window, including when membership is restricted.
export function motifTimelines<T extends DreamLike>(dreams:readonly T[]){
 const lookup=new Map(dreams.map(d=>[d.id,d]));
 return recurringMotifs(dreams).map(group=>{
  const entries=[...group.ids].map(id=>lookup.get(id)).filter((d):d is T=>d!==undefined).sort(chronology);
  const dated=entries.filter(d=>dateValue(d.dreamDate)!==null);
  const first=dated[0],last=dated.at(-1);
  const span=first&&last?compareDreams(first,last).daysApart:NaN;
  const moods=[...new Set(entries.map(d=>d.analysis.dominantMood))];
  return {key:group.key,label:group.label,entries,daysApart:Number.isFinite(span)?span:null,moods};
 });
}
export function describeDreamSpan(days:number|null){
 if(days===null||!Number.isFinite(days))return 'Dates unavailable';
 if(days===0)return 'Same dream date';
 return Math.round(days)+' '+(Math.round(days)===1?'day':'days')+' apart';
}
export function archaeology<T extends DreamLike>(dreams:readonly T[]) {
  const sorted=[...new Map(dreams.filter(d=>dateValue(d.dreamDate)!==null).map(d=>[d.id,d])).values()].sort(chronology);
  const byId=new Map(sorted.map(d=>[d.id,d]));
  const order=new Map(sorted.map((d,i)=>[d.id,i]));
  const oldest=sorted[0];
  const candidates=new Map<string,{first:T;second:T;shared:Motif[];daysApart:number}>();
  for(const g of recurringMotifs(sorted)){
    const ids=[...g.ids].sort((a,b)=>(order.get(a)??0)-(order.get(b)??0));
    const first=byId.get(ids[0]!),second=byId.get(ids[ids.length-1]!);
    if(!first||!second||first.id===second.id)continue;
    const comparison=compareDreams(first,second);
    if(!Number.isFinite(comparison.daysApart))continue;
    const key=JSON.stringify([first.id,second.id]);
    candidates.set(key,{first,second,shared:comparison.shared,daysApart:comparison.daysApart});
  }
  return {oldest,earlier:sorted.slice(0,Math.max(1,Math.ceil(sorted.length/2))),pairs:[...candidates.values()].sort((a,b)=>b.daysApart-a.daysApart||b.shared.length-a.shared.length||a.first.id.localeCompare(b.first.id)).slice(0,12)};
}
export function organicDiscoveries(dreams:readonly DreamLike[]) {
  const items:{key:string;title:string;body:string;ids:string[]}[]=[];
  const first= dreams.filter(d=>dateValue(d.dreamDate)!==null).slice().sort(chronology)[0];
  if(first) {
    items.push({key:'first',title:'First light',body:'The earliest recorded dream in this view.',ids:[first.id]});
  }
  const lucid=dreams.filter(d=>d.isLucid);
  if(lucid.length)items.push({key:'lucid',title:'Awareness within',body:'Dreams you marked as lucid.',ids:lucid.map(d=>d.id)});
  const returning=motifTimelines(dreams).flatMap(t=>t.entries.slice(1).map((d,i)=>({t,d,previous:t.entries[i]!,gap:compareDreams(t.entries[i]!,d).daysApart}))).filter(x=>Number.isFinite(x.gap)&&x.gap>=30).sort((a,b)=>b.gap-a.gap||a.t.key.localeCompare(b.t.key));
  const events=new Map<string,{labels:string[];gap:number;ids:string[]}>();
  for(const r of returning){const ids=[r.previous.id,r.d.id],key=JSON.stringify(ids);const event=events.get(key)??{labels:[],gap:r.gap,ids};if(!event.labels.includes(r.t.label))event.labels.push(r.t.label);events.set(key,event);}
  for(const [key,event] of [...events].slice(0,2)){const labels=event.labels.slice(0,3);items.push({key:'return:'+key,title:labels.length===1?'Return of '+labels[0]:'Returning motifs',body:labels.join(' · ')+(event.labels.length>3?' and '+(event.labels.length-3)+' more':'')+' · '+Math.round(event.gap)+' days between matching entries.',ids:event.ids});}
  // The same two recorded dreams must not become two differently named landmarks.
  // Only skip pairs actually presented above; another distinct long-span pair may still qualify.
  const displayedReturns=new Set([...events.keys()].slice(0,2));
  const pair=archaeology(dreams).pairs.find(p=>p.daysApart>=30&&!displayedReturns.has(JSON.stringify([p.first.id,p.second.id])));
  if(pair)items.push({key:'long',title:'Across the veil of time',body:'A shared motif across '+Math.round(pair.daysApart)+' days.',ids:[pair.first.id,pair.second.id]});
  return items;
}

// Historical landmarks and comparison candidates describe the same two records.
// Present each pair once, prefer specific return-of-motif events, and do not
// repeat the journal's first/lucid summaries.
export function historicalEchoes<T extends DreamLike>(dreams:readonly T[]){
  const unique=[...new Map(dreams.map(d=>[d.id,d])).values()];
  const byId=new Map(unique.map(d=>[d.id,d]));
  const pairs=new Map<string,{key:string;first:T;second:T;title:string;daysApart:number;comparison:ReturnType<typeof compareDreams>}>();
  const add=(a:T|undefined,b:T|undefined,title?:string)=>{
    if(!a||!b||a.id===b.id)return;
    const [first,second]:[T,T]=chronology(a,b)<=0?[a,b]:[b,a];
    const comparison=compareDreams(first,second);
    if(!comparison.shared.length||!Number.isFinite(comparison.daysApart))return;
    const key=JSON.stringify([first.id,second.id]);
    if(pairs.has(key))return;
    pairs.set(key,{key,first,second,daysApart:comparison.daysApart,comparison,title:title??(comparison.daysApart===0?'Same-day echoes':'Historical echo')});
  };
  for(const event of organicDiscoveries(unique)){
    if(event.key!=='long'&&!event.key.startsWith('return:'))continue;
    if(event.ids.length===2)add(byId.get(event.ids[0]!),byId.get(event.ids[1]!),event.title);
  }
  for(const pair of archaeology(unique).pairs)add(pair.first,pair.second);
  return [...pairs.values()];
}

// Expand a formation only within the caller's already entitled scene. No duplicate
// nodes, no reanalysis, no change to stored dream locations.
export function formationMembers<T extends {id:string}>(dreams:readonly T[],group:{ids:readonly string[];allIds:readonly string[]}|undefined,includeSecondary:boolean){
 if(!group)return dreams.slice();
 const permitted=new Set(includeSecondary?group.allIds:group.ids);
 return [...new Map(dreams.filter(d=>permitted.has(d.id)).map(d=>[d.id,d])).values()];
}

// A dedicated exploration arrangement for an isolated formation. Overview
// silhouettes and stored coordinates are unchanged. Membership has already
// been filtered by the caller's entitlement and motif selection.
export function focusFormationLayout<T extends DreamLike>(dreams:readonly T[],key:string){
 const ordered=[...new Map(dreams.map(d=>[d.id,d])).values()].sort(recordingOrder);
 const count=ordered.length;if(count<2)return ordered;
 const phase=(hashString(key)%360)*Math.PI/180;
 const spacing=count<=36?2.8:2.2;
 const positions=new Map<string,DreamLike['position']>();
 const place=(d:T,r:number,angle:number)=>positions.set(d.id,{x:Math.cos(angle)*r,y:Math.sin(angle)*r,z:((hashString(d.id)%101)/100-.5)*.32});
 if(count<=6){const radius=spacing/(2*Math.sin(Math.PI/count));ordered.forEach((d,i)=>place(d,radius,phase+2*Math.PI*i/count));}
 else{
  place(ordered[0]!,0,0);let offset=1,ring=1;
  while(offset<count){const n=Math.min(ring*6,count-offset),radius=ring*spacing;for(let k=0;k<n;k++)place(ordered[offset+k]!,radius,phase+ring*.31+2*Math.PI*k/n);offset+=n;ring++;}
 }
 return ordered.map(d=>({...d,position:positions.get(d.id)!}));
}
