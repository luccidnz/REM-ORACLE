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
 const cross=(a:P,b:P):P=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=(a:P):P=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d) as P;};
 const dot=(a:P,b:P)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const tube=(sheet:number,path:(u:number)=>P,radius:(u:number)=>number)=>{
   // Transport the normal along the path rather than switching the up vector
   // at a threshold. This avoids suddenly twisted ring seams.
   let previous:P|null=null;
   const frames=Array.from({length:steps+1},(_,i)=>{
     const u=i/steps,p=path(u),lo=path(Math.max(0,u-.001)),hi=path(Math.min(1,u+.001));
     const tangent=unit(hi.map((v,j)=>v-lo[j]!) as P);
     const up:P=Math.abs(tangent[1])>.85?[1,0,0]:[0,1,0];
     const projected=previous?previous.map((v,j)=>v-dot(previous!,tangent)*tangent[j]!) as P:cross(tangent,up);
     const n=unit(Math.hypot(...projected)<.0001?cross(tangent,up):projected);
     const b=unit(cross(tangent,n));previous=n;
     return {p,n,b,r:radius(u)};
   });
   grid(sheet,steps,sides,(u,v)=>{
     const {p,n,b,r}=frames[Math.round(u*steps)]!,angle=tau*v;
     return p.map((x,k)=>x+r*(n[k]!*Math.cos(angle)+b[k]!*Math.sin(angle))) as P;
   });
 };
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
 const m=astralMesh(a,'battery'),limit=Math.max(0,Math.min(150,Math.floor(Number.isFinite(max)?max:0)));
 const yaw=.38+a.phase*.19,cy=Math.cos(yaw),sy=Math.sin(yaw),tilt=a.tilt,ct=Math.cos(tilt),st=Math.sin(tilt);
 const projected=Array.from({length:m.positions.length/3},(_,i)=>{
   const x=m.positions[i*3]!*cy+m.positions[i*3+2]!*sy,y=m.positions[i*3+1]!;
   return [x*ct-y*st,-(x*st+y*ct)] as [number,number];
 });
 const extent=Math.max(1.65,...projected.flatMap(p=>p.map(Math.abs)));
 const scale=1.65/extent;
 const edges=new Map<string,{ia:number;ib:number;sheet:number;front:number;back:number}>();
 for(let i=0;i<m.indices.length;i+=3){
   const ids=[m.indices[i]!,m.indices[i+1]!,m.indices[i+2]!];
   const [p,q,r]=ids.map(j=>projected[j]!);
   const area=(q![0]-p![0])*(r![1]-p![1])-(q![1]-p![1])*(r![0]-p![0]);
   for(let j=0;j<3;j++){
     const ia=ids[j]!,ib=ids[(j+1)%3]!,key=ia<ib?ia+':'+ib:ib+':'+ia;
     const e=edges.get(key)??{ia,ib,sheet:m.sheets[ia]!,front:0,back:0};
     if(area>=0)e.front++;else e.back++;edges.set(key,e);
   }
 }
 type Segment={x:number;y:number;length:number;angle:number;edge:boolean};
 const buckets=new Map<number,{outline:Segment[];detail:Segment[]}>();
 for(const e of edges.values()){
   const [x,y]=projected[e.ia]!,[bx,by]=projected[e.ib]!,dx=bx-x,dy=by-y,length=Math.hypot(dx,dy)*scale;
   if(length<.018)continue;
   const edge=e.front+e.back===1||Boolean(e.front&&e.back);
   const segment={x:(x+dx/2)*scale,y:(y+dy/2)*scale,length,angle:Math.atan2(dy,dx)*180/Math.PI,edge};
   const bucket=buckets.get(e.sheet)??{outline:[],detail:[]};
   (edge?bucket.outline:bucket.detail).push(segment);buckets.set(e.sheet,bucket);
 }
 // Allocate across every component, prioritising the outline rather than
 // rendering only the early triangles of the first component.
 const lists=[...buckets.values()],segments:Segment[]=[];
 const evenly=(items:Segment[],n:number)=>Array.from({length:Math.min(items.length,n)},(_,i)=>items[Math.floor((i+.5)*items.length/Math.min(items.length,n))]!);
 for(let i=0;i<lists.length;i++){
   const quota=Math.floor(limit/lists.length)+(i<limit%lists.length?1:0);
   const b=lists[i]!,out=evenly(b.outline,Math.ceil(quota*.7));
   segments.push(...out,...evenly(b.detail,quota-out.length));
 }
 return segments;
}
