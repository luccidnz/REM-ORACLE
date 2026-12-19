export type CameraCommand={kind:'in'|'out'|'reset'|'left'|'right';sequence:number};
type MapDream={id:string;isPinned:boolean;isFavourite:boolean;dreamDate:string;createdAt:string;clusterId:string};
function limit(value:unknown,fallback:number){return typeof value==='number'&&Number.isFinite(value)?Math.max(0,Math.floor(value)):fallback;}
function rank(a:MapDream,b:MapDream){return Number(b.isPinned)-Number(a.isPinned)||Number(b.isFavourite)-Number(a.isFavourite)||b.dreamDate.localeCompare(a.dreamDate)||b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id);}
// Selection changes membership only when the selected dream is outside the
// eligible slice. Existing membership and order otherwise stay stable.
export function selectMapDreams<T extends MapDream>(dreams:readonly T[],selected:string|null,nodeCap:unknown,clusterCap:unknown):T[]{
 const ranked=dreams.slice().sort(rank);
 const n=limit(nodeCap,ranked.length);
 let result=ranked.slice(0,n);
 const focus=ranked.find(d=>d.id===selected);
 if(focus&&n>0&&!result.some(d=>d.id===focus.id))result=[...result.slice(0,n-1),focus].sort(rank);
 const maxClusters=limit(clusterCap,result.length);
 if(maxClusters===0)return [];
 const permitted=new Set<string>();
 for(const d of result){if(permitted.size>=maxClusters)break;permitted.add(d.clusterId);}
 if(focus&&result.some(d=>d.id===focus.id)&&!permitted.has(focus.clusterId)){
   const last=[...permitted].at(-1);
   if(last!==undefined)permitted.delete(last);
   permitted.add(focus.clusterId);
 }
 return result.filter(d=>permitted.has(d.clusterId));
}
export function zoomDistance(distance:number,kind:'in'|'out',max=28){
 const upper=Number.isFinite(max)?Math.max(2.4,max):28;
 const value=Number.isFinite(distance)?distance:12;
 return Math.max(2.4,Math.min(upper,value*(kind==='in'?.78:1/.78)));
}

// Keep a deliberate zoom relative to the fitted scene when only the viewport
// changes. At default zoom this remains exactly the new safe fit distance.
export function resizeCameraDistance(distance:number,previousFit:number,nextFit:number,max:number){
 const fit=Number.isFinite(nextFit)&&nextFit>0?nextFit:12;
 const upper=Math.max(2.4,fit,Number.isFinite(max)?max:48);
 const ratio=Number.isFinite(distance)&&distance>0&&Number.isFinite(previousFit)&&previousFit>0?distance/previousFit:1;
 return Math.max(2.4,Math.min(upper,fit*ratio));
}

// Narrow portrait viewports need extra distance to frame the full signature.
export function focusDistanceForViewport(width:number,height:number,base=3.4){
 const aspect=Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0?width/height:1;
 const distance=Number.isFinite(base)&&base>0?base:3.4;
 return Math.max(distance,Math.min(distance*2.15,distance*.76/Math.max(.24,aspect)));
}

export function orbitYaw(yaw:number,kind:'left'|'right'){
 const current=Number.isFinite(yaw)?yaw:0;
 return Math.atan2(Math.sin(current+(kind==='left'?.42:-.42)),Math.cos(current+(kind==='left'?.42:-.42)));
}

type Position={x:number;y:number;z:number};
export function fitDreamBounds(dreams:readonly {position:Position}[],width:number,height:number,padding=1.35){
 const valid=dreams.filter(d=>Object.values(d.position).every(Number.isFinite));
 const target:[number,number,number]=[0,0,0];
 if(valid.length){for(const [i,k] of (['x','y','z'] as const).entries()){let lo=Infinity,hi=-Infinity;for(const d of valid){lo=Math.min(lo,d.position[k]);hi=Math.max(hi,d.position[k]);}target[i]=(lo+hi)/2;}}
 const safePadding=Number.isFinite(padding)?Math.max(.2,padding):1.35;
 const radius=valid.reduce((r,d)=>Math.max(r,Math.hypot(d.position.x-target[0],d.position.y-target[1],d.position.z-target[2])),0)+safePadding;
 const aspect=Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0?Math.max(.15,width/height):1,vertical=54*Math.PI/360,horizontal=Math.atan(Math.tan(vertical)*aspect);
 // Wider, short canvases already have substantial horizontal clearance.
 // Retain the complete conservative bounding sphere, but reduce the extra
 // framing margin from 12% to 6% on landscape. Never scale scene axes.
 const margin=aspect>=1.4?1.06:1.12;
 return {target,distance:Math.max(4,radius/Math.sin(Math.min(vertical,horizontal))*margin)};
}
// A recenter should frame the rendered sculpture as well as its stored centre.
// Allow space for tilt, selection scale, slow drift and small presence effects.
export function overviewSculpturePadding(count:number){
 return Math.max(1.35,sculptureScale(1,true,count)*1.22*2.1+.18);
}
export function scopedConnections<T extends {fromDreamId:string;toDreamId:string;score:number}>(edges:readonly T[],ids:ReadonlySet<string>){
 const unique=new Map<string,T>();for(const e of edges){if(e.fromDreamId===e.toDreamId||!ids.has(e.fromDreamId)||!ids.has(e.toDreamId)||!Number.isFinite(e.score))continue;const key=JSON.stringify([e.fromDreamId,e.toDreamId].sort());const old=unique.get(key);if(!old||old.score<e.score)unique.set(key,e);}return [...unique.values()];
}

