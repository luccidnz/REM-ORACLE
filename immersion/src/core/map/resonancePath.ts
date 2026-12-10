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
