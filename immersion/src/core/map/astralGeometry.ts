import type {OrbAppearance} from './orbAppearance.js';
type P=[number,number,number];
export type AstralMesh={positions:number[];uvs:number[];sheets:number[];indices:number[]};
const tau=Math.PI*2;
export function astralMesh(a:OrbAppearance,quality:'high'|'balanced'|'battery'='balanced'):AstralMesh{
 const positions:number[]=[],uvs:number[]=[],sheets:number[]=[],indices:number[]=[];
 const steps=quality==='high'?32:quality==='balanced'?22:14;
 const sides=quality==='high'?10:quality==='balanced'?8:6;
 const vertex=(p:P,u:number,v:number,s:number)=>{positions.push(p[0]*a.spread,p[1]*a.stretch,p[2]);uvs.push(u,v);sheets.push(s);return positions.length/3-1;};
 const grid=(sheet:number,rows:number,cols:number,sample:(u:number,v:number)=>P)=>{const base=positions.length/3;for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){vertex(sample(i/rows,j/cols),i/rows,j/cols,sheet);if(i<rows&&j<cols){const k=base+i*(cols+1)+j;indices.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);}}};
 // A circular tubular cross-section following a genuine 3D curve.
 const tube=(sheet:number,path:(u:number)=>P,radius:(u:number)=>number)=>grid(sheet,steps,sides,(u,v)=>{
   const p=path(u),lo=path(Math.max(0,u-.001)),hi=path(Math.min(1,u+.001));
   const d=hi.map((n,i)=>n-lo[i]!) as P,dl=Math.hypot(...d)||1;
   const t=d.map(n=>n/dl) as P;
   const up:P=Math.abs(t[1])>.85?[1,0,0]:[0,1,0];
   const n:P=[t[1]*up[2]-t[2]*up[1],t[2]*up[0]-t[0]*up[2],t[0]*up[1]-t[1]*up[0]];
   const nl=Math.hypot(...n)||1;for(let k=0;k<3;k++)n[k]=n[k]!/nl;
   const b:P=[t[1]*n[2]-t[2]*n[1],t[2]*n[0]-t[0]*n[2],t[0]*n[1]-t[1]*n[0]];
   const r=radius(u),angle=tau*v;return p.map((x,k)=>x+r*(n[k]!*Math.cos(angle)+b[k]!*Math.sin(angle))) as P;
 });
 const crystal=(sheet:number,centre:P,rx:number,ry:number,rz:number,angle:number,n:number)=>{
   // Closed faceted bipyramid; duplicate face vertices deliberately for hard normals.
   const ring=(i:number):P=>{const t=angle+tau*i/n,k=1+.11*Math.sin(i*2.7+a.phase);return [centre[0]+Math.cos(t)*rx*k,centre[1]+ry*.12*Math.sin(i*2.2+a.phase),centre[2]+Math.sin(t)*rz*k];};
   const top:P=[centre[0]+rx*.27,centre[1]+ry,centre[2]-rz*.2],bottom:P=[centre[0]-rx*.13,centre[1]-ry*.64,centre[2]+rz*.16];
   for(let i=0;i<n;i++){const p=ring(i),q=ring(i+1);for(const [tip,x,y] of [[top,p,q],[bottom,q,p]] as P[][]){const b=vertex(tip!,.95,.5,sheet);vertex(x!,.24,0,sheet);vertex(y!,.24,1,sheet);indices.push(b,b+1,b+2);}}
 };
 switch(a.family){
  case 'veil':
   for(let s=0;s<3;s++)grid(s,steps,sides,(u,v)=>{const t=(u-.5)*2.5,angle=s*tau/3+.48*Math.sin(u*4+a.phase),w=(v-.5)*1.48*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.6);return [Math.cos(angle)*w+.32*Math.sin(t*1.9+a.phase),t+.17*Math.sin(v*Math.PI),Math.sin(angle)*w+.19*Math.sin(v*6+t*2+s)];});
   break;
  case 'helix':
   for(let s=0;s<3;s++)tube(s,u=>{const t=u*tau*1.48+a.phase+s*tau/3,r=.58+.14*Math.sin(u*Math.PI);return [r*Math.cos(t),(u-.5)*2.45,r*Math.sin(t)];},u=>.07+.085*Math.pow(Math.sin(Math.PI*u),.6));
   break;
  case 'calyx':
   crystal(0,[0,-.04,0],.48,1.27,.43,a.phase,6);
   for(let i=0;i<5;i++){const t=tau*i/5+a.phase;crystal(i+1,[.64*Math.cos(t),-.18+.25*Math.sin(t*2),.64*Math.sin(t)],.29,.72+.22*Math.cos(t),.29,t,5);}
   break;
  case 'rift':
   for(let i=0;i<5;i++){const t=tau*i/5+a.phase;crystal(i,[.83*Math.cos(t),.68*Math.sin(t*2+.6),.62*Math.sin(t)],.27+.10*Math.sin(t+1),.51+.18*Math.cos(t),.34,t,4);}
   tube(5,u=>[.22*Math.sin(u*8+a.phase),(u-.5)*1.4,.23*Math.cos(u*8+a.phase)],u=>.045+.025*Math.sin(u*Math.PI));
   break;
  case 'drift':
   for(let s=0;s<5;s++)tube(s,u=>{const t=a.phase+s*tau/5+u*2.8,r=.10+u*.93;return [Math.cos(t)*r+.52*u,(u-.5)*1.8+.16*Math.sin(t*2),Math.sin(t)*r];},u=>.016+.23*Math.pow(1-u,1.4));
   break;
 }
 return {positions,uvs,sheets,indices};
}
// Project actual mesh features rather than using a different family silhouette.
export function astralLines(a:OrbAppearance,max=100){
 const m=astralMesh(a,'battery'),segments:{x:number;y:number;length:number;angle:number;edge:boolean}[]=[];
 const edges=new Set<string>();const step=Math.max(1,Math.floor(m.indices.length/3/max));
 for(let i=0;i<m.indices.length&&segments.length<max;i+=3*step){
  const ia=m.indices[i]!,ib=m.indices[i+1]!,key=ia<ib?ia+':'+ib:ib+':'+ia;if(edges.has(key))continue;edges.add(key);
  const x=m.positions[ia*3]!,y=-m.positions[ia*3+1]!,dx=m.positions[ib*3]!-x,dy=-m.positions[ib*3+1]!-y;
  const length=Math.hypot(dx,dy);if(length<.002)continue;segments.push({x:x+dx/2,y:y+dy/2,length,angle:Math.atan2(dy,dx)*180/Math.PI,edge:i%2===0});
 }
 return segments;
}
