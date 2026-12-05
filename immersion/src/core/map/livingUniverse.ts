import { hashString } from '../../utils/hash.js';

type Motif = { key: string; label: string };
type DreamLike = {
  id: string; title: string; dreamDate: string; isLucid: boolean;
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
// Unassigned dreams remain in the independent outer field.
export function livingConstellations<T extends DreamLike>(dreams:readonly T[], maxGroups=8) {
  const claimed=new Set<string>();
  const groups: {key:string;label:string;ids:string[]}[]=[];
  for(const m of recurringMotifs(dreams)) {
    if(groups.length>=Math.max(0,Math.min(8,maxGroups))) break;
    const ids=[...m.ids].filter(id=>!claimed.has(id)).sort();
    if(ids.length<2) continue;
    ids.forEach(id=>claimed.add(id));
    groups.push({key:m.key,label:m.label,ids});
  }
  groups.sort((a,b)=>a.key.localeCompare(b.key));
  const positions=new Map<string,DreamLike['position']>();
  const orbit=groups.length<=1?0:Math.min(5.8,2.4+groups.length*.48);
  groups.forEach((g,i)=>{
    const centreAngle=2*Math.PI*i/Math.max(1,groups.length);
    const cx=Math.cos(centreAngle)*orbit, cy=Math.sin(centreAngle)*orbit*.70;
    const phase=(hashString(g.key)%360)*Math.PI/180;
    g.ids.forEach((id,j)=>{
      const angle=phase+j*2.399963229728653;
      const r=.62+.42*Math.sqrt(j);
      positions.set(id,{x:cx+Math.cos(angle)*r,y:cy+Math.sin(angle)*r,z:((hashString(id)%101)/100-.5)*1.3});
    });
  });
  dreams.filter(d=>!claimed.has(d.id)).slice().sort((a,b)=>a.id.localeCompare(b.id)).forEach((d,i)=>{
    const a=i*2.399963229728653;
    const r=groups.length?7.0+.22*Math.sqrt(i):.9+.8*Math.sqrt(i);
    positions.set(d.id,{x:Math.cos(a)*r,y:Math.sin(a)*r*.72,z:((hashString(d.id)%101)/100-.5)*2});
  });
  return {groups,dreams:dreams.map(d=>({...d,position:positions.get(d.id)??d.position}))};
}
export function directResonance(edges:readonly EdgeLike[], selected:string|null) {
  const scores=new Map<string,number>();
  if(!selected)return scores;
  for(const e of edges){
    const other=e.fromDreamId===selected?e.toDreamId:e.toDreamId===selected?e.fromDreamId:null;
    if(!other||other===selected||!Number.isFinite(e.score))continue;
    scores.set(other,Math.max(scores.get(other)??0,Math.max(0,Math.min(1,e.score))));
  }
  return scores;
}
export function compareDreams(a:DreamLike,b:DreamLike) {
  const am=motifs(a),bm=motifs(b),ak=new Set(am.map(m=>m.key)),bk=new Set(bm.map(m=>m.key));
  return {shared:am.filter(m=>bk.has(m.key)),onlyA:am.filter(m=>!bk.has(m.key)),onlyB:bm.filter(m=>!ak.has(m.key)),
    daysApart:Math.abs(Date.parse(a.dreamDate)-Date.parse(b.dreamDate))/86400000};
}
export function archaeology<T extends DreamLike>(dreams:readonly T[]) {
  const sorted=dreams.slice().sort((a,b)=>a.dreamDate.localeCompare(b.dreamDate)||a.id.localeCompare(b.id));
  const byId=new Map(sorted.map(d=>[d.id,d]));
  const oldest=sorted[0];
  const candidates=new Map<string,{first:T;second:T;shared:Motif[];daysApart:number}>();
  for(const g of recurringMotifs(sorted)){
    const ids=sorted.filter(d=>g.ids.has(d.id)).map(d=>d.id);
    const first=byId.get(ids[0]!),second=byId.get(ids[ids.length-1]!);
    if(!first||!second||first.id===second.id)continue;
    const comparison=compareDreams(first,second);
    if(!Number.isFinite(comparison.daysApart))continue;
    const key=JSON.stringify([first.id,second.id]);
    candidates.set(key,{first,second,shared:comparison.shared,daysApart:comparison.daysApart});
  }
  return {oldest,pairs:[...candidates.values()].sort((a,b)=>b.daysApart-a.daysApart||b.shared.length-a.shared.length||a.first.id.localeCompare(b.first.id)).slice(0,12)};
}
export function organicDiscoveries(dreams:readonly DreamLike[]) {
  const found=recurringMotifs(dreams);
  const items:{key:string;title:string;body:string;ids:string[]}[]=[];
  if(dreams.length) {
    const first=dreams.slice().sort((a,b)=>a.dreamDate.localeCompare(b.dreamDate)||a.id.localeCompare(b.id))[0]!;
    items.push({key:'first',title:'First light',body:'Your earliest recorded dream.',ids:[first.id]});
  }
  const lucid=dreams.filter(d=>d.isLucid);
  if(lucid.length)items.push({key:'lucid',title:'Awareness within',body:'Dreams you marked as lucid.',ids:lucid.map(d=>d.id)});
  for(const g of found.slice(0,6))items.push({key:g.key,title:g.label+' returns',body:'A recorded motif across '+g.ids.size+' distinct dreams.',ids:[...g.ids]});
  const pair=archaeology(dreams).pairs.find(p=>p.daysApart>=30);
  if(pair)items.push({key:'long',title:'Across the veil of time',body:'A shared motif across '+Math.round(pair.daysApart)+' days.',ids:[pair.first.id,pair.second.id]});
  return items;
}
