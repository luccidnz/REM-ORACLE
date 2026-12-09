import {inspectSQLite} from './vault-record-inspector.mjs';
const $=id=>document.getElementById(id);
let report;
const meta=async(root,name)=>{
 try{const handle=await root.getFileHandle(name);const file=await handle.getFile();return {file,size:file.size,modified:file.lastModified};}
 catch(e){if(e.name==='NotFoundError')return null;throw e;}
};
const fingerprint=x=>x?{size:x.size,modified:x.modified}:null;
$('scan').onclick=async()=>{
 $('scan').disabled=true;$('copy').disabled=true;$('result').textContent='Inspecting…';
 report={version:1,origin:location.origin,standalone:matchMedia('(display-mode: standalone)').matches,status:'inconclusive'};
 try{
  const root=await navigator.storage.getDirectory();
  const names=['rem-oracle.db','rem-oracle.db-wal','rem-oracle.db-journal'];
  const first=await Promise.all(names.map(n=>meta(root,n)));
  report.files=first.map((x,i)=>({name:names[i],...fingerprint(x)}));
  if(!first[0])throw new Error('Database not found');
  if(first[1]?.size||first[2]?.size)throw new Error('Nonempty transaction sidecar; count not attempted');
  if(first[0].size>64*1024*1024)throw new Error('Database exceeds inspection limit');
  const bytes=await first[0].file.arrayBuffer();
  const last=await Promise.all(names.map(n=>meta(root,n)));
  if(JSON.stringify(first.map(fingerprint))!==JSON.stringify(last.map(fingerprint)))throw new Error('Storage changed during inspection');
  const second=await last[0].file.arrayBuffer();
  const a=new Uint8Array(bytes),b=new Uint8Array(second);
  if(a.length!==b.length||a.some((x,i)=>x!==b[i]))throw new Error('Database bytes changed during inspection');
  const final=await Promise.all(names.map(n=>meta(root,n)));
  if(JSON.stringify(last.map(fingerprint))!==JSON.stringify(final.map(fingerprint)))throw new Error('Storage changed during inspection');
  report.counts=inspectSQLite(bytes);report.status='main-file count only';
 }catch(e){report.reason=e instanceof Error?e.message:'Inspection unavailable';}
 finally{$('result').textContent=JSON.stringify(report,null,2);$('copy').disabled=false;$('scan').disabled=false;}
};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify(report,null,2));$('copy').textContent='Copied';}catch{$('copy').textContent='Select report manually';}};
