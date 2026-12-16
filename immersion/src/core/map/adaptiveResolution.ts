export type ResolutionState={scale:number;slow:number;fast:number};
export const initialResolution=():ResolutionState=>({scale:1,slow:0,fast:0});
// Five-second sustained windows; never react to one isolated slow frame.
// No changes to node count, selection, geometry, camera or stored preferences.
export function adaptResolution(state:ResolutionState,approxFps:number):ResolutionState{
 if(!Number.isFinite(approxFps)||approxFps<=0)return state;
 const slow=approxFps<22?state.slow+1:0;
 const fast=approxFps>48?state.fast+1:0;
 if(slow>=2)return {scale:Math.max(.55,Math.round((state.scale-.15)*100)/100),slow:0,fast:0};
 if(fast>=4)return {scale:Math.min(1,Math.round((state.scale+.10)*100)/100),slow:0,fast:0};
 return {...state,slow,fast};
}
export function scaledDpr(base:number,scale:number){return Math.min(base,Math.max(.65,base*scale));}

// Native GL surfaces have platform-controlled pixel density. Reduce only
// ambient effects, never the set of dream sculptures or their connections.
export function nativeAtmosphereBudget(octaves:number,pulses:number,scale:number){
 const factor=Math.max(.55,Math.min(1,Number.isFinite(scale)?scale:1));
 return {octaves:Math.max(1,Math.min(octaves,Math.ceil(octaves*factor))),pulses:Math.max(0,Math.floor(pulses*factor))};
}

// Only the static overview batch is simplified after sustained load has
// already reduced the adaptive scale. Manual quality and comparison retain
// the baseline. Focused sculptures and resonating neighbours are independent.
export function adaptiveBatchQuality(quality:'high'|'balanced'|'battery',mode:'auto'|'high'|'balanced'|'battery',scale:number,comparison:boolean){
 return mode==='auto'&&!comparison&&quality==='balanced'&&Number.isFinite(scale)&&scale<=.70?'battery':quality;
}
