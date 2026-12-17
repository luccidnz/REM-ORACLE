// Shared conservative quoted-dialogue boundaries for narrative and feeling evidence.
export function quotationRanges(content:string):[number,number][]{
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

// Preserve explicitly self-attributed, closed speech. Ambiguous, unclosed,
// negated and hypothetical quotations remain excluded. This is evidence,
// not a general speaker-identification engine.
export function otherSpeechRanges(content:string):[number,number][]{
 return quotationRanges(content).filter(([start,end])=>{
  const opener=content[start],closer=opener==='“'?'”':opener==='‘'?'’':opener;
  if(end<=start+1||content[end-1]!==closer)return true;
  const clause=content.slice(Math.max(0,start-180),start).split(/[.!?;\n]/).at(-1)??'';
  return !/^\s*(?:and\s+|then\s+|but\s+)?I\s+(?:said|whispered|shouted|replied|answered)\s*[:,]?\s*$/i.test(clause);
 });
}
