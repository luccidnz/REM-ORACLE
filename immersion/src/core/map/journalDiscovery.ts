import {compileDreamQuery} from './dreamSearch.js';
import {dateValue} from './riverOfTime.js';
export type JournalOrder='kept'|'newest'|'oldest';
type JournalFilter='all'|'lucid'|'favourites'|'pinned';
type Dream={id:string;title:string;content:string;dreamDate:string;createdAt:string;isPinned:boolean;isFavourite:boolean;isLucid:boolean;analysis:{summary:string;symbols:readonly {label:string}[];themes:readonly {label:string}[];emotions:readonly {key:string}[]}};
export function filterJournalDreams<T extends Dream>(dreams:readonly T[],query:string,filter:JournalFilter,order:JournalOrder):T[]{
 const matches=compileDreamQuery(query);
 return dreams.filter(d=>{
   if(filter==='lucid'&&!d.isLucid||filter==='favourites'&&!d.isFavourite||filter==='pinned'&&!d.isPinned)return false;
   return matches(d);
 }).sort((a,b)=>{
   const kept=order==='kept'?Number(b.isPinned)-Number(a.isPinned)||Number(b.isFavourite)-Number(a.isFavourite):0;
   const av=dateValue(a.dreamDate),bv=dateValue(b.dreamDate);
   const unknown=Number(av===null)-Number(bv===null);
   const date=unknown||(order==='oldest'?a.dreamDate.localeCompare(b.dreamDate)||a.createdAt.localeCompare(b.createdAt):b.dreamDate.localeCompare(a.dreamDate)||b.createdAt.localeCompare(a.createdAt));
   return kept||date||a.id.localeCompare(b.id);
 });
}
