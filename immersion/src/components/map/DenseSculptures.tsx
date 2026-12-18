import {useEffect,useMemo} from 'react';
import type {ThreeEvent,useFrame as frameHook} from '@react-three/fiber';
import {BufferAttribute,BufferGeometry,Color,DoubleSide,Euler,Matrix4,Quaternion,ShaderMaterial,SphereGeometry,Vector3} from 'three';
import type {DreamRecord} from '@/core/models';
import {batchFaceOwner,denseGeometryKey,type FaceRange} from '@/core/map/denseUniverse';
import {orbAppearance,orbFamilies} from '@/core/map/orbAppearance';
import {sculptureScale,sculptureDetail} from '@/core/map/mapExploration';
import type {EffectiveMapQuality} from '@/core/map/renderPolicy';
import {MATERIALS,type UniverseMaterial} from '@/core/map/universePreferences';
import {createOrbGeometry} from './orbGeometry';
import {ASTRAL_FORM_REVISION} from '@/core/map/astralGeometry';
import {batchOrbVertex,batchOrbFragment,batteryBatchOrbFragment} from './astralMaterials';
type Props={dreams:DreamRecord[];quality:EffectiveMapQuality;sceneCount:number;material:UniverseMaterial;reduceMotion:boolean;onPress:(dream:DreamRecord)=>void};
function buildBatch(dreams:DreamRecord[],quality:EffectiveMapQuality,sceneCount:number){
 const arrays={position:[] as number[],normal:[] as number[],uv:[] as number[],sheet:[] as number[],aBody:[] as number[],aRim:[] as number[],aAccent:[] as number[],aMeta:[] as number[]};
 const indices:number[]=[],ranges:FaceRange[]=[];
 const rot=new Quaternion(),tilt=new Quaternion(),transform=new Matrix4();
 for(const d of dreams){
  const a=orbAppearance(d.id),scale=sculptureScale(d.analysis.emotionalIntensity,d.isLucid,sceneCount),g=createOrbGeometry(a,sculptureDetail(quality,sceneCount,false));
  rot.setFromEuler(new Euler(0,a.phase*.24,0));tilt.setFromEuler(new Euler(.11,.18*Math.sin(a.phase),a.tilt));rot.multiply(tilt);
  transform.compose(new Vector3(d.position.x,d.position.y,d.position.z),rot,new Vector3(scale,scale,scale));g.applyMatrix4(transform);
  const base=arrays.position.length/3,first=indices.length/3;
  const body=new Color(a.primary),rim=new Color(a.glow),accent=new Color(a.accent);
  for(const key of ['position','normal','uv','sheet'] as const){const attr=g.getAttribute(key);for(let i=0;i<attr.array.length;i++)arrays[key].push(attr.array[i]!);}
  for(let i=0;i<g.getAttribute('position').count;i++){arrays.aBody.push(body.r,body.g,body.b);arrays.aRim.push(rim.r,rim.g,rim.b);arrays.aAccent.push(accent.r,accent.g,accent.b);arrays.aMeta.push(a.phase,d.isLucid?1:0,orbFamilies.indexOf(a.family),d.isPinned?1:d.isFavourite?.65:0);}
  const ix=g.getIndex()!;for(let i=0;i<ix.count;i++)indices.push(base+ix.getX(i));
  ranges.push({first,end:indices.length/3,id:d.id});g.dispose();
 }
 const geometry=new BufferGeometry();
 for(const [key,values] of Object.entries(arrays))geometry.setAttribute(key,new BufferAttribute(new Float32Array(values),key==='uv'?2:key==='sheet'?1:key==='aMeta'?4:3));
 geometry.setIndex(new BufferAttribute(arrays.position.length/3>65535?new Uint32Array(indices):new Uint16Array(indices),1));
 geometry.computeBoundingSphere();geometry.userData.astralFormRevision=ASTRAL_FORM_REVISION;return {geometry,ranges};
}
export function bindDenseSculptures(useFrame:typeof frameHook){
 return function DenseSculptures({dreams,quality,sceneCount,material,reduceMotion,onPress}:Props){
  const geometryKey=denseGeometryKey(dreams);
  // geometryKey covers every record field read by buildBatch; byId below
  // remains tied to the actual current records for selection callbacks.
  const {geometry,ranges}=useMemo(()=>buildBatch(dreams,quality,sceneCount),[geometryKey,quality,sceneCount]);
  const hit=useMemo(()=>new SphereGeometry(1.8,12,8),[]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);useEffect(()=>()=>hit.dispose(),[hit]);
  const byId=useMemo(()=>new Map(dreams.map(d=>[d.id,d])),[dreams]);
  const detail=sculptureDetail(quality,sceneCount,false);
  const opticalMaterial=useMemo(()=>new ShaderMaterial({uniforms:{uTime:{value:0},uFocus:{value:0},uResonance:{value:0},uFinish:{value:MATERIALS.indexOf(material)}},vertexShader:batchOrbVertex,fragmentShader:detail==='battery'?batteryBatchOrbFragment:batchOrbFragment,side:DoubleSide}),[material,detail]);
  useEffect(()=>()=>opticalMaterial.dispose(),[opticalMaterial]);
  useFrame(({clock})=>{opticalMaterial.uniforms.uTime!.value=reduceMotion?0:clock.elapsedTime;});
  const select=(e:ThreeEvent<MouseEvent>)=>{const id=batchFaceOwner(ranges,e.faceIndex),d=id&&byId.get(id);if(d){e.stopPropagation();onPress(d);}};
  return <group><mesh geometry={geometry} material={opticalMaterial} onClick={select}/>
   {dreams.map(d=><mesh key={d.id} dispose={null} visible={false} geometry={hit} position={[d.position.x,d.position.y,d.position.z]} scale={sculptureScale(d.analysis.emotionalIntensity,d.isLucid,sceneCount)} onClick={e=>{e.stopPropagation();onPress(d);}}/>)}
  </group>;
 };
}

