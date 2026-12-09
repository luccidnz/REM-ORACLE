// Frame intervals measure delivered frame cadence, not GPU execution time.
// Keep diagnostics local and bounded; never include dream content or IDs.
export function summariseFrameIntervals(samples:readonly number[]){
 const ms=samples.filter(v=>Number.isFinite(v)&&v>0).sort((a,b)=>a-b);
 if(!ms.length)return null;
 const mean=ms.reduce((s,v)=>s+v,0)/ms.length;
 const round=(v:number)=>Math.round(v*10)/10;
 return {count:ms.length,meanMs:round(mean),p95Ms:round(ms[Math.ceil(ms.length*.95)-1]!),maxMs:round(ms[ms.length-1]!),approxFps:round(1000/mean)};
}
export type FrameMetrics=NonNullable<ReturnType<typeof summariseFrameIntervals>>&{calls:number;triangles:number;geometries:number;textures:number;nodes:number;quality:string;adaptiveScale?:number};

// Scope samples to the actual rendered configuration, never export the scope
// key or any dream identity as part of the diagnostic measurement.
export type ScopedFrameSample={scope:string;sample:FrameMetrics};
export function currentFrameSample(value:ScopedFrameSample|null,scope:string){return value?.scope===scope?value.sample:null;}
