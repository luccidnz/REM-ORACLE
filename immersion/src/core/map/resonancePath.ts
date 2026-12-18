type Point={x:number;y:number;z:number};
export function resonanceCurve(a:Point,b:Point,id:string){
 // Deterministic direction-independent bend, with a perpendicular horizontal
 // component and an arch. Endpoint positions remain exact.
 let hash=2166136261;
 for(let i=0;i<id.length;i++)hash=Math.imul(hash^id.charCodeAt(i),16777619);
 const sign=(hash>>>0)%2===0?1:-1;
 const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
 const length=Math.hypot(dx,dy,dz);
 const horizontal=Math.hypot(dx,dz);
 // Canonical orientation ensures reversing endpoints traces the same curve.
 const direction=(dx||dy||dz)>=0?1:-1;
 const nx=horizontal>1e-6?-dz/horizontal*direction:1,nz=horizontal>1e-6?dx/horizontal*direction:0;
 const lift=Math.min(length*.11,.85),bend=Math.min(length*.09,.62)*sign;
 return (progress:number):Point=>{
  const t=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));
  if(t===0)return {...a};if(t===1)return {...b};
  const envelope=4*t*(1-t);
  return {x:a.x+dx*t+nx*bend*envelope,y:a.y+dy*t+lift*envelope,z:a.z+dz*t+nz*bend*envelope};
 };
}
export function resonanceLight(t:number){
 const envelope=Math.sin(Math.PI*Math.max(0,Math.min(1,t)));
 return .34+.66*Math.pow(Math.max(0,envelope),.72);
}

const safeUnit=(value:number)=>Math.max(0,Math.min(1,Number.isFinite(value)?value:0));
export function advancePulseAge(age:number,delta:number){
 return Math.max(0,Number.isFinite(age)?age:0)+Math.max(0,Math.min(.1,Number.isFinite(delta)?delta:0));
}
export function resonancePulseProgress(score:number,index:number,focused:boolean,reverse:boolean,age:number,time:number){
 const strength=safeUnit(score),safeAge=Math.max(0,Number.isFinite(age)?age:0),safeTime=Math.max(0,Number.isFinite(time)?time:0);
 const phase=focused?safeAge*(.68+strength*.18):safeTime*(.08+strength*.14)+Math.max(0,Number.isFinite(index)?index:0)*.127;
 const progress=Number.isFinite(phase)?phase%1:0;
 return reverse?1-progress:progress;
}
export function resonancePulseRadius(focused:boolean,t:number){
 return (focused?.052:.028)+Math.sin(safeUnit(t)*Math.PI)*.024;
}

// Fade into and out of the sculpture, instead of visibly teleporting from
// one end of a connection to the other when a travelling pulse repeats.
export function resonancePulseOpacity(t:number){
 const x=safeUnit(t),edge=Math.min(1,Math.min(x,1-x)*12);
 return edge*edge*(3-2*edge);
}

// Atmospheric ribbons enhance a bounded set of existing semantic edges.
// The original edge field remains complete, including every unenhanced link.
type RibbonEdge={id:string;fromDreamId:string;toDreamId:string;score:number};
export function resonanceRibbonPlan<T extends RibbonEdge>(edges:readonly T[],selectedId:string|null,quality:'high'|'balanced'|'battery',sceneCount:number):T[]{
 if(quality==='battery')return [];
 const focused=Boolean(selectedId),dense=sceneCount>=50;
 const cap=focused?(quality==='high'?12:7):dense?(quality==='high'?3:2):(quality==='high'?9:5);
 const best=new Map<string,T>();
 for(const edge of edges){
  if(!Number.isFinite(edge.score)||edge.fromDreamId===edge.toDreamId)continue;
  if(focused&&edge.fromDreamId!==selectedId&&edge.toDreamId!==selectedId)continue;
  const key=JSON.stringify([edge.fromDreamId,edge.toDreamId].sort()),old=best.get(key);
  if(!old||edge.score>old.score||(edge.score===old.score&&edge.id.localeCompare(old.id)<0))best.set(key,edge);
 }
 return [...best.values()].sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,cap);
}
export function resonanceRibbonWidth(score:number,progress:number,focused:boolean){
 const strength=safeUnit(score),t=safeUnit(progress),envelope=Math.pow(Math.max(0,Math.sin(Math.PI*t)),.7);
 return .012+envelope*(focused?.17:.105)*(.55+.45*strength);
}
