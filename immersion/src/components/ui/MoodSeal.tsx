import {memo,useMemo} from 'react';
import {View} from 'react-native';
import {orbAppearance} from '@/core/map/orbAppearance';
// Filled, family-specific miniature silhouettes. Avoid sparse triangle edges
// that disappear at Journal/Archaeology scale. ID palette and tilt stay stable.
export const MoodSeal=memo(function MoodSeal({dreamId,size=36}:{dreamId:string;size?:number}){
 const a=useMemo(()=>orbAppearance(dreamId),[dreamId]);
 const shapes=useMemo(()=>{
 const shapes:{x:number;y:number;w:number;h:number;r:number;angle:number;opacity:number}[]=[];
 const add=(x:number,y:number,w:number,h:number,r:number,angle:number,opacity=1)=>shapes.push({x,y,w,h,r,angle,opacity});
 switch(a.family){
 case 'veil':for(let i=0;i<3;i++)add(.5+(i-1)*.19,.5,.25,.78,.13,(i-1)*30,.64);break;
 case 'helix':for(let i=0;i<6;i++)add(.5,.17+i*.13,.65-.12*Math.sin(i*1.2+a.phase),.15,.075,i%2?24:-24,.88);break;
 case 'calyx':add(.5,.49,.33,.72,.04,45);for(let i=0;i<4;i++){const t=i*Math.PI/2+a.phase;add(.5+.25*Math.cos(t),.5+.24*Math.sin(t),.23,.32,.025,t*180/Math.PI+45,.85);}break;
 case 'rift':for(let i=0;i<4;i++){const t=i*Math.PI/2+a.phase;add(.5+.29*Math.cos(t),.5+.29*Math.sin(t),.25,.33,.02,t*180/Math.PI+45,.92);}add(.5,.5,.14,.22,.02,45,.65);break;
 case 'drift':for(let i=0;i<5;i++){const t=i*1.256+a.phase;add(.5+.19*Math.cos(t),.5+.19*Math.sin(t),.24,.55,.12,t*180/Math.PI+70,.75);}break;
 }return shapes;
 },[a]);
 return <View accessible={false} pointerEvents="none" style={{width:size,height:size,flexShrink:0,overflow:'hidden',borderRadius:size*.22,backgroundColor:a.primary+'18'}}><View style={{width:size,height:size,transform:[{rotate:a.tilt*45+'deg'}]}}>{shapes.map((s,i)=><View key={i} style={{position:'absolute',left:(s.x-s.w/2)*size,top:(s.y-s.h/2)*size,width:s.w*size,height:s.h*size,borderRadius:s.r*size,borderWidth:Math.max(.7,size*.025),borderColor:a.glow,backgroundColor:i%3===0?a.accent:a.primary,opacity:s.opacity,transform:[{rotate:s.angle+'deg'}]}}/>)}</View></View>;
});
