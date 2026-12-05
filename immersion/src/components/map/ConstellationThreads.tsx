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
     const reached=[points[0]!],pending=points.slice(1);
     while(pending.length){
       let best=Infinity,from=0,to=0;
       reached.forEach((a,i)=>pending.forEach((b,j)=>{const distance=(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;if(distance<best){best=distance;from=i;to=j;}}));
       const a=reached[from]!,b=pending.splice(to,1)[0]!;
       vertices.push(a.x,a.y,a.z,b.x,b.y,b.z);reached.push(b);
     }
   }
   const result=new BufferGeometry();result.setAttribute('position',new Float32BufferAttribute(vertices,3));return result;
 },[dreams,groups]);
 const material=useMemo(()=>new LineBasicMaterial({color:colour,transparent:true,opacity:.24,depthWrite:false,blending:AdditiveBlending}),[colour]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
 return <lineSegments geometry={geometry} material={material}/>;
}
