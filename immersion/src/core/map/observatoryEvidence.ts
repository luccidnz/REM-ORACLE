import {dateValue,compareCalendarDays} from './riverOfTime.js';
import {SYMBOL_RULES} from '../analysis/lexicons.js';
type Entry={id:string;dreamDate:string;createdAt?:string;analysis:{symbols:readonly {canonical:string;label:string;evidence?:readonly string[]}[];themes:readonly {key:string;label:string}[]}};
type Motif={key:string;label:string;kind:'symbol'|'theme';canonical:string;ids:Set<string>};
export function observatoryEvidence(dreams:readonly Entry[],includeRelationships=true){
 const distinct=[...new Map(dreams.map(d=>[d.id,d])).values()];
 const catalog=new Map<string,Motif>();
 const symbolsByDream=new Map(distinct.map(d=>[d.id,new Set(d.analysis.symbols.map(s=>s.canonical))]));
 const rulesBySymbol=new Map(SYMBOL_RULES.map(r=>[r.canonical,r]));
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
  // A shared rule is a potential explanation, not proof that it was the only cause.
  // Inspect detected source symbols in each supporting dream, rather than just
  // the existence of a rule in the lexicon.
  const ruleEvidence=[...p.ids].flatMap(id=>{
   const symbols=symbolsByDream.get(id)!;
   const sources=[...symbols].filter(symbol=>{
    const rule=rulesBySymbol.get(symbol);
    if(!rule)return false;
    if(a.kind==='symbol'&&b.kind==='theme')return symbol===a.canonical&&rule.themes.includes(b.canonical);
    if(a.kind==='theme'&&b.kind==='theme')return rule.themes.includes(a.canonical)&&rule.themes.includes(b.canonical);
    return false;
   }).map(symbol=>({canonical:symbol,label:rulesBySymbol.get(symbol)!.label}));
   return sources.length?[{id,sources}]:[];
  });
  const ruleLinked=ruleEvidence.length>0;
  const dependency=ruleLinked?(a.kind==='theme'&&b.kind==='theme'?'shared':'direct'):'none';
  return {key,a,b,ids:[...p.ids],count:p.ids.size,total:distinct.length,ruleLinked,dependency,ruleEvidence,ruleCount:ruleEvidence.length,conditionalA:p.ids.size/a.ids.size,conditionalB:p.ids.size/b.ids.size};
 }).sort((a,b)=>b.count-a.count||Number(a.ruleLinked)-Number(b.ruleLinked)||a.key.localeCompare(b.key));
 return {total:distinct.length,motifs,relationships};
}
export function elapsedPosition(date:string,first:string,last:string){
 const a=dateValue(first),b=dateValue(last),t=dateValue(date);
 if(a===null||b===null||t===null)return null;
 return b<=a?.5:Math.max(0,Math.min(1,(t-a)/(b-a)));
}

// One ordered evidence set drives both emotional chart and its accessible list.
export function chronologicalEvidence<T extends {id:string;dreamDate:string;createdAt?:string}>(dreams:readonly T[],ids?:ReadonlySet<string>){
 return [...new Map(dreams.filter(d=>!ids||ids.has(d.id)).map(d=>[d.id,d])).values()].sort((a,b)=>compareCalendarDays(a.dreamDate,b.dreamDate)||(a.createdAt??'').localeCompare(b.createdAt??'')||a.id.localeCompare(b.id));
}
export function intensityValue(value:number){return Number.isFinite(value)&&value>=0&&value<=1?Math.round(value*100):null;}

export function relationshipLabel(pair:{dependency?:string;ruleLinked:boolean}){return pair.dependency==='shared'?'Shared rule dependency':pair.ruleLinked?'Direct rule dependency':'Observed co-occurrence';}

// Relative to latest valid date in the already-entitled input, not today.
export function emotionalWindow<T extends {id:string;dreamDate:string;createdAt?:string}>(dreams:readonly T[],days:number|null){const ordered=chronologicalEvidence(dreams);if(days===null)return ordered;const valid=ordered.filter(d=>dateValue(d.dreamDate)!==null);const end=dateValue(valid.at(-1)?.dreamDate??'');if(end===null||!Number.isFinite(days)||days<1)return [];return valid.filter(d=>dateValue(d.dreamDate)!>=end-(Math.floor(days)-1)*86400000);}

export function emotionalChartDates<T extends {date:string}>(entries:readonly T[]){const dated=entries.filter(e=>dateValue(e.date)!==null);return {first:dated[0]?.date??'',last:dated.at(-1)?.date??'',unknown:entries.length-dated.length};}

// Describe observed recurrence within the supplied (already entitled) records.
// Same-day entries count individually, but gaps use distinct valid dates.
export function motifRecurrence<T extends {id:string;dreamDate:string;createdAt?:string}>(dreams:readonly T[],ids:ReadonlySet<string>){
 const entries=chronologicalEvidence(dreams,ids);
 const dates=[...new Set(entries.map(d=>d.dreamDate).filter(d=>dateValue(d)!==null))];
 const gaps=dates.slice(1).map((d,i)=>(dateValue(d)!-dateValue(dates[i]!)!)/86400000);
 return {count:entries.length,datedCount:entries.filter(d=>dateValue(d.dreamDate)!==null).length,distinctDates:dates.length,first:dates[0]??null,last:dates.at(-1)??null,longestGap:gaps.length?Math.max(...gaps):null,latestGap:gaps.at(-1)??null};
}
