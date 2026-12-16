export type RecoverableDraft={title:string;content:string;dreamDate:string;isLucid:boolean};
export function hasRecoverableDraft(d:RecoverableDraft,today:string){
 return Boolean(d.title.trim()||d.content.trim()||d.isLucid||d.dreamDate!==today);
}
export function draftReadState(raw:string|null):'empty'|'recoverable'|'unreadable'{return raw===null?'empty':parseRecoverableDraft(raw)?'recoverable':'unreadable';}
export function parseRecoverableDraft(raw:string|null):RecoverableDraft|null{
 if(!raw)return null;
 try{
  const v=JSON.parse(raw);
  if(v?.version!==1||typeof v.title!=='string'||typeof v.content!=='string'||typeof v.dreamDate!=='string'||typeof v.isLucid!=='boolean')return null;
  return {title:v.title.slice(0,120),content:v.content.slice(0,20000),dreamDate:v.dreamDate.slice(0,10),isLucid:v.isLucid};
 }catch{return null;}
}
export function encodeRecoverableDraft(d:RecoverableDraft){
 // Explicit allowlist: recording URIs and other sensitive metadata are not retained.
 return JSON.stringify({version:1,title:d.title.slice(0,120),content:d.content.slice(0,20000),dreamDate:d.dreamDate.slice(0,10),isLucid:d.isLucid});
}

// Calendar arithmetic uses local civil dates, not UTC conversion of local midnight.
export function captureDateOffset(now:Date,days:number){
 if(!Number.isFinite(now.getTime())||!Number.isInteger(days)||Math.abs(days)>366)return null;
 const next=new Date(now.getTime());next.setDate(next.getDate()+days);
 return [String(next.getFullYear()).padStart(4,'0'),String(next.getMonth()+1).padStart(2,'0'),String(next.getDate()).padStart(2,'0')].join('-');
}
export function captureWordCount(text:string){return text.trim().split(/\s+/u).filter(Boolean).length;}
