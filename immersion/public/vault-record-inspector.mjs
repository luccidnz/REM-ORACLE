// Count ordinary SQLite rowid-table records from immutable file bytes.
// Deliberately fail closed for unsupported or structurally invalid pages.
// Never interpret or expose dream payloads.
export function inspectSQLite(buffer){
 const b=new Uint8Array(buffer),v=new DataView(buffer);
 const fail=()=>{throw new Error('Unsupported or inconsistent SQLite file');};
 const u16=p=>v.getUint16(p),u32=p=>v.getUint32(p);
 if(b.length<100||new TextDecoder().decode(b.slice(0,16))!=='SQLite format 3\0')fail();
 const pageSize=u16(16)===1?65536:u16(16),usable=pageSize-b[20];
 if(pageSize<512||pageSize>65536||(pageSize&(pageSize-1))||usable<480||b.length%pageSize)fail();
 const pages=b.length/pageSize,headerPages=u32(28),encoding=u32(56);
 if(u32(24)!==u32(92)||headerPages!==pages||![1,2,3].includes(encoding))fail();
 const decoder=new TextDecoder(encoding===1?'utf-8':encoding===2?'utf-16le':'utf-16be',{fatal:true});
 const readVar=(p,end)=>{
  let n=0n;
  for(let i=0;i<9;i++){
   if(p>=end)fail();
   const x=b[p++];n=(n<<BigInt(i===8?8:7))|BigInt(i===8?x:x&127);
   if(i===8||x<128)return [n,p];
  }fail();
 };
 const num=n=>{if(n>BigInt(Number.MAX_SAFE_INTEGER))fail();return Number(n);};
 function walk(root,visit){
  const seen=new Set(),stack=[root];let rows=0;
  while(stack.length){
   const page=stack.pop();
   if(!Number.isInteger(page)||page<1||page>pages||seen.has(page))fail();
   seen.add(page);
   const base=(page-1)*pageSize,end=base+usable,h=base+(page===1?100:0),kind=b[h];
   if(kind!==5&&kind!==13)fail();
   const count=u16(h+3),ptr=h+(kind===5?12:8),ptrEnd=ptr+count*2;
   if(ptrEnd>end)fail();
   if(kind===5)stack.push(u32(h+8));
   const cellSeen=new Set();
   for(let i=0;i<count;i++){
    const p=base+u16(ptr+i*2);
    if(p<ptrEnd||p>=end||cellSeen.has(p))fail();cellSeen.add(p);
    if(kind===5){if(p+4>=end)fail();stack.push(u32(p));readVar(p+4,end);}
    else{
     const [size,q]=readVar(p,end);const [,start]=readVar(q,end);
     const length=num(size),max=usable-35,min=Math.floor((usable-12)*32/255)-23;
     const candidate=min+(length-min)%(usable-4);
     const local=length<=max?length:candidate<=max?candidate:min;
     if(length<1||local<1||start+local+(local<length?4:0)>end)fail();
     rows++;
     if(visit){
      // Only schema rows need decoding; overflow schema is unsupported.
      if(local!==length)fail();
      visit(start,start+length);
     }
    }
   }
  }
  return rows;
 }
 const tables=new Map();
 walk(1,(start,end)=>{
  const [hs,q]=readVar(start,end),header=start+num(hs);
  if(header<q||header>end)fail();
  const types=[];let p=q;
  while(p<header){const [t,next]=readVar(p,header);types.push(num(t));p=next;}
  if(types.length!==5)fail();
  let data=header;const vals=[];
  for(const t of types){
   let len=t===0||t===8||t===9?0:t>=1&&t<=4?t:t===5?6:t===6||t===7?8:t>=12?Math.floor((t-12)/2):-1;
   if(len<0||data+len>end)fail();
   let val=null;
   if(t>=13&&t%2)val=decoder.decode(b.subarray(data,data+len));
   else if(t===8||t===9)val=t-8;
   else if(t>=1&&t<=6){let n=0n;for(let i=0;i<len;i++)n=(n<<8n)|BigInt(b[data+i]);val=num(BigInt.asIntN(len*8,n));}
   vals.push(val);data+=len;
  }
  if(data!==end)fail();
  if(vals[0]==='table'&&['dreams','dream_connections'].includes(vals[1])){
   if(tables.has(vals[1])||!Number.isInteger(vals[3])||vals[3]<2)fail();
   tables.set(vals[1],vals[3]);
  }
 });
 if(!tables.has('dreams'))fail();
 return {pageSize,pages,freelistPages:u32(36),dreamRows:walk(tables.get('dreams')),connectionRows:tables.has('dream_connections')?walk(tables.get('dream_connections')):null};
}
