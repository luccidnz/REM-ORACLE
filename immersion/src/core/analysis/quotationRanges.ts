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
