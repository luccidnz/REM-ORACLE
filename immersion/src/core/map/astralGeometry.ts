import type {OrbAppearance} from './orbAppearance.js';
type P=[number,number,number];
export type AstralMesh={positions:number[];uvs:number[];sheets:number[];indices:number[];seams:[number,number][]};
const tau=Math.PI*2;
export function astralMesh(a:OrbAppearance,quality:'high'|'balanced'|'battery'='balanced'):AstralMesh{
 const positions:number[]=[],uvs:number[]=[],sheets:number[]=[],indices:number[]=[],seams:[number,number][]=[];
 const character=.5+.5*Math.sin(a.phase*2.37+a.tilt*4.1);
 const asymmetry=.5+.5*Math.cos(a.phase*1.71+a.spread*3.2);
 // Distinct ID-derived negative space and curvature; all quality levels
 // use the same continuous shape, including its journal seal projection.
 const bend=(character-.5)*.58;
 const twist=(asymmetry-.5)*.65;
 // A height-dependent rotation preserves radius exactly, unlike additive shear.
 const torsion=(character-.5)*.48;
 const depthArc=(asymmetry-.5)*.28;
 const steps=quality==='high'?32:quality==='balanced'?22:14;
 const sides=quality==='high'?10:quality==='balanced'?8:6;
 // Fixed family scale preserves the silhouette at every LOD. These two
 // wide families need a little more headroom for the overview camera.
 const familyScale=a.family==='drift'?.92:a.family==='rift'?.97:1;
 const vertex=(p:P,u:number,v:number,s:number)=>{const y=p[1],x=p[0]*a.spread*familyScale,z=p[2]*familyScale;const angle=torsion*y+depthArc*Math.sin(y*1.35),c=Math.cos(angle),sine=Math.sin(angle);positions.push(x*c-z*sine,y*a.stretch*familyScale,x*sine+z*c);uvs.push(u,v);sheets.push(s);return positions.length/3-1;};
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
   const base=positions.length/3;
   grid(sheet,steps,sides,(u,v)=>{
     const {p,n,b,r}=frames[Math.round(u*steps)]!,angle=tau*v;
     return p.map((x,k)=>x+r*(n[k]!*Math.cos(angle)+b[k]!*Math.sin(angle))) as P;
   });
   // UVs stay split, but the geometric normals at the closed seam must agree.
   for(let i=0;i<=steps;i++)seams.push([base+i*(sides+1),base+i*(sides+1)+sides]);
 };
 const crystal=(sheet:number,centre:P,rx:number,ry:number,rz:number,angle:number,n:number)=>{
   // Closed faceted bipyramid; duplicate face vertices deliberately for hard normals.
   const ring=(index:number):P=>{const i=index%n,t=angle+tau*i/n,k=1+.11*Math.sin(i*2.7+a.phase);return [centre[0]+Math.cos(t)*rx*k,centre[1]+ry*.12*Math.sin(i*2.2+a.phase),centre[2]+Math.sin(t)*rz*k];};
   const top:P=[centre[0]+rx*.27,centre[1]+ry,centre[2]-rz*.2],bottom:P=[centre[0]-rx*.13,centre[1]-ry*.64,centre[2]+rz*.16];
   for(let i=0;i<n;i++){const p=ring(i),q=ring(i+1);for(const [tip,x,y] of [[top,p,q],[bottom,q,p]] as P[][]){const b=vertex(tip!,.95,.5,sheet);vertex(x!,.24,0,sheet);vertex(y!,.24,1,sheet);indices.push(b,b+1,b+2);}}
 };
 switch(a.family){
  case 'veil':
   for(let s=0;s<3;s++)grid(s,steps,sides,(u,v)=>{const t=(u-.5)*2.5,angle=s*tau/3+(.38+.32*character)*Math.sin(u*4+a.phase)+twist*(u-.5)+.22*Math.sin(u*7+s*1.7+a.phase),w=(v-.5)*(1.26+.42*asymmetry)*Math.pow(Math.max(0,Math.sin(Math.PI*u)),.6)*(1+.15*Math.sin(u*11+s*2+a.phase));const fold=.12*Math.sin(v*8+u*9+s+a.phase)*Math.sin(Math.PI*u);return [Math.cos(angle)*w+.32*Math.sin(t*1.9+a.phase)+bend*t*t*.3,t+(.12+.12*character)*Math.sin(v*Math.PI)+fold,Math.sin(angle)*w+.19*Math.sin(v*6+t*2+s)+fold*Math.cos(angle)];});
   break;
  case 'helix':
   for(let s=0;s<3;s++)tube(s,u=>{const t=u*tau*(1.24+.46*character)+a.phase+s*tau/3+.24*Math.sin(u*8+a.phase+s),r=.45+(.20+.18*asymmetry)*Math.sin(u*Math.PI)+.095*Math.sin(u*9+s*2+a.phase)*Math.sin(Math.PI*u);return [r*Math.cos(t)+bend*Math.sin(Math.PI*u),(u-.5)*2.45+.09*Math.sin(t*1.7),r*Math.sin(t)+twist*Math.sin(Math.PI*u*2)*.4];},u=>.055+(.07+.055*character)*Math.pow(Math.sin(Math.PI*u),.6)*(.82+.18*Math.cos(u*12+s*2+a.phase)));
   break;
  case 'calyx':
   crystal(0,[0,-.04,0],.43+.10*character,1.15+.24*asymmetry,.43,a.phase,6);
   for(let i=0;i<5;i++){const t=tau*i/5+a.phase+twist*Math.sin(i*2.4);crystal(i+1,[(.53+.15*asymmetry)*Math.cos(t),-.18+(.18+.18*character)*Math.sin(t*2),(.53+.15*asymmetry)*Math.sin(t)],.24+.09*character,.72+.22*Math.cos(t),.29,t,5);}
   break;
  case 'rift':
   for(let i=0;i<5;i++){const t=tau*i/5+a.phase+twist*Math.sin(i*2.2);crystal(i,[(.72+.16*character)*Math.cos(t),(.54+.24*asymmetry)*Math.sin(t*2+.6+a.tilt),(.55+.17*asymmetry)*Math.sin(t)],.27+.10*Math.sin(t+1),.51+.18*Math.cos(t),.34,t,4);}
   tube(5,u=>[.22*Math.sin(u*8+a.phase),(u-.5)*1.4,.23*Math.cos(u*8+a.phase)],u=>.045+.025*Math.sin(u*Math.PI));
   break;
  case 'drift':
   for(let s=0;s<5;s++)tube(s,u=>{const t=a.phase+s*tau/5+u*(2.2+1.2*character)+.36*Math.sin(u*6+s*1.4+a.phase),r=.10+u*(.83+.19*asymmetry)*(.91+.09*Math.sin(s*2.1+a.phase+u*7));return [Math.cos(t)*r+(.24+.5*bend)*u,(u-.5)*1.8+(.12+.13*asymmetry)*Math.sin(t*2)+.13*Math.sin(s+u*7)*u,Math.sin(t)*r+.65*twist*u*u];},u=>.016+.23*Math.pow(1-u,1.4)*(.80+.20*Math.cos(s+u*8+a.phase)));
   break;
 }
 return {positions,uvs,sheets,indices,seams};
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

// Merge only explicitly paired seam normals; preserve crystal facet edges and UVs.
export function smoothAstralSeams(normals:Float32Array|number[],seams:readonly (readonly [number,number])[]){
 for(const [a,b] of seams){const i=a*3,j=b*3,x=normals[i]!+normals[j]!,y=normals[i+1]!+normals[j+1]!,z=normals[i+2]!+normals[j+2]!,d=Math.hypot(x,y,z);if(!Number.isFinite(d)||d<1e-8)continue;normals[i]=normals[j]=x/d;normals[i+1]=normals[j+1]=y/d;normals[i+2]=normals[j+2]=z/d;}return normals;
}

export function astralEngraving(a:OrbAppearance){
 const lines=astralLines(a,48);
 return lines.filter(l=>l.edge).map(l=>({x:.5+l.x/3.8,y:.5+l.y/3.8,length:l.length/3.8,angle:l.angle}));
}
