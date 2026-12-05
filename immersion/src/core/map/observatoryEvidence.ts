import {SYMBOL_RULES} from '../analysis/lexicons.js';
type Entry={id:string;dreamDate:string;createdAt?:string;analysis:{symbols:readonly {canonical:string;label:string;evidence?:readonly string[]}[];themes:readonly {key:string;label:string}[]}};
type Motif={key:string;label:string;kind:'symbol'|'theme';canonical:string;ids:Set<string>};
export function observatoryEvidence(dreams:readonly Entry[],includeRelationships=true){
 const distinct=[...new Map(dreams.map(d=>[d.id,d])).values()];
 const catalog=new Map<string,Motif>();
 const pairs=new Map<string,{a:string;b:string;ids:Set<string>}>();
 for(const dream of distinct){
  const items:Omit<Motif,'ids'>[]=[...dream.analysis.symbols.map(s=>({key:'symbol:'+s.canonical,kind:'symbol' as const,canonical:s.canonical,label:s.label})),...dream.analysis.themes.map(t=>({key:'theme:'+t.key,kind:'theme' as const,canonical:t.key,label:t.label}))];
  const keys=[...new Set(items.map(m=>m.key))].sort();
  for(const item of items){const existing=catalog.get(item.key)??{...item,ids:new Set<string>()};existing.ids.add(dream.id);catalog.set(item.key,existing);}
  if(includeRelationships)for(let i=0;i<keys.length;i++)for(let j=i+1;j<keys.length;j++){
   const a=keys[i]!,b=keys[j]!,key=JSON.stringify([a,b]),pair=pairs.get(key)??{a,b,ids:new Set<string>()};pair.ids.add(dream.id);pairs.set(key,pair);
  }
 }
 const motifs=[...catalog.values()].sort((a,b)=>b.ids.size-a.ids.size||a.key.localeCompare(b.key));
 const relationships=[...pairs.entries()].filter(([,p])=>p.ids.size>=2).map(([key,p])=>{
  const a=catalog.get(p.a)!,b=catalog.get(p.b)!;
  const ruleLinked=a.kind==='symbol'&&b.kind==='theme'&&Boolean(SYMBOL_RULES.find(r=>r.canonical===a.canonical)?.themes.includes(b.canonical));
  return {key,a,b,ids:[...p.ids],count:p.ids.size,total:distinct.length,ruleLinked,conditionalA:p.ids.size/a.ids.size,conditionalB:p.ids.size/b.ids.size};
 }).sort((a,b)=>b.count-a.count||Number(a.ruleLinked)-Number(b.ruleLinked)||a.key.localeCompare(b.key));
 return {total:distinct.length,motifs,relationships};
}
export function elapsedPosition(date:string,first:string,last:string){
 const a=Date.parse(first),b=Date.parse(last),t=Date.parse(date);
 if(![a,b,t].every(Number.isFinite))return null;
 return b<=a?.5:Math.max(0,Math.min(1,(t-a)/(b-a)));
}

// One ordered evidence set drives both emotional chart and its accessible list.
export function chronologicalEvidence<T extends {id:string;dreamDate:string;createdAt?:string}>(dreams:readonly T[],ids?:ReadonlySet<string>){
 return [...new Map(dreams.filter(d=>!ids||ids.has(d.id)).map(d=>[d.id,d])).values()].sort((a,b)=>a.dreamDate.localeCompare(b.dreamDate)||(a.createdAt??'').localeCompare(b.createdAt??'')||a.id.localeCompare(b.id));
}
export function intensityValue(value:number){return Number.isFinite(value)&&value>=0&&value<=1?Math.round(value*100):null;}
