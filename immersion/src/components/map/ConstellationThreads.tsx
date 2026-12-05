import {useMemo,useEffect} from 'react';
import {BufferGeometry,Float32BufferAttribute,LineBasicMaterial,AdditiveBlending,Color,BackSide,SphereGeometry} from 'three';
import type {EffectiveMapQuality} from '@/core/map/renderPolicy';
import {formationColour} from '@/core/map/formationLabels';
import type {DreamRecord} from '@/core/models';
// Thin branching scaffolds identify each actual recurring motif independently
// of the saved relationship graph. One batched draw call across the whole field.
export function ConstellationThreads({dreams,groups,colour,focused,quality='high'}:{dreams:DreamRecord[];groups:{key:string;ids:string[]}[];colour:string;focused:string|null;quality?:EffectiveMapQuality}){
 const sphere=useMemo(()=>new SphereGeometry(1,quality==='high'?24:12,quality==='high'?16:8),[quality]);
 useEffect(()=>()=>sphere.dispose(),[sphere]);
 const fields=useMemo(()=>{const byId=new Map(dreams.map(d=>[d.id,d.position]));return groups.flatMap(g=>{const points=g.ids.map(id=>byId.get(id)).filter((p):p is DreamRecord['position']=>Boolean(p));if(points.length<2)return [];const centre=points.reduce((a,p)=>({x:a.x+p.x/points.length,y:a.y+p.y/points.length,z:a.z+p.z/points.length}),{x:0,y:0,z:0});const radius=points.reduce((r,p)=>Math.max(r,Math.hypot(p.x-centre.x,p.y-centre.y,p.z-centre.z)),0)+.95;return [{key:g.key,centre,radius,uniforms:{uTint:{value:new Color(formationColour(g.key))},uStrength:{value:focused&&focused!==g.key?.045:.13}}}];});},[dreams,groups,focused]);
 const geometry=useMemo(()=>{
   const byId=new Map(dreams.map(d=>[d.id,d.position]));
   const vertices:number[]=[];
   const shades:number[]=[];
   const base=new Color(colour);
   for(const group of groups){
     const hue=new Color(formationColour(group.key)).lerp(base,.2).multiplyScalar(focused?(focused===group.key?1.7:.23):.85);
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
       vertices.push(a.x,a.y,a.z,b.x,b.y,b.z);shades.push(hue.r,hue.g,hue.b,hue.r,hue.g,hue.b);used.add(next);
       points.forEach((candidate,i)=>{if(used.has(i))return;const d=distance(b,candidate);if(d<nearest[i]!){nearest[i]=d;parent[i]=next;}});
     }
   }
   const result=new BufferGeometry();result.setAttribute('position',new Float32BufferAttribute(vertices,3));result.setAttribute('color',new Float32BufferAttribute(shades,3));return result;
 },[dreams,groups,colour,focused]);
 const material=useMemo(()=>new LineBasicMaterial({color:'#FFFFFF',vertexColors:true,transparent:true,opacity:focused?.30:.17,depthWrite:false,blending:AdditiveBlending}),[focused]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
 return <>{(quality==='battery'?fields.filter(f=>f.key===focused):fields).map(f=><mesh key={f.key} geometry={sphere} position={[f.centre.x,f.centre.y,f.centre.z]} scale={f.radius} renderOrder={-1}><shaderMaterial uniforms={f.uniforms} vertexShader={fieldVertex} fragmentShader={fieldFragment} side={BackSide} transparent depthWrite={false} blending={AdditiveBlending}/></mesh>)}<lineSegments geometry={geometry} material={material}/></>;
}

const fieldVertex=`varying vec3 vN;varying vec3 vP;void main(){vN=normalMatrix*normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const fieldFragment=`varying vec3 vN;varying vec3 vP;uniform vec3 uTint;uniform float uStrength;void main(){float facing=abs(normalize(vN).z);float falloff=pow(facing,2.8);float cloud=.55+.45*sin(vP.x*5.0+sin(vP.y*6.0+vP.z*3.0));gl_FragColor=vec4(uTint*.45,uStrength*falloff*(.65+.35*cloud));#include <colorspace_fragment>\n}`.replace(';#include',';\n#include');
