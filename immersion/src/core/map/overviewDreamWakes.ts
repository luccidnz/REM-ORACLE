import {astralDust,astralWakePose} from './astralDust.js';
import {orbAppearance} from './orbAppearance.js';
import {sculptureScale} from './mapExploration.js';

type WakeDream={id:string;position:{x:number;y:number;z:number};isLucid:boolean;analysis:{emotionalIntensity:number}};
export type WakePoint={x:number;y:number;z:number;weight:number;size:number;colour:string;phase:number};

// Overview-only, deliberately bounded. No storage, graph or identity changes.
// Large collections and battery mode keep the established lightweight scene.
export function overviewDreamWakes(dreams:readonly WakeDream[],quality:'high'|'balanced'|'battery',focused:boolean):WakePoint[]{
 if(focused||quality==='battery'||dreams.length>24)return [];
 const count=quality==='high'?14:9;
 const result:WakePoint[]=[];
 for(const dream of dreams){
  if(!dream.id||!Object.values(dream.position).every(Number.isFinite))continue;
  const identity=orbAppearance(dream.id),dust=astralDust(dream.id,identity,quality);
  const scale=sculptureScale(dream.analysis.emotionalIntensity,dream.isLucid,dreams.length)*1.10;
  for(let i=0;i<count;i++){
   const point=dust[Math.floor(i*dust.length/count)]!,pose=astralWakePose(point,identity);
   result.push({x:dream.position.x+pose.x*scale,y:dream.position.y+pose.y*scale,z:dream.position.z+pose.z*scale,
    weight:point.weight,size:point.size,colour:i%4===0?identity.accent:identity.glow,phase:identity.phase+i*.41});
  }
 }
 return result;
}

