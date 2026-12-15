// Pure visible-time accumulator. A suspended timer cannot skip the opening.
export const OPENING_DURATION_MS=9000;
export function openingTick(elapsed:number,delta:number,visible:boolean){
 const prior=Number.isFinite(elapsed)?Math.max(0,Math.min(OPENING_DURATION_MS,elapsed)):0;
 const step=visible&&Number.isFinite(delta)?Math.max(0,Math.min(250,delta)):0;
 return Math.min(OPENING_DURATION_MS,prior+step);
}
export function openingStage(elapsed:number,count:number){
 const steps=Number.isFinite(count)?Math.max(1,Math.floor(count)):1;
 const progress=Number.isFinite(elapsed)?Math.max(0,Math.min(1,elapsed/OPENING_DURATION_MS)):0;
 return Math.min(steps-1,Math.floor(progress*steps));
}
