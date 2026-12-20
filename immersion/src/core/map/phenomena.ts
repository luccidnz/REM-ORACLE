// A phenomenon is an evidence-backed event in the currently visible dream scene.
// No random seeds, clock dependence, network access or writes to the dream vault.
export type PhenomenonKind='genesis'|'return'|'lucid';
export type Phenomenon={key:string;kind:PhenomenonKind;title:string;detail:string;ids:string[]};
type DreamEvidence={id:string;dreamDate:string;isLucid:boolean;analysis:{symbols:readonly {canonical:string;label:string}[];themes:readonly {label:string}[]}};
const DAY=86400000;
function day(value:string){
 const n=Date.parse(value);
 return /^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===value?n:null;
}
export const phenomenonColours:Record<PhenomenonKind,string>={genesis:'#73F5C4',return:'#F2B66A',lucid:'#BBA5FF'};
export function derivePhenomena(dreams:readonly DreamEvidence[]):Phenomenon[]{
 const sorted=[...new Map(dreams.map(d=>[d.id,d])).values()].filter(d=>day(d.dreamDate)!==null)
  .sort((a,b)=>day(a.dreamDate)!-day(b.dreamDate)!||a.id.localeCompare(b.id));
 const motifs=new Map<string,{label:string;prior:DreamEvidence;count:number}>();
 const events=new Map<string,Phenomenon>();
 const add=(kind:PhenomenonKind,ids:string[],label:string,detail:string)=>{
  const key=JSON.stringify([kind,...ids]);
  if(!events.has(key))events.set(key,{key,kind,title:label,detail,ids});
 };
 const lucid:DreamEvidence[]=[];
 for(const d of sorted){
  const terms=new Map([...d.analysis.symbols.map(s=>['symbol:'+s.canonical.trim().toLowerCase(),s.label.trim()] as const),
   ...d.analysis.themes.map(t=>['theme:'+t.label.trim().toLowerCase(),t.label.trim()] as const)]);
  for(const [key,label] of [...terms].sort(([a],[b])=>a.localeCompare(b))){
   if(!label||key.endsWith(':'))continue;
   const previous=motifs.get(key);
   if(previous){
    const ids=[previous.prior.id,d.id],gap=(day(d.dreamDate)!-day(previous.prior.dreamDate)!)/DAY;
    if(previous.count===1)add('genesis',ids,'Motif genesis',label+' · first recurrence in this view');
    if(gap>=30)add('return',ids,'Temporal rift',label+' · '+gap+' days between appearances');
   }
   motifs.set(key,{label,prior:d,count:(previous?.count??0)+1});
  }
  if(d.isLucid){
   lucid.push(d);
   if(lucid.length%3===0)add('lucid',lucid.slice(-3).map(x=>x.id),'Lucid bloom','Three dreams marked lucid in this view');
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
 const i=event.ids.findIndex(id=>id===selectedId);
 return event.ids[(i+1)%event.ids.length]??null;
}
