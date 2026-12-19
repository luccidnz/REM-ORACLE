import {orbAppearance,orbFamilies,orbPaletteNames,type OrbFamily,type OrbColour} from './orbAppearance.js';
import {explicitFeelingCues,type FeelingCue} from '../analysis/dreamNarrative.js';
export type DreamSearchable={id:string;title:string;content:string;dreamDate:string;isPinned?:boolean;isFavourite?:boolean;isLucid?:boolean;analysis:{summary:string;symbols:readonly {label:string;canonical?:string;evidence?:readonly string[]}[];themes:readonly {label:string;key?:string}[];emotions?:readonly {key:string}[];dominantMood?:string}};
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
const validDate=(value:string)=>datePattern.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
export function compileDreamQuery(query:string):(dream:DreamSearchable)=>boolean{
 const words=normalize(query.trim()).match(/(?:[^\s"]+|"[^"]*")+/g)??[];
 if(!words.length)return ()=>true;
 return dream=>{
 const a=dream.analysis;
 let feelingCues:FeelingCue[]|undefined;
 let appearance:ReturnType<typeof orbAppearance>|undefined;
 let symbolWords:string[]|undefined,themeWords:string[]|undefined,fields:string[]|undefined;
 const symbols=()=>symbolWords??=(a.symbols.flatMap(s=>[s.label,s.canonical??'',...(s.evidence??[])]));
 const themes=()=>themeWords??=(a.themes.flatMap(t=>[t.label,t.key??'']));
 const allFields=()=>fields??=[dream.title,dream.content,dream.dreamDate,a.summary,...symbols(),...themes(),...(a.emotions??[]).map(e=>e.key),a.dominantMood??''].map(normalize);
 const match=(word:string)=>{
  const colon=word.indexOf(':');
  if(colon>0){
   const key=word.slice(0,colon),value=word.slice(colon+1);
   if(!value)return false;
   if(key==='is')return value==='lucid'?dream.isLucid===true:value==='pinned'?dream.isPinned===true:value==='favourite'||value==='favorite'?dream.isFavourite===true:value==='saved'?dream.isPinned===true||dream.isFavourite===true:false;
   if(key==='title')return normalize(dream.title).includes(value);
   if(key==='text')return normalize(dream.content).includes(value);
   if(key==='mood')return normalize(a.dominantMood??'')===value||(a.emotions??[]).some(e=>normalize(e.key)===value);
   if(key==='feeling'||key==='waking'||key==='dreamfeeling'){
    feelingCues??=explicitFeelingCues(dream.content);
    return feelingCues.some(c=>normalize(c.feeling)===value&&(key==='feeling'||c.phase===(key==='waking'?'waking':'dream')));
   }
   if(key==='form')return (appearance??=orbAppearance(dream.id)).family===value;
   if(key==='hue')return orbPaletteNames[(appearance??=orbAppearance(dream.id)).paletteIndex]?.[0]===value;
   if(key==='symbolid')return a.symbols.some(s=>normalize(s.canonical??'')===value);
   if(key==='themeid')return a.themes.some(t=>normalize(t.key??'')===value);
   if(key==='symbol')return symbols().some(s=>normalize(s).includes(value));
   if(key==='theme')return themes().some(t=>normalize(t).includes(value));
   if(key==='before')return validDate(value)&&validDate(dream.dreamDate)&&dream.dreamDate<value;
   if(key==='after')return validDate(value)&&validDate(dream.dreamDate)&&dream.dreamDate>value;
   if(key==='date')return validDate(dream.dreamDate)&&/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(value)&&dream.dreamDate.startsWith(value);
  }
  return allFields().some(field=>field.includes(word));
 };
 return words.every(raw=>{
  const excluded=raw.startsWith('-')&&raw.length>1;
  const word=(excluded?raw.slice(1):raw).replace(/"/g,'');
  return word?excluded?!match(word):match(word):true;
 });
 };
}
export function matchesDreamQuery(dream:DreamSearchable,query:string){return compileDreamQuery(query)(dream);}

// Quick filters manipulate only their exact structured token and preserve
// quoted phrases, exclusions and unrelated user-authored query text.
export const quickDreamFilters=[
 {label:'Lucid only',token:'is:lucid'},
 {label:'Saved only',token:'is:saved'},
 {label:'Calm cues',token:'mood:calm'},
 {label:'Felt calm',token:'feeling:calm'},
 {label:'Woke relieved',token:'waking:relieved'},
 {label:'Water imagery',token:'symbolid:water'},
] as const;
export function queryHasToken(query:string,token:string){
 return (query.match(/(?:[^\s"]+|"[^"]*")+/g)??[]).some(raw=>normalize(raw)===normalize(token));
}
export function hasUnclosedQueryQuote(query:string){return (query.match(/"/g)?.length??0)%2!==0;}
export function toggleQueryToken(query:string,token:string){
 if(hasUnclosedQueryQuote(query))return query;
 if(!quickDreamFilters.some(f=>f.token===token))return query;
 const words=query.match(/(?:[^\s"]+|"[^"]*")+/g)??[];
 if(queryHasToken(query,token))return words.filter(raw=>normalize(raw)!==normalize(token)).join(' ');
 return [query.trim(),token].filter(Boolean).join(' ');
}

// A form selector edits only known positive form tokens. Quoted prose,
// negative filters and unknown tokens are preserved; no stored data changes.
export function selectDreamForm(query:string,family:OrbFamily|null){
 if(hasUnclosedQueryQuote(query)||(family!==null&&!orbFamilies.includes(family)))return query;
 const tokens=query.match(/(?:[^\s"]+|"[^"]*")+/g)??[];
 const rest=tokens.filter(raw=>!orbFamilies.some(f=>normalize(raw)==='form:'+f));
 return [...rest,...(family?['form:'+family]:[])].join(' ');
}

export function selectDreamHue(query:string,hue:OrbColour|null){
 if(hasUnclosedQueryQuote(query)||(hue!==null&&!orbPaletteNames.some(p=>p[0]===hue)))return query;
 const tokens=query.match(/(?:[^\s"]+|"[^"]*")+/g)??[];
 const rest=tokens.filter(raw=>!orbPaletteNames.some(p=>normalize(raw)==='hue:'+p[0]));
 return [...rest,...(hue?['hue:'+hue]:[])].join(' ');
}

// The caller owns entitlement, lens and vault scope. Run its normal search
// once with the editable appearance tokens removed, never against a global store.
export function signatureChoices(query:string, search:(q:string)=>readonly {id:string}[]){
 if(hasUnclosedQueryQuote(query))return null;
 const base=selectDreamHue(selectDreamForm(query,null),null);
 const forms=orbFamilies.filter(f=>queryHasToken(query,'form:'+f));
 const hues=orbPaletteNames.filter(([h])=>queryHasToken(query,'hue:'+h));
 const formCounts=new Map<OrbFamily,number>();
 const hueCounts=new Map<OrbColour,number>();
 const examples=new Map<OrbFamily,string>();
 let anyForm=0,anyHue=0,total=0;
 for(const {id} of search(base)){
  const {family,paletteIndex}=orbAppearance(id);
  const hue=orbPaletteNames[paletteIndex]![0];
  const formMatches=forms.every(f=>f===family);
  const hueMatches=hues.every(([h])=>h===hue);
  if(hueMatches){
   anyForm++;
   formCounts.set(family,(formCounts.get(family)??0)+1);
   if(!examples.has(family))examples.set(family,id);
  }
  if(formMatches){
   anyHue++;
   hueCounts.set(hue,(hueCounts.get(hue)??0)+1);
  }
  if(formMatches&&hueMatches)total++;
 }
 return {base,active:forms.length+hues.length>0,formCounts,hueCounts,examples,anyForm,anyHue,total};
}
