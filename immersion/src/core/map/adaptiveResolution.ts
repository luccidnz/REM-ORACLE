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