// Keep an overview signature readable in sparse collections without inflating
// every hit target in a large scene. Selected scale remains independently bounded.
export function sculptureScale(intensity:number,lucid:boolean,sceneCount:number){
 const mood=Math.max(0,Math.min(1,Number.isFinite(intensity)?intensity:0));
 const count=Number.isFinite(sceneCount)?Math.max(1,sceneCount):50;
 const sparse=Math.max(0,Math.min(1,(40-count)/28));
 // Give small vaults a more readable silhouette without changing dense scales.
 const intimate=Math.max(0,Math.min(1,(28-count)/20));
 return .43+.09*sparse+.11*intimate+.14*mood+(lucid?.035:0);
}
export function threadEmphasis(score:number,selected:boolean,incident:boolean){
 const strength=Math.max(0,Math.min(1,Number.isFinite(score)?score:0));
 return (selected?(incident?1.50:.13):.52)*(.65+.35*strength);
}

// Limit per-sculpture tessellation in dense overviews. The focused dream
// retains the requested effective quality; no dream or connection is removed.
export function sculptureDetail(quality:'high'|'balanced'|'battery',count:number,selected:boolean){
 if(selected||quality==='battery')return quality;
 const n=Number.isFinite(count)?Math.max(0,count):0;
 if(n>=100)return 'battery';
 if(n>=36&&quality==='high')return 'balanced';
 return quality;
}

// Dense maps retain every semantic edge, but their combined luminance should
// not overwhelm the sculptures. A focused edge remains at full prominence.
export function overviewThreadGain(nodes:number,edges:number,selected:boolean){
 if(selected||!Number.isFinite(nodes)||!Number.isFinite(edges)||nodes<=0||edges<=0)return 1;
 return Math.max(.28,Math.min(1,Math.sqrt(24/Math.max(24,nodes,edges*.6))));
}


// CameraRig must honour the same world-space fit as the controls. Leave
// breathing room before the far clipping plane; invalid input cannot poison it.
export function cameraOrbitDistance(distance:number,far=260){
 const upper=Number.isFinite(far)?Math.max(2.4,far*.8):208;
 return Math.max(2.4,Math.min(upper,Number.isFinite(distance)?distance:12));
}

// Render-only arrangement. Work in the opening camera's right/up/depth
// basis, then rotate back. Never mutate a stored position or scale a mesh.
type Located={position:Position};
export function composeUniverse<T extends Located>(source:T[],width:number,height:number):T[]{
 if(source.length<2||!(width>0&&height>0&&Number.isFinite(width/height)))return source;
 const aspect=Math.min(2.8,Math.max(.4,width/height));
 const sy=Math.sin(.25),cy=Math.cos(.25),sp=Math.sin(.12),cp=Math.cos(.12);
 const points=source.map(({position:{x,y,z}})=>{
  const along=sy*x+cy*z;
  return [cy*x-sy*z,cp*y-sp*along,sp*y+cp*along] as const;
 });
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 for(const point of points)for(let i=0;i<3;i++){
  if(!Number.isFinite(point[i]))return source;
  low[i]=Math.min(low[i]!,point[i]!);high[i]=Math.max(high[i]!,point[i]!);
 }
 const centre=low.map((v,i)=>(v+high[i]!)/2);
 const span=(i:number)=>high[i]!-low[i]!;
 const ratio=Math.sqrt(aspect*(span(1)+3)/(span(0)+3));
 const horizontal=Math.max(.72,Math.min(1.55,ratio));
 const vertical=Math.max(.72,Math.min(1.55,1/ratio));
 return source.map((d,i)=>{
  const [u,v,w]=points[i]!;
  const right=(u-centre[0]!)*horizontal,up=(v-centre[1]!)*vertical;
  const depth=(w-centre[2]!)*.76;
  const along=cp*depth-sp*up;
  return {...d,position:{...d.position,x:cy*right+sy*along,y:cp*up+sp*depth,z:cy*along-sy*right}};
 });
}

// A sphere's outer tangent in each projection plane. Evaluate against
// the neutral fit, so user zoom remains independent of automatic framing.
export function universeLens(points:readonly Located[],target:readonly number[],fit:number,aspect:number,yaw:number,pitch:number,pad:number){
 if(!points.length||!(fit>pad&&aspect>0&&pad>0))return 1;
 const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);
 const tan=Math.tan(54*Math.PI/360);
 let zoom=2.65;
 for(const {position:p} of points){
  const x=p.x-target[0]!,y=p.y-target[1]!,z=p.z-target[2]!;
  const along=sy*x+cy*z,depth=fit-sp*y-cp*along;
  if(depth<=pad)return 1;
  const right=Math.abs(cy*x-sy*z),up=Math.abs(cp*y-sp*along);
  const a=depth*depth-pad*pad;
  const sx=(depth*right+pad*Math.sqrt(a+right*right))/a;
  const syScreen=(depth*up+pad*Math.sqrt(a+up*up))/a;
  zoom=Math.min(zoom,tan*aspect*.91/sx,tan*.86/syScreen);
 }
 return Number.isFinite(zoom)?zoom:1;
}
