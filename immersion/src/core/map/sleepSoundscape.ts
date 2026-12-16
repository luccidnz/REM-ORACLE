// Pure wall-clock envelope; no dependency on the playback position or loop length.
export const SLEEP_TIMERS=[15,30,45,60,0] as const;
export type SleepMinutes=typeof SLEEP_TIMERS[number];
export const SLEEP_VOLUMES=[.08,.16,.28] as const;
export const SLEEP_FADE_IN_MS=8000;
export const SLEEP_FADE_OUT_MS=20000;
const clamp=(x:number)=>Number.isFinite(x)?Math.max(0,Math.min(1,x)):0;
const smooth=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
export function sleepEnvelope(volume:number,started:number,deadline:number|null,now:number){
 const elapsed=now-started;
 const remaining=deadline===null?Infinity:deadline-now;
 if(!Number.isFinite(elapsed)||elapsed<0||remaining<=0)return {gain:0,expired:remaining<=0};
 const gain=Math.min(.28,clamp(volume))*smooth(elapsed/SLEEP_FADE_IN_MS)*(deadline===null?1:smooth(remaining/SLEEP_FADE_OUT_MS));
 return {gain,expired:false};
}
