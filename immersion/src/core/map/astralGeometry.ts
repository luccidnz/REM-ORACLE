import type {OrbAppearance} from './orbAppearance.js';
type P=[number,number,number];
export type AstralMesh={positions:number[];uvs:number[];sheets:number[];indices:number[];seams:[number,number][]};
const tau=Math.PI*2;
// Render-only revision marker; never written into a dream or vault.
export const ASTRAL_FORM_REVISION=2;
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
 // ID-specific continuous curvature; preserve family, palette, LOD and
 // centre while making siblings less like repeated copies of one sculpture.
 const signature=Math.sin(a.phase*3.17+a.tilt*7.1);
 const flare=.5+.5*Math.cos(a.phase*5.13+a.spread*2.9);
 const fracture=.5+.5*Math.sin(a.phase*4.73+a.stretch*8.2);
 const asymFlow=Math.sin(a.phase*2.19+a.spread*5.7);
 const steps=quality==='high'?32:quality==='balanced'?22:14;
 const sides=quality==='high'?10:quality==='balanced'?8:6;
 // Fixed family scale preserves the silhouette at every LOD. These two
 // wide families need a little more headroom for the overview camera.
 const familyScale=a.family==='drift'?.90:a.family==='rift'?.95:a.family==='veil'?.88:1;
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
     const u=i/steps,p=path(i===steps?0:u),lo=path((u-.001+1)%1),hi=path((u+.001)%1);
     const tangent=unit(hi.map((v,j)=>v-lo[j]!) as P);
     const up:P=Math.abs(tangent[1])>.85?[1,0,0]:[0,1,0];
     const projected=previous?previous.map((v,j)=>v-dot(previous!,tangent)*tangent[j]!) as P:cross(tangent,up);
     const n=unit(Math.hypot(...projected)<.0001?cross(tangent,up):projected);
     const b=unit(cross(tangent,n));previous=n;
     return {p,n,b,r:radius(u)};
   });
   // Close the transported braid frame by distributing residual roll.
   const first=frames[0]!,last=frames[steps]!;
   const correction=Math.atan2(dot(first.n,last.b),dot(first.n,last.n));
   const base=positions.length/3;
   grid(sheet,steps,sides,(u,v)=>{
     const {p,n,b,r}=frames[Math.round(u*steps)]!,angle=tau*v+correction*u;
     return p.map((x,k)=>x+r*(n[k]!*Math.cos(angle)+b[k]!*Math.sin(angle))) as P;
   });
   // UVs stay split, but the geometric normals at the closed seam must agree.
   for(let i=0;i<=steps;i++)seams.push([base+i*(sides+1),base+i*(sides+1)+sides]);
   for(let j=0;j<=sides;j++)seams.push([base+j,base+steps*(sides+1)+j]);
 };
 const crystal=(sheet:number,centre:P,rx:number,ry:number,rz:number,angle:number,n:number)=>{
   // Closed faceted bipyramid; duplicate face vertices deliberately for hard normals.
   const ring=(index:number):P=>{const i=index%n,t=angle+tau*i/n,k=1+.11*Math.sin(i*2.7+a.phase);return [centre[0]+Math.cos(t)*rx*k,centre[1]+ry*.12*Math.sin(i*2.2+a.phase),centre[2]+Math.sin(t)*rz*k];};
   const top:P=[centre[0]+rx*.27,centre[1]+ry,centre[2]-rz*.2],bottom:P=[centre[0]-rx*.13,centre[1]-ry*.64,centre[2]+rz*.16];
   for(let i=0;i<n;i++){const p=ring(i),q=ring(i+1);for(const [tip,x,y] of [[top,p,q],[bottom,q,p]] as P[][]){const b=vertex(tip!,.95,.5,sheet);vertex(x!,.24,0,sheet);vertex(y!,.24,1,sheet);indices.push(b,b+1,b+2);}}
 };
 // Renaissance forms retain ID palette, family assignment and centre, while
 // replacing the former ornamental silhouettes with continuous spatial structures.
 const blade=(sheet:number,path:(u:number)=>P,width:(u:number)=>number,roll:number)=>{
  let previous:P|null=null;
  const frames=Array.from({length:steps+1},(_,i)=>{
   const u=i/steps,p=path(u),lo=path(Math.max(0,u-.001)),hi=path(Math.min(1,u+.001));
   const t=unit(hi.map((x,j)=>x-lo[j]!) as P);
   const ref:P=Math.abs(t[1])>.85?[1,0,0]:[0,1,0];
   const projected=previous?previous.map((x,j)=>x-dot(previous!,t)*t[j]!) as P:cross(t,ref);
   const n=unit(Math.hypot(...projected)<.0001?cross(t,ref):projected),b=unit(cross(t,n));
   previous=n;return {p,n,b};
  });
  grid(sheet,steps,sides,(u,v)=>{
   const {p,n,b}=frames[Math.round(u*steps)]!;
   const angle=roll+u*2.7+a.phase*.3+.28*asymFlow*Math.sin(u*tau+sheet);
   const w=(v-.5)*2*width(u)*(1+.16*signature*Math.sin(u*tau+sheet)*(2*v-1)),fold=(.10+.06*fracture)*Math.sin(v*Math.PI*2)*Math.sin(u*Math.PI);
   return p.map((x,j)=>x+w*(n[j]!*Math.cos(angle)+b[j]!*Math.sin(angle))+fold*b[j]!) as P;
  });
 };
 // Liminal Atelier II / living relics. The five silhouettes are different
 // spatial organisms, not variations of a ribbon. These profiles only reshape
 // the existing geometry budget; family, palette, ID and stored centre stay put.
 // Use appearance-derived asymmetry continuously so siblings remain recognisable.
 switch(a.family){
  case 'veil': {
   // A pair of arching sail membranes, separated by a scalloped aperture.
   // One side is longer, the counter-sail folds in the opposite spatial plane.
   for(let s=0;s<2;s++)grid(s,steps,sides,(u,v)=>{
    const side=s===0?1:-1, w=(v-.5)*2, q=u*Math.PI;
    const taper=Math.pow(Math.sin(q),.72);
    const sweep=(u-.5)*(1.4+.42*signature)+.21*side*Math.sin(q);
    const cx=side*(.30+.42*taper)+.22*asymFlow*(u-.5);
    const cy=(u-.5)*(2.25+(s===0?.25:-.14)*flare)+.12*side*Math.sin(q);
    const cz=side*(.16+.38*Math.sin(q+.29*signature))+.20*Math.sin(sweep*2);
    const span=(.065+(.66+.09*flare)*taper)*(s===0?1:.85);
    // A curved cross section opens like silk in a crosswind; no flat billboard.
    const curl=side*(.48+.72*u+.30*w)+.24*signature;
    const scallop=.08*Math.sin(q*5+side*1.5+a.phase)*taper;
    return [cx+w*span*Math.cos(curl)+scallop*w,cy+.18*w*taper+.15*w*w*side*taper,cz+w*span*Math.sin(curl)+.17*(1-w*w)*taper];
   });
   // The fine counter-current traces the gap without filling it.
   blade(2,u=>[.23*Math.sin(u*5.2+a.phase),(u-.5)*2.35,.38*Math.cos(u*4.2+a.phase)],u=>.025+.095*Math.sin(Math.PI*u),.55);
   break;
  }
  case 'helix': {
   // An elongated braided orbit with a clear, asymmetric inner void. Three
   // interwoven closed fibres share a path but sweep different 3D phases.
   // The path and radius are periodic, retaining transported tube seams.
   for(let s=0;s<3;s++)tube(s,u=>{
    const t=u*tau,offset=s*tau/3;
    const curl=3*t+offset+a.phase,waist=.63+.12*Math.sin(t+a.phase)+.094*signature*Math.cos(2*t);
    const out=waist+.22*Math.cos(curl);
    const x=out*Math.sin(t)+.18*asymFlow*Math.sin(2*t);
    const y=(1.00+.14*flare)*Math.cos(t)+.19*Math.cos(curl)*Math.cos(t)+.12*Math.sin(t+signature);
    const z=(.38+.13*character)*Math.sin(curl)+.24*Math.sin(t+.5*a.phase);
    // A stable ID-relative cant gives the initial view more open negative
    // space without ever billboarding the form towards the camera.
    const cant=-a.phase*.24+.22*signature,c=Math.cos(cant),k=Math.sin(cant);
    return [x*c+z*k,y,-x*k+z*c];
   },u=>.078+.063*Math.pow(.5+.5*Math.sin(u*tau*2+s+a.phase),2));
   break;
  }
  case 'calyx': {
   // A broad, carved mineral body revealed between asymmetrical shell facets.
   // The solid nucleus is prominent even in the small silhouettes; the five
   // outer plates terminate at different heights rather than enclosing an egg.
   crystal(0,[.07*signature,-.12,0],.52+.08*character,.83+.09*asymmetry,.48+.08*flare,a.phase,6);
   for(let s=0;s<5;s++)grid(s+1,5,1,(u,v)=>{
    const a0=s*tau/5+a.phase, q=u*Math.PI,w=(v-.5)*2;
    const angle=a0+(.28+.17*fracture)*Math.sin(q)+.21*signature*u;
    const r=.49+.44*Math.sin(q*.87)+.06*Math.sin(s*2.7+a.phase);
    const spread=.11+(.31+.07*Math.sin(s*2.2+a.phase))*Math.pow(Math.sin(q),.55);
    const height=1.12+.50*Math.sin(s*2.4+a.phase)+.23*flare;
    const cen=-.68+height*u+.10*signature*Math.sin(q);
    return [Math.cos(angle)*r+Math.sin(angle)*w*spread,cen+.21*w*Math.sin(q)+.10*w*w,Math.sin(angle)*r-Math.cos(angle)*w*spread];
   });
   break;
  }
  case 'rift': {
   // Two weighted fragments facing across a diagonal fault, and three small
   // satellite shards. Preserve the five closed faceted bodies and one blade.
   for(let s=0;s<5;s++){
    const big=s<2,side=s===0||s===2||s===4?-1:1;
    const y=s===0?.35:s===1?-.30:s===2?-.86:s===3?.91:.18;
    const angle=a.phase+s*(1.37+.36*flare);
    const x=side*(big?.48+.075*signature:.80+.10*Math.cos(angle))+.16*y*asymFlow;
    const z=(big?.31:.49)*Math.sin(angle)+.12*side;
    const rx=big?.41+.09*character:.16+.065*fracture;
    const ry=big?.61+.17*flare:.23+.075*Math.sin(angle+signature);
    const rz=big?.30+.09*asymmetry:.16+.06*fracture;
    crystal(s,[x,y,z],rx,ry,rz,angle,4);
   }
   // A slender torn fault hangs between the larger plates: not a halo,
   // not a connection, and never an additional tappable dream.
   blade(5,u=>[.17*Math.sin(u*6+a.phase)+.20*(u-.5)*signature,(u-.5)*2.52,.34*Math.cos(u*4.1+a.phase)],u=>.035+.14*Math.sin(Math.PI*u),.85);
   break;
  }
  case 'drift': {
   // An asymmetrical ink plume, with one broad body and four curling tapered
   // tendrils swept from a common origin. Each arm has a different length,
   // angular spread and elevation, so the silhouette is not a radial flower.
   for(let s=0;s<5;s++)blade(s,u=>{
    const t=a.phase+(s-2)*.72+u*(1.78+.55*character)+.17*signature*Math.sin(u*tau+s);
    const reach=[.99,.84,.67,1.14,.94][s]!;
    const r=.10+Math.pow(u,.86)*reach*(.84+.15*flare);
    const y=-.78+u*(1.60+.52*Math.sin(s*1.8+a.phase))+.20*Math.sin(u*tau*.70+s*.65)*u;
    return [r*Math.cos(t)+.16*asymFlow*u,y,r*Math.sin(t)+.16*Math.sin(s*.8+a.phase)*u*u];
   },u=>(.032+(.22+.13*(s===2||s===1?1:0)+.045*fracture)*Math.pow(Math.sin(Math.PI*u),.59))*(1-.58*u),s*.67+.45);
   break;
  }
 }
 return {positions,uvs,sheets,indices,seams};
}
// Project actual mesh features rather than using a different family silhouette.
export function astralLines(a:OrbAppearance,max=100,outlineOnly=false){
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
 if(outlineOnly){
   // Faceted meshes intentionally duplicate vertices for hard normals. Their
   // identical projected edges must not consume several miniature line slots.
   const seen=new Set<string>();
   const outlines=lists.map(b=>b.outline.filter(l=>{
     const angle=((l.angle%180)+180)%180;
     const key=[l.x,l.y,l.length,angle/180].map(v=>Math.round(v*10000)).join(':');
     if(seen.has(key))return false;seen.add(key);return true;
   }));
   const counts=outlines.map(()=>0);
   let remaining=limit;
   // Allocate one slot at a time across sheets, redistributing spare capacity
   // from small crystal plates to the other contours. Work is bounded by 150.
   while(remaining>0){
     let changed=false;
     for(let i=0;i<outlines.length&&remaining>0;i++){
       if(counts[i]!>=outlines[i]!.length)continue;
       counts[i]=counts[i]!+1;remaining--;changed=true;
     }
     if(!changed)break;
   }
   for(let i=0;i<outlines.length;i++)segments.push(...evenly(outlines[i]!,counts[i]!));
   return segments;
 }
 for(let i=0;i<lists.length;i++){
   const quota=Math.floor(limit/lists.length)+(i<limit%lists.length?1:0);
   const b=lists[i]!,out=evenly(b.outline,Math.ceil(quota*.7));
   segments.push(...out,...evenly(b.detail,quota-out.length));
 }
 return segments;
}

