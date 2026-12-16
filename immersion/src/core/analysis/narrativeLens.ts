import {dreamNarrative} from './dreamNarrative.js';

export type AgencyKind='choice'|'constraint'|'attempt'|'achievement';
export type AgencyCue={kind:AgencyKind;wording:string;index:number};
const cuePattern=/\bI\s+(decided to|chose to|refused to|could not|couldn['’]t|was unable to|tried to|managed to|succeeded in)\s+([^.!?;\n,]{2,100}?)(?=\s+\b(?:but|and then|when|because|although|while|and I)\b|[.!?;\n,]|$)/gi;
const classification:Record<string,AgencyKind>={'decided to':'choice','chose to':'choice','refused to':'choice','could not':'constraint',"couldn't":'constraint','was unable to':'constraint','tried to':'attempt','managed to':'achievement','succeeded in':'achievement'};
export const agencyLabels:Record<AgencyKind,string>={choice:'Expressed choice',constraint:'Expressed difficulty',attempt:'Expressed attempt',achievement:'Expressed accomplishment'};

// Literal first-person phrases only. Do not infer agency from a dictionary symbol.
// Exclude ambiguous reported speech, quotation, hypothetical and negated wording
// conservatively; ordinary language can still exceed this limited parser.
// Quoted passages can span multiple sentences. Apostrophes within words
// are not closing quotes. Unclosed quotes conservatively suppress later cues.
function quotationRanges(content:string):[number,number][]{
 const ranges:[number,number][]=[];
 let open:{index:number;close:string}|null=null;
 for(let i=0;i<content.length;i++){
  const ch=content[i]!;
  if(open){
   if(ch===open.close&&!((ch==="'"||ch==='’')&&/[\p{L}\p{N}]/u.test(content[i-1]??'')&&/[\p{L}\p{N}]/u.test(content[i+1]??''))){
    ranges.push([open.index,i+1]);open=null;
   }
   continue;
  }
  if(ch==='"'||ch==='“')open={index:i,close:ch==='“'?'”':'"'};
  else if((ch==="'"||ch==='‘')&&!/[\p{L}\p{N}]/u.test(content[i-1]??'')&&/[\p{L}\p{N}]/u.test(content[i+1]??''))open={index:i,close:ch==='‘'?'’':"'"};
 }
 if(open)ranges.push([open.index,content.length]);
 return ranges;
}
export function agencyCues(content:string):AgencyCue[]{
 const cues:AgencyCue[]=[];
 const quoted=quotationRanges(content);
 let quoteIndex=0;
 const re=new RegExp(cuePattern.source,cuePattern.flags);
 for(const m of content.matchAll(re)){
  const index=m.index??0, before=content.slice(Math.max(0,index-150),index);
  while(quoteIndex<quoted.length&&quoted[quoteIndex]![1]<=index)quoteIndex++;
  if(quoteIndex<quoted.length&&quoted[quoteIndex]![0]<index+m[0].length)continue;
  const clause=before.split(/[.!?;\n]/).at(-1)??'';
  if(/\b(?:said|told|whispered|shouted|asked|if|whether|as if|pretended|imagined|wished)\b/i.test(clause))continue;
  const kind=classification[m[1]!.toLowerCase().replace(/’/g,"'")];
  if(!kind)continue;
  const action=m[2]!.split(/\s+(?:but|and then|when|because|although|while)\b/i)[0]!.trim();
  if(action.length<2)continue;
  cues.push({kind,wording:content.slice(index,index+m[0].length-m[2]!.length+action.length).trim(),index});
  if(cues.length>=12)break;
 }
 return cues;
}
export function narrativeLens(content:string){
 const narrative=dreamNarrative(content), agency=agencyCues(content);
 const feelings=narrative.cues.map(c=>({feeling:c.feeling,phase:c.phase,index:c.index}));
 const first=agency[0], last=agency.at(-1);
 let reflection:string|null=null;
 if(first&&last&&first.kind!==last.kind){
  reflection='Your wording moves from '+agencyLabels[first.kind].toLowerCase()+' to '+agencyLabels[last.kind].toLowerCase()+'. Consider whether these moments were connected in the dream, or whether they belonged to separate scenes.';
 }else if(first){
  reflection=first.kind==='constraint'?'The account includes a limit you describe in your own words. Consider what was unavailable and whether the scene changed around that limit.':first.kind==='choice'?'Your account describes a choice. Explore what made that option meaningful within the scene.':first.kind==='attempt'?'Your wording describes an attempt. Consider what you were trying to do and whether the outcome was clear.':'Your wording describes managing an action. Consider what changed around that moment.';
 }
 const phaseQuestion=narrative.inDream.length&&narrative.waking.length?'How did the experience of '+narrative.inDream.join(' / ')+' within the dream relate, if at all, to '+narrative.waking.join(' / ')+' on waking?':null;
 return {agency,feelings,beats:narrative.beats,reflection,phaseQuestion};
}
type Entry={id:string;title:string;dreamDate:string;createdAt:string;content:string};
export function agencyObservatory(entries:readonly Entry[],page=0){
 const unique=[...new Map(entries.map(d=>[d.id,d])).values()].sort((a,b)=>b.dreamDate.localeCompare(a.dreamDate)||b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id));
 const size=100,lastPage=Math.max(0,Math.ceil(unique.length/size)-1);
 const pageIndex=Number.isFinite(page)?Math.max(0,Math.min(lastPage,Math.floor(page))):0;
 const selected=unique.slice(pageIndex*size,(pageIndex+1)*size);
 const groups=new Map<string,{key:string;from:AgencyKind;to:AgencyKind|null;records:{id:string;title:string;date:string;wording:string[]}[]}>();
 for(const d of selected){
  const cues=agencyCues(d.content);
  const seen=new Set<string>();
  const add=(from:AgencyCue,to?:AgencyCue)=>{
   const key=from.kind+(to?'>'+to.kind:'');
   if(seen.has(key))return;seen.add(key);
   const g=groups.get(key)??{key,from:from.kind,to:to?.kind??null,records:[]};
   g.records.push({id:d.id,title:d.title,date:d.dreamDate,wording:[from.wording,...(to?[to.wording]:[])]});groups.set(key,g);
  };
  cues.forEach((cue,i)=>{add(cue);const next=cues[i+1];if(next&&next.kind!==cue.kind)add(cue,next);});
 }
 return {total:unique.length,checked:selected.length,pageIndex,lastPage,groups:[...groups.values()].sort((a,b)=>Number(Boolean(b.to))-Number(Boolean(a.to))||b.records.length-a.records.length||a.key.localeCompare(b.key))};
}
