import {useMemo,useRef} from 'react';
import type {useFrame as frameHook} from '@react-three/fiber';
import {Vector3} from 'three';
import type {DreamRecord} from '@/core/models';
import {placeFormationLabels,type PlacedLabel} from '@/core/map/formationLabels';
export function bindFormationLabelProbe(useFrame:typeof frameHook){
 return function FormationLabelProbe({dreams,groups,width,height,onLabels}:{dreams:DreamRecord[];groups:{key:string;label:string;ids:string[]}[];width:number;height:number;onLabels:(labels:PlacedLabel[])=>void}){
 const elapsed=useRef(.25),last=useRef('');
 const formations=useMemo(()=>{const byId=new Map(dreams.map(d=>[d.id,d.position]));return groups.flatMap(g=>{const points=g.ids.map(id=>byId.get(id)).filter((p):p is DreamRecord['position']=>Boolean(p));if(points.length<2)return [];return [{key:g.key,label:g.label,points:points.map(p=>new Vector3(p.x,p.y,p.z))}];});},[dreams,groups]);
 const scratch=useRef(new Vector3());
 useFrame(({camera},delta)=>{elapsed.current+=Math.min(.25,delta);if(elapsed.current<.22)return;elapsed.current=0;
 camera.updateMatrixWorld();
 const points=formations.flatMap(g=>{let x=0,y=Infinity,n=0;for(const p of g.points){const v=scratch.current.copy(p).project(camera);if(v.z< -1||v.z>1||!Number.isFinite(v.x)||!Number.isFinite(v.y))continue;const px=(v.x+1)*width/2,py=(1-v.y)*height/2;if(px<0||px>width||py<0||py>height)continue;x+=px;y=Math.min(y,py);n++;}return n>=2?[{key:g.key,label:g.label,x:x/n,y:Math.max(0,y-14)}]:[];});
 const placed=placeFormationLabels(points,width,height),key=JSON.stringify(placed);if(last.current!==key){last.current=key;onLabels(placed);}
 });return null;
 };
}
