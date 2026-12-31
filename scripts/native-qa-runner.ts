// One active run across screen remounts. A stopped run drains the current native
// operation before releasing the lock, so retries cannot queue more KDF calls.
export type Result={label:string;ms:number;ok:boolean};
export type Probe=readonly [string,(active:()=>boolean)=>Promise<boolean>];
export type Snapshot={label:string;results:Result[];busy:boolean};
let locked=false;
export async function runChecks(checks:Probe[],signal:AbortSignal,report:(state:Snapshot)=>void,timeoutMs=30000){
 if(locked){report({busy:false,label:'Previous check is finishing. Try again shortly.',results:[]});return;}
 locked=true;
 const results:Result[]=[];
 let timedOut=false;
 const active=()=>!signal.aborted&&!timedOut;
 const publish=(label:string,busy:boolean)=>report({label,busy,results:[...results]});
 const stopping=()=>publish('Stopping after the current operation…',true);
 signal.addEventListener('abort',stopping);
 try{
  for(const [name,probe] of checks){
   if(!active())break;
   publish('Check '+(results.length+1)+' of '+checks.length+' · '+name,true);
   await new Promise<void>(resolve=>setTimeout(resolve,32));
   if(!active())break;
   const start=Date.now();
   let timer:ReturnType<typeof setTimeout>|undefined;
   let ok=false;
   try{
    ok=await Promise.race([probe(active),new Promise<boolean>(resolve=>{
     timer=setTimeout(()=>{timedOut=true;resolve(false);},timeoutMs);
    })]);
   }catch{/* Never expose native errors or input values. */}
   finally{clearTimeout(timer);}
   if(signal.aborted)break;
   results.push({label:name,ok,ms:Date.now()-start});
   if(timedOut)break;
  }
  publish(signal.aborted?'Stopped':timedOut?'Check timed out · stopped':results.every(r=>r.ok)?'All checks passed':'Finished with failures',false);
 }finally{signal.removeEventListener('abort',stopping);locked=false;}
}
