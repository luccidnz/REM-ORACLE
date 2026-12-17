import {useMemo,useEffect} from 'react';
import {BufferAttribute,BufferGeometry,Float32BufferAttribute,LineBasicMaterial,ShaderMaterial,AdditiveBlending,Color,BackSide,SphereGeometry} from 'three';
import type {EffectiveMapQuality} from '@/core/map/renderPolicy';
import {formationColour} from '@/core/map/formationLabels';
import {formationRenderPlan} from '@/core/map/formationEnvelope';
import type {DreamRecord} from '@/core/models';

// Shared scoped tree and atmospheric shell plan. Every shell is merged into
// a single transparent back-face draw; no instancing extension is required.
export function ConstellationThreads({dreams,groups,colour,focused,quality='high'}:{dreams:DreamRecord[];groups:{key:string;ids:string[]}[];colour:string;focused:string|null;quality?:EffectiveMapQuality}){
 const plan=useMemo(()=>formationRenderPlan(dreams,groups,focused,quality),[dreams,groups,focused,quality]);
 const shells=useMemo(()=>{
  const result=new BufferGeometry();
  if(!plan.fields.length)return result;
  const base=new SphereGeometry(1,quality==='high'?24:12,quality==='high'?16:8);
  try{
   const p=base.getAttribute('position'),normal=base.getAttribute('normal'),index=base.getIndex()!;
   const n=p.count,total=n*plan.fields.length;
   const positions=new Float32Array(total*3),normals=new Float32Array(total*3),local=new Float32Array(total*3),tints=new Float32Array(total*3),strength=new Float32Array(total),phase=new Float32Array(total);
   const indices=total>65535?new Uint32Array(index.count*plan.fields.length):new Uint16Array(index.count*plan.fields.length);
   plan.fields.forEach((field,i)=>{
    const tint=new Color(formationColour(field.key)),[sx,sy,sz]=field.scale;
    for(let j=0;j<n;j++){
     const k=i*n+j,x=p.getX(j),y=p.getY(j),z=p.getZ(j);
     positions.set([field.centre.x+x*sx,field.centre.y+y*sy,field.centre.z+z*sz],k*3);
     // Inverse scale gives the ellipsoid its correct surface normal.
     normals.set([normal.getX(j)/sx,normal.getY(j)/sy,normal.getZ(j)/sz],k*3);
     local.set([x,y,z],k*3);tints.set([tint.r,tint.g,tint.b],k*3);strength[k]=field.strength;phase[k]=field.phase;
    }
    for(let j=0;j<index.count;j++)indices[i*index.count+j]=index.getX(j)+i*n;
   });
   result.setAttribute('position',new BufferAttribute(positions,3));result.setAttribute('normal',new BufferAttribute(normals,3));
   result.setAttribute('fieldLocal',new BufferAttribute(local,3));result.setAttribute('fieldTint',new BufferAttribute(tints,3));
   result.setAttribute('fieldStrength',new BufferAttribute(strength,1));result.setAttribute('fieldPhase',new BufferAttribute(phase,1));
   result.setIndex(new BufferAttribute(indices,1));result.userData.formationCount=plan.fields.length;result.computeBoundingSphere();
   return result;
  }finally{base.dispose();}
 },[plan,quality]);
 const shellMaterial=useMemo(()=>new ShaderMaterial({vertexShader:fieldVertex,fragmentShader:fieldFragment,side:BackSide,transparent:true,depthWrite:false,blending:AdditiveBlending}),[]);
 const geometry=useMemo(()=>{
  const vertices:number[]=[],shades:number[]=[],base=new Color(colour),palette=new Map<string,Color>();
  for(const branch of plan.branches){
   const hue=palette.get(branch.key)??new Color(formationColour(branch.key)).lerp(base,.2).multiplyScalar(focused?(focused===branch.key?1.7:.23):.85);
   palette.set(branch.key,hue);
   const {from:a,to:b}=branch;vertices.push(a.x,a.y,a.z,b.x,b.y,b.z);shades.push(hue.r,hue.g,hue.b,hue.r,hue.g,hue.b);
  }
  const result=new BufferGeometry();result.setAttribute('position',new Float32BufferAttribute(vertices,3));result.setAttribute('color',new Float32BufferAttribute(shades,3));return result;
 },[plan,colour,focused]);
 const material=useMemo(()=>new LineBasicMaterial({color:'#FFFFFF',vertexColors:true,transparent:true,opacity:focused?.30:.17,depthWrite:false,blending:AdditiveBlending}),[focused]);
 useEffect(()=>()=>shells.dispose(),[shells]);useEffect(()=>()=>shellMaterial.dispose(),[shellMaterial]);
 useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>material.dispose(),[material]);
 return <>{plan.fields.length?<mesh geometry={shells} material={shellMaterial} renderOrder={-1} raycast={()=>null}/>:null}<lineSegments geometry={geometry} material={material} raycast={()=>null}/></>;
}
const fieldVertex=`
 attribute vec3 fieldLocal;
 attribute vec3 fieldTint;
 attribute float fieldStrength;
 attribute float fieldPhase;
 varying vec3 vN,vP,vTint;
 varying float vStrength,vPhase;
 void main(){
  vN=normalMatrix*normal;vP=fieldLocal;vTint=fieldTint;vStrength=fieldStrength;vPhase=fieldPhase;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
 }`;
const fieldFragment=`
 varying vec3 vN,vP,vTint;
 varying float vStrength,vPhase;
 void main(){
  float facing=abs(normalize(vN).z);
  float falloff=pow(facing,2.8);
  float cloud=.55+.45*sin(vP.x*5.0+sin(vP.y*6.0+vP.z*3.0+vPhase));
  float folded=.5+.5*sin(vP.y*9.0+vP.z*4.0+cloud*3.0+vPhase);
  float veil=smoothstep(.18,.83,cloud)*(.48+.52*folded);
  // Broken filaments and dark interstices rather than a solid coloured bubble.
  float seam=pow(.5+.5*sin(vP.x*8.0-vP.z*5.0+cloud*3.0+vPhase),3.0);
  float light=falloff*(.16+.64*veil+.20*seam);
  gl_FragColor=vec4(vTint*(.38+.16*seam),vStrength*light);
  #include <colorspace_fragment>
 }`;
