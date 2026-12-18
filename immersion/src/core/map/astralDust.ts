import {hashString} from '../../utils/hash.js';
import type {OrbAppearance} from './orbAppearance.js';
import {astralMesh} from './astralGeometry.js';

// A tiny nonuniform wake genuinely follows the dream's current sculpture.
// Sample the inexpensive battery mesh and distribute across its sheets. No
// separate abstract halo, no new GPU geometry or persistent dream fields.
export function astralDust(id:string,a:OrbAppearance,quality:'high'|'balanced'|'battery'){
 const count=quality==='high'?64:quality==='balanced'?32:0;
 if(!count)return [];
 const random=(i:number,channel:number)=>hashString(id+':dust:'+i+':'+channel)/4294967296;
 const mesh=astralMesh(a,'battery'),groups=new Map<number,number[]>();
 for(let i=0;i<mesh.sheets.length;i++){
  const sheet=mesh.sheets[i]!,members=groups.get(sheet)??[];
  members.push(i);groups.set(sheet,members);
 }
 const sheets=[...groups.values()];
 return Array.from({length:count},(_,i)=>{
  const group=sheets[i%sheets.length]!,vertex=group[Math.floor(random(i,0)*group.length)]!*3;
  const expansion=1.06+.18*random(i,1),jitter=.10+.10*random(i,2);
  let x=mesh.positions[vertex]!*expansion+jitter*(random(i,5)-.5)*2;
  let y=mesh.positions[vertex+1]!*expansion+jitter*(random(i,6)-.5)*2;
  let z=mesh.positions[vertex+2]!*expansion+jitter*(random(i,7)-.5)*2;
  // Preserve the previous local camera envelope, but taper the limit slightly
  // per particle to avoid hard planes of clipped points.
  const limit=1.35+.04*random(i,8);
  const scale=Math.min(1,1.90/Math.max(.001,Math.hypot(x,y,z)),limit/Math.max(.001,Math.abs(y)),limit/Math.max(.001,Math.abs(z)));
  x*=scale;y*=scale;z*=scale;
  return {x,y,z,weight:.22+.78*random(i,3),size:.52+.88*random(i,4)};
 });
}

// Same initial orientation as an individual/batched sculpture: Euler XYZ
// body rotation (Z then Y then X on a vector), then root yaw. This is a
// stable world-space starting pose, not a camera-facing particle billboard.
export function astralWakePose(p:{x:number;y:number;z:number},a:OrbAppearance){
 const rx=.11,ry=.18*Math.sin(a.phase),rz=a.tilt,yaw=a.phase*.24;
 const cz=Math.cos(rz),sz=Math.sin(rz),cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx),c=Math.cos(yaw),s=Math.sin(yaw);
 const x0=p.x*cz-p.y*sz,y0=p.x*sz+p.y*cz;
 const x1=x0*cy+p.z*sy,z1=-x0*sy+p.z*cy;
 const y2=y0*cx-z1*sx,z2=y0*sx+z1*cx;
 return {x:x1*c+z2*s,y:y2,z:-x1*s+z2*c};
}
