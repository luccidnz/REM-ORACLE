import {memo,useMemo} from 'react';
import {View} from 'react-native';
import {orbAppearance} from '@/core/map/orbAppearance';
import {astralLines} from '@/core/map/astralGeometry';
// Deterministic low-detail projection of the actual family geometry.
export const MoodSeal=memo(function MoodSeal({dreamId,size=36}:{dreamId:string;size?:number}){
 const shape=useMemo(()=>orbAppearance(dreamId),[dreamId]);
 const lines=useMemo(()=>astralLines(shape,30),[shape]);
 const scale=size/3.6;
 return <View accessible={false} pointerEvents="none" style={{width:size,height:size,flexShrink:0,overflow:'hidden'}}>{lines.map((line,i)=><View key={i} style={{position:'absolute',left:size/2+(line.x-line.length/2)*scale,top:size/2+line.y*scale-Math.max(.7,size*.025)/2,width:Math.max(1,line.length*scale),height:Math.max(.7,size*.025),backgroundColor:line.edge?shape.glow:shape.primary,opacity:line.edge?.96:.42,transform:[{rotate:line.angle+'deg'}]}}/>)}</View>;
});