// Merge only explicitly paired seam normals; preserve crystal facet edges and UVs.
export function smoothAstralSeams(normals:Float32Array|number[],seams:readonly (readonly [number,number])[]){
 // Average each connected seam group once, including shared corners.
 const parent=new Map<number,number>();
 const find=(id:number):number=>{let root=id;while(parent.has(root)&&parent.get(root)!==root)root=parent.get(root)!;let cur=id;while(parent.has(cur)&&parent.get(cur)!==root){const next=parent.get(cur)!;parent.set(cur,root);cur=next;}return root;};
 for(const [a,b] of seams){if(!parent.has(a))parent.set(a,a);if(!parent.has(b))parent.set(b,b);parent.set(find(b),find(a));}
 const groups=new Map<number,number[]>();
 for(const id of parent.keys()){const root=find(id),members=groups.get(root)??[];members.push(id);groups.set(root,members);}
 for(const members of groups.values()){
  let x=0,y=0,z=0;for(const id of members){x+=normals[id*3]!;y+=normals[id*3+1]!;z+=normals[id*3+2]!;}
  const d=Math.hypot(x,y,z);if(!Number.isFinite(d)||d<1e-8)continue;
  for(const id of members){normals[id*3]=x/d;normals[id*3+1]=y/d;normals[id*3+2]=z/d;}
 }
 return normals;
}

export function astralEngraving(a:OrbAppearance,detail=48){
 const lines=astralLines(a,detail,true);
 return lines.map(l=>({x:.5+l.x/3.8,y:.5+l.y/3.8,length:l.length/3.8,angle:l.angle}));
}

// Compact engraved portraits use the same mesh as the map. The bounded LRU
// keeps virtualised journal/atlas rows inexpensive to revisit. No dream text.
const portraitCache=new Map<string,ReturnType<typeof astralEngraving>>();
export function astralPortrait(a:OrbAppearance,detail:number){
 const budget=Math.max(12,Math.min(112,Math.floor(Number.isFinite(detail)?detail:24)));
 const key=JSON.stringify([a.family,a.phase,a.tilt,a.stretch,a.spread,budget]);
 const existing=portraitCache.get(key);
 if(existing){portraitCache.delete(key);portraitCache.set(key,existing);return existing;}
 const lines=astralEngraving(a,budget);
 portraitCache.set(key,lines);
 if(portraitCache.size>96){const first=portraitCache.keys().next();if(!first.done)portraitCache.delete(first.value);}
 return lines;
}

