// Local-only incident diagnostics. Never open a database or access file contents.
const $=id=>document.getElementById(id);
$('origin').textContent='Current origin: '+location.origin;
const MAX_ENTRIES=2000,MAX_DEPTH=16;
let report=null;
function errorName(e){return e?.name||'Error';}
async function inventory(){
 const result={version:2,origin:location.origin,secureContext:isSecureContext,crossOriginIsolated,storage:{},opfs:{status:'not inspected',entries:[],truncated:false,errors:[]},indexedDB:{status:'not inspected',databases:[]}};
 try{if(navigator.storage?.estimate){const s=await navigator.storage.estimate();result.storage.usage=s.usage??null;result.storage.quota=s.quota??null;}if(navigator.storage?.persisted)result.storage.persisted=await navigator.storage.persisted();}catch(e){result.storage.error=errorName(e);}
 try{
  if(!navigator.storage?.getDirectory)throw new DOMException('Unsupported','NotSupportedError');
  const root=await navigator.storage.getDirectory();
  let scanned=0;
  async function walk(dir,prefix,depth){
   if(depth>MAX_DEPTH){result.opfs.truncated=true;return;}
   for await(const entry of dir.values()){
    if(scanned>=MAX_ENTRIES){result.opfs.truncated=true;return;}
    scanned++;
    const path=prefix+'/'+entry.name;
    if(entry.kind==='directory'){result.opfs.entries.push({path,kind:'directory'});try{await walk(entry,path,depth+1);}catch(e){result.opfs.errors.push({path,error:errorName(e)});}}
    else{const item={path,kind:'file'};try{const f=await entry.getFile();item.bytes=f.size;item.lastModified=f.lastModified;}catch(e){item.error=errorName(e);}result.opfs.entries.push(item);}
    if(scanned>=MAX_ENTRIES){result.opfs.truncated=true;return;}
   }
  }
  await walk(root,'',0);result.opfs.status='enumerated';
 }catch(e){result.opfs.status=errorName(e);}
 try{if(typeof indexedDB?.databases!=='function')throw new DOMException('Unsupported','NotSupportedError');result.indexedDB.databases=(await indexedDB.databases()).map(d=>({name:d.name??null,version:d.version??null}));result.indexedDB.status='enumerated';}catch(e){result.indexedDB.status=errorName(e);}
 // Inspect only presence and lengths of known REM ORACLE keys; no values in report.
 result.webStorage={status:'not inspected',keyCount:null,privateDraftPresent:null,privateDraftCharacters:null,universePreferencesPresent:null,oracleKeyCount:null};
 try{
  const draft=localStorage.getItem('rem-oracle.private-draft.v1');
  result.webStorage.keyCount=localStorage.length;
  result.webStorage.privateDraftPresent=draft!==null;
  result.webStorage.privateDraftCharacters=draft?.length??0;
  result.webStorage.universePreferencesPresent=localStorage.getItem('rem-oracle.universe.preferences.v1')!==null;
  let count=0;for(let i=0;i<localStorage.length;i++){if(localStorage.key(i)?.startsWith('rem-oracle.'))count++;}
  result.webStorage.oracleKeyCount=count;
  result.webStorage.status='enumerated';
 }catch(e){result.webStorage.status=errorName(e);}
 result.context={standalone:matchMedia('(display-mode: standalone)').matches,fullscreen:matchMedia('(display-mode: fullscreen)').matches};
 return result;
}
$('scan').addEventListener('click',async()=>{const scan=$('scan');scan.disabled=true;$('copy').disabled=true;$('result').textContent='Inspecting metadata…';try{report=await inventory();$('result').textContent=JSON.stringify(report,null,2);$('copy').disabled=false;}catch(e){$('result').textContent='Inspection failed: '+errorName(e);}finally{scan.disabled=false;}});
$('copy').addEventListener('click',async()=>{if(!report)return;try{await navigator.clipboard.writeText(JSON.stringify(report,null,2));$('copy').textContent='Copied diagnostic metadata';}catch{ $('copy').textContent='Copy unavailable — select the report manually';}});
