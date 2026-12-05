import {orbAppearance} from './orbAppearance.js';
export type DreamSearchable={id:string;title:string;content:string;dreamDate:string;analysis:{summary:string;symbols:readonly {label:string}[];themes:readonly {label:string}[];emotions?:readonly {key:string}[];dominantMood?:string}};
const normalize=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
export function matchesDreamQuery(dream:DreamSearchable,query:string){
 const words=normalize(query.trim()).match(/(?:[^\s"]+|"[^"]*")+/g)??[];
 const analysis=dream.analysis;
 const haystack=normalize([dream.title,dream.content,dream.dreamDate,analysis.summary,...analysis.symbols.map(s=>s.label),...analysis.themes.map(t=>t.label),...(analysis.emotions??[]).map(e=>e.key),analysis.dominantMood??''].join(' '));
 return words.every(raw=>{
  const word=raw.replace(/"/g,'');
  const colon=word.indexOf(':');
  if(colon>0){
   const key=word.slice(0,colon),value=word.slice(colon+1);
   if(!value)return true;
   if(key==='mood')return normalize(analysis.dominantMood??'')===value||(analysis.emotions??[]).some(e=>normalize(e.key)===value);
   if(key==='form')return orbAppearance(dream.id).family===value;
   if(key==='symbol')return analysis.symbols.some(s=>normalize(s.label).includes(value));
   if(key==='theme')return analysis.themes.some(t=>normalize(t.label).includes(value));
   if(key==='before'&&datePattern.test(value))return dream.dreamDate<value;
   if(key==='after'&&datePattern.test(value))return dream.dreamDate>value;
   if(key==='date')return dream.dreamDate.startsWith(value);
  }
  return haystack.includes(word);
 });
}
