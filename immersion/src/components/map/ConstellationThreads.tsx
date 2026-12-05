import {useMemo,useEffect} from 'react';
import {BufferGeometry,Float32BufferAttribute,LineBasicMaterial,AdditiveBlending,Color} from 'three';
import type {DreamRecord} from '@/core/models';
// Thin branching scaffolds identify each actual recurring motif independently
// of the saved relationship graph. One batched draw call across the whole field.
export function ConstellationThreads({dreams,groups,colour,focused}:{dreams:DreamRecord[];groups:{key:string;ids:string[]}[];colour:string;focused:string|null}){
 const geometry=useMemo(()=>{
   const byId=new Map(dreams.map(d=>[d.id,d.position]));
   const vertices:number[]=[];
   const shades:number[]=[];
   const base=new Color(colour);
   for(const group of groups){
     const hue=base.clone().offsetHSL(((group.key.split('').reduce((n,ch)=>n+ch.charCodeAt(0),0)%9)-4)*.035,.05,0).multiplyScalar(focused?(focused===group.key?1.7:.23):.85);
     const points=group.ids.map(id=>byId.get(id)).filter((p):p is DreamRecord['position']=>Boolean(p));
     if(points.length<2)continue;
     // Three faint spatial contours bound the formation without adding meshes.
     const centre=points.reduce((a,p)=>({x:a.x+p.x/points.length,y:a.y+p.y/points.length,z:a.z+p.z/points.length}),{x:0,y:0,z:0});
     const radius=points.reduce((r,p)=>Math.max(r,Math.hypot(p.x-centre.x,p.y-centre.y,p.z-centre.z)),0)+.8;
     for(let plane=0;plane<3;plane++)for(let i=0;i<40;i++){const at=(t:number)=>{const a=Math.cos(t)*radius,b=Math.sin(t)*radius;return plane===0?[centre.x+a,centre.y+b,centre.z]:plane===1?[centre.x+a,centre.y,centre.z+b]:[centre.x,centre.y+a,centre.z+b];};vertices.push(...at(i*Math.PI/20),...at((i+1)*Math.PI/20));for(let j=0;j<2;j++)shades.push(hue.r*.22,hue.g*.22,hue.b*.22);}
     // Connect nearby nodes into a spanning tree rather than draw a dense web.
     // Incremental Prim: O(n²) rather than rescanning every reached/pending pair.
     const distance=(a:DreamRecord['position'],b:DreamRecord['position'])=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
     const used=new Set<number>([0]);
     const nearest=points.map((b,i)=>i===0?Infinity:distance(points[0]!,b));
     const parent=points.map(()=>0);
     while(used.size<points.length){
       let next=-1,best=Infinity;
       nearest.forEach((d,i)=>{if(!used.has(i)&&d<best){next=i;best=d;}});
       if(next<0)break;
       const a=points[parent[next]!]!,b=points[next]!;
       vertices.push(a.x,a.y,a.z,b.x,b.y,b.z);shades.push(hue.r,hue.g,hue.b,hue.r,hue.g,hue.b);used.add(next);
       points.forEach((candidate,i)=>{if(used.has(i))return;const d=distance(b,candidate);if(d<nearest[i]!){nearest[i]=d;parent[i]=next;}});
     }
   }
   const result=new BufferGeometry();result.setAttribute('position',new Float32BufferAttribute(vertices,3));result.setAttribute('color',new Float32BufferAttribute(shades,3));return result;
 },[dreams,groups,colour,focused]);
 const material=useMemo(()=>new LineBasicMaterial({color:'#FFFFFF',vertexColors:true,transparent:true,opacity:focused?.40:.28,depthWrite:false,blending:AdditiveBlending}),[focused]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
 return <lineSegments geometry={geometry} material={material}/>;
}
