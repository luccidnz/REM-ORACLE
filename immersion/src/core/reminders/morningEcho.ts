export const ECHO_PREFIX='rem-oracle.morning-echo.v1.';
export const ECHO_TEST_ID=ECHO_PREFIX+'test';
export const ECHO_TITLE='The Morning Echo';
export const ECHO_MESSAGE='Before the waking world settles in, what remains of your dreams? Even a fragment is worth remembering.';
export type EchoPreferences={enabled:boolean;hour:number;minute:number;days:number[];sound:boolean;message:string};
export const ECHO_DAYS=[{day:2,label:'Mon'},{day:3,label:'Tue'},{day:4,label:'Wed'},{day:5,label:'Thu'},{day:6,label:'Fri'},{day:7,label:'Sat'},{day:1,label:'Sun'}] as const;
export const defaultEcho=():EchoPreferences=>({enabled:false,hour:7,minute:0,days:[1,2,3,4,5,6,7],sound:false,message:ECHO_MESSAGE});
export function validEchoTime(hour:number,minute:number){return Number.isInteger(hour)&&hour>=0&&hour<24&&Number.isInteger(minute)&&minute>=0&&minute<60;}
export function parseEcho(raw:string|null):EchoPreferences{
 const fallback=defaultEcho();
 try{const v=JSON.parse(raw??'null');if(!v||typeof v!=='object')return fallback;
 const days:number[]=Array.isArray(v.days)?[...new Set<number>(v.days.filter((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=1&&n<=7))].sort((a,b)=>a-b):fallback.days;
 const time=validEchoTime(v.hour,v.minute);
 return {enabled:v.enabled===true&&time&&days.length>0,hour:time?v.hour:fallback.hour,minute:time?v.minute:fallback.minute,days,sound:v.sound===true,message:typeof v.message==='string'&&v.message.trim()?v.message.trim().slice(0,180):ECHO_MESSAGE};
 }catch{return fallback;}
}
export function echoPlan(value:EchoPreferences){
 const p=parseEcho(JSON.stringify(value));if(!p.enabled)return [];
 return p.days.map(weekday=>({identifier:ECHO_PREFIX+weekday,weekday,hour:p.hour,minute:p.minute,sound:p.sound,message:p.message}));
}
export function isEchoId(id:string){return /^rem-oracle\.morning-echo\.v1\.[1-7]$/.test(id);}
export function echoTime(value:EchoPreferences){return String(value.hour).padStart(2,'0')+':'+String(value.minute).padStart(2,'0');}
export function parseEchoTime(value:string){const m=/^(\d{1,2}):(\d{2})$/.exec(value.trim());if(!m)return null;const hour=Number(m[1]),minute=Number(m[2]);return validEchoTime(hour,minute)?{hour,minute}:null;}
export type EchoStatus={preferences:EchoPreferences;scheduled:number;available:boolean;permission:boolean;notice:string};
export type EchoScheduler={list:()=>Promise<string[]>;cancel:(id:string)=>Promise<void>;schedule:(item:ReturnType<typeof echoPlan>[number])=>Promise<void>};
// Never cancel other notifications, never accumulate duplicate weekly requests.
// Cancellation or scheduling failures surface to caller; cleanup is best effort.
export async function clearEchoSchedule(scheduler:EchoScheduler){
 for(const id of (await scheduler.list()).filter(isEchoId))await scheduler.cancel(id);
}
export async function replaceEchoSchedule(scheduler:EchoScheduler,value:EchoPreferences){
 await clearEchoSchedule(scheduler);
 try{for(const item of echoPlan(value))await scheduler.schedule(item);}
 catch(error){await clearEchoSchedule(scheduler).catch(()=>undefined);throw error;}
}

export function shouldOpenEcho(input:{ready:boolean;onboarded:boolean;pathname:string;identifier:string;kind:unknown;defaultAction:boolean}){return input.ready&&input.onboarded&&input.pathname!=='/'&&input.pathname!=='/onboarding'&&input.defaultAction&&isEchoNotification(input.identifier,input.kind);}
export function matchingEchoSchedule(value:EchoPreferences,ids:readonly string[]){const expected=echoPlan(value).map(p=>p.identifier).sort();const actual=ids.filter(isEchoId).sort();return actual.length===expected.length&&actual.every((id,i)=>id===expected[i]);}

export function isEchoNotification(identifier:string,kind:unknown){return (isEchoId(identifier)&&kind==='morning-echo')||(identifier===ECHO_TEST_ID&&kind==='morning-echo-test');}
export function echoTestContent(value:EchoPreferences){const p=parseEcho(JSON.stringify(value));return {title:ECHO_TITLE+' · test',body:p.message,sound:p.sound?'default' as const:false as const,data:{kind:'morning-echo-test',sound:p.sound}};}
