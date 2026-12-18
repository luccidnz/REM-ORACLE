import {astralMesh} from './astralGeometry.js';
import type {OrbAppearance} from './orbAppearance.js';
type RGB=[number,number,number];
type P=[number,number,number];
const colour=(hex:string):RGB=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
const lerp=(a:RGB,b:RGB,v:number):RGB=>a.map((x,i)=>x+(b[i]!-x)*v) as RGB;
const edge=(a:P,b:P,x:number,y:number)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
function rotate(p:P,a:OrbAppearance):P{
 const yaw=.38+a.phase*.19,tilt=a.tilt,cy=Math.cos(yaw),sy=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
 const x=p[0]*cy+p[2]*sy,z=-p[0]*sy+p[2]*cy;
 return [x*ct-p[1]*st,-(x*st+p[1]*ct),z];
}
export function miniatureResolution(size:number){return size>=88?80:size>=56?56:40;}

// A tiny CPU raster of the same low-detail mesh used by the map. Depth
// testing keeps open space and overlapping folds genuine. It is calculated
// once per visible ID/resolution and displayed as a single native Image.
export function rasterAstralMiniature(a:OrbAppearance,size:number){
 const n=miniatureResolution(size),m=astralMesh(a,'battery'),points:P[]=[];
 for(let i=0;i<m.positions.length;i+=3)points.push(rotate([m.positions[i]!,m.positions[i+1]!,m.positions[i+2]!],a));
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const [x,y] of points){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 const centerX=(minX+maxX)*.5,centerY=(minY+maxY)*.5,scale=n*.83/Math.max(.2,maxX-minX,maxY-minY);
 const view=points.map(([x,y,z])=>[n*.5+(x-centerX)*scale,n*.5+(y-centerY)*scale,z] as P);
 const rgba=new Uint8Array(n*n*4),depth=new Float32Array(n*n);depth.fill(-Infinity);
 const body=colour(a.primary),glow=colour(a.glow),accent=colour(a.accent);
 for(let i=0;i<m.indices.length;i+=3){
  const ia=m.indices[i]!,ib=m.indices[i+1]!,ic=m.indices[i+2]!,p=view[ia]!,q=view[ib]!,r=view[ic]!;
  const area=edge(p,q,r[0],r[1]);if(Math.abs(area)<1e-6)continue;
  const [p0,q0,r0]=[points[ia]!,points[ib]!,points[ic]!];
  const ux=q0[0]-p0[0],uy=q0[1]-p0[1],uz=q0[2]-p0[2],vx=r0[0]-p0[0],vy=r0[1]-p0[1],vz=r0[2]-p0[2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,len=Math.hypot(nx,ny,nz)||1;
  const light=.30+.70*Math.abs((nx*-.38-ny*.42+nz*.82)/len);
  const sheet=m.sheets[ia]!,glint=.5+.5*Math.sin(sheet*2.3+a.phase);
  const base=lerp(body,glow,.12+.44*light);
  const tint=lerp(base,accent,a.family==='veil'?.18+.12*glint:.07+.09*glint);
  const brightness=.57+.43*light;
  const tintR=Math.round(tint[0]*brightness),tintG=Math.round(tint[1]*brightness),tintB=Math.round(tint[2]*brightness);
  const lowX=Math.max(0,Math.floor(Math.min(p[0],q[0],r[0]))),highX=Math.min(n-1,Math.ceil(Math.max(p[0],q[0],r[0])));
  const lowY=Math.max(0,Math.floor(Math.min(p[1],q[1],r[1]))),highY=Math.min(n-1,Math.ceil(Math.max(p[1],q[1],r[1])));
  for(let y=lowY;y<=highY;y++)for(let x=lowX;x<=highX;x++){
   const u=edge(q,r,x+.5,y+.5)/area,v=edge(r,p,x+.5,y+.5)/area,w=1-u-v;
   if(u<-.00001||v<-.00001||w<-.00001)continue;
   const z=p[2]*u+q[2]*v+r[2]*w,k=y*n+x;
   if(z<depth[k]!)continue;
   depth[k]=z;
   const j=k*4;rgba[j]=tintR;rgba[j+1]=tintG;rgba[j+2]=tintB;rgba[j+3]=a.family==='veil'?225:255;
  }
 }
 // A restrained one-pixel lit boundary helps thin silhouettes retain their
 // identity at journal scale without a neon outline or filled negative space.
 const finished=rgba.slice();
 for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
  const k=y*n+x,j=k*4;if(!rgba[j+3])continue;
  const exposed=[k-1,k+1,k-n,k+n].some(i=>!rgba[i*4+3]);
  if(exposed)for(let c=0;c<3;c++)finished[j+c]=Math.round(rgba[j+c]!*.70+glow[c]!*.30);
 }
 return {width:n,height:n,rgba:finished};
}

const be=(value:number)=>[value>>>24,(value>>>16)&255,(value>>>8)&255,value&255];
const crc32=(bytes:readonly number[])=>{let crc=0xffffffff;for(const b of bytes){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return (crc^0xffffffff)>>>0;};
function chunk(type:string,data:readonly number[]){const body=[...Array.from(type,c=>c.charCodeAt(0)),...data];return [...be(data.length),...body,...be(crc32(body))];}
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function base64(bytes:readonly number[]){
 let result='';for(let i=0;i<bytes.length;i+=3){const x=bytes[i]!,y=bytes[i+1]??0,z=bytes[i+2]??0,v=(x<<16)|(y<<8)|z;
 result+=alphabet[(v>>>18)&63]!+alphabet[(v>>>12)&63]!+(i+1<bytes.length?alphabet[(v>>>6)&63]!:'=')+(i+2<bytes.length?alphabet[v&63]!:'=');}
 return result;
}

// Small, dependency-free PNG encoder: RGBA, filter 0, single stored DEFLATE
// block (80x80 stays below 65535 bytes). Works without Buffer, DOM or canvas.
export function miniaturePngUri(a:OrbAppearance,size:number){
 const image=rasterAstralMiniature(a,size),n=image.width,raw:number[]=[];
 for(let y=0;y<n;y++){raw.push(0);for(let x=0;x<n*4;x++)raw.push(image.rgba[y*n*4+x]!);}
 const len=raw.length;let s1=1,s2=0;for(const b of raw){s1=(s1+b)%65521;s2=(s2+s1)%65521;}
 const zlib=[0x78,0x01,0x01,len&255,len>>>8,(~len)&255,((~len)>>>8)&255,...raw,...be((s2<<16)|s1)];
 const png=[137,80,78,71,13,10,26,10,...chunk('IHDR',[...be(n),...be(n),8,6,0,0,0]),...chunk('IDAT',zlib),...chunk('IEND',[])];
 return 'data:image/png;base64,'+base64(png);
}

// Render-only bounded memory cache. No dream text, vault storage or network.
const cache=new Map<string,string>();
export function astralMiniature(a:OrbAppearance,size:number){
 const key=JSON.stringify([a.family,a.primary,a.glow,a.accent,a.phase,a.tilt,a.stretch,a.spread,miniatureResolution(size)]);
 const existing=cache.get(key);if(existing){cache.delete(key);cache.set(key,existing);return existing;}
 const uri=miniaturePngUri(a,size);cache.set(key,uri);
 if(cache.size>72){const first=cache.keys().next();if(!first.done)cache.delete(first.value);}
 return uri;
}
