import {useMemo,useEffect} from 'react';
import {BufferGeometry,Float32BufferAttribute,LineBasicMaterial,AdditiveBlending} from 'three';
import type {DreamRecord} from '@/core/models';
// Thin branching scaffolds identify each actual recurring motif independently
// of the saved relationship graph. One batched draw call across the whole field.
export function ConstellationThreads({dreams,groups,colour}:{dreams:DreamRecord[];groups:{key:string;ids:string[]}[];colour:string}){
 const geometry=useMemo(()=>{
   const byId=new Map(dreams.map(d=>[d.id,d.position]));
   const vertices:number[]=[];
   for(const group of groups){
     const points=group.ids.map(id=>byId.get(id)).filter((p):p is DreamRecord['position']=>Boolean(p));
     if(points.length<2)continue;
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
       vertices.push(a.x,a.y,a.z,b.x,b.y,b.z);used.add(next);
       points.forEach((candidate,i)=>{if(used.has(i))return;const d=distance(b,candidate);if(d<nearest[i]!){nearest[i]=d;parent[i]=next;}});
     }
   }
   const result=new BufferGeometry();result.setAttribute('position',new Float32BufferAttribute(vertices,3));return result;
 },[dreams,groups]);
 const material=useMemo(()=>new LineBasicMaterial({color:colour,transparent:true,opacity:.24,depthWrite:false,blending:AdditiveBlending}),[colour]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
 return <lineSegments geometry={geometry} material={material}/>;
}
