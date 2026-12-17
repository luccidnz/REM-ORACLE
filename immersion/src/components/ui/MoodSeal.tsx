import {memo,useMemo} from 'react';
import {View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {astralPortrait} from '@/core/map/astralGeometry';
import {orbAppearance} from '@/core/map/orbAppearance';
// Filled, family-specific miniature silhouettes. Avoid sparse triangle edges
// that disappear at Journal/Archaeology scale. ID palette and tilt stay stable.
export const MoodSeal=memo(function MoodSeal({dreamId,size=36,bare=false}:{dreamId:string;size?:number;bare?:boolean}){
 const a=useMemo(()=>orbAppearance(dreamId),[dreamId]);
 const engraving=useMemo(()=>size>=44||bare?astralPortrait(a,size>=96?96:size>=64?56:24):[],[a,size,bare]);
 const shapes=useMemo(()=>{
 if(bare)return [];
 const curve=.5+.5*Math.sin(a.phase*2.37+a.tilt*4.1);
 const asym=.5+.5*Math.cos(a.phase*1.71+a.spread*3.2);
 const shapes:{x:number;y:number;w:number;h:number;r:number;angle:number;opacity:number}[]=[];
 const add=(x:number,y:number,w:number,h:number,r:number,angle:number,opacity=1)=>shapes.push({x,y,w,h,r,angle,opacity});
 switch(a.family){
 case 'veil':for(let i=0;i<3;i++)add(.5+(i-1)*(.14+.09*asym),.5+(i-1)*(.06*curve-.03),.19+.10*curve,.67+.14*asym,.13,(i-1)*(22+16*curve),.64);break;
 case 'helix':for(let i=0;i<6;i++)add(.5+.06*Math.sin(i*.8+a.phase),.17+i*.13,.59+.12*asym-.12*Math.sin(i*1.2+a.phase),.13+.035*curve,.075,i%2?24:-24,.88);break;
 case 'calyx':add(.5,.49,.28+.09*curve,.64+.12*asym,.04,45);for(let i=0;i<4;i++){const t=i*Math.PI/2+a.phase;add(.5+(.21+.07*asym)*Math.cos(t),.5+.24*Math.sin(t),.19+.06*curve,.27+.10*Math.cos(t+a.phase),.025,t*180/Math.PI+45,.85);}break;
 case 'rift':for(let i=0;i<4;i++){const t=i*Math.PI/2+a.phase;add(.5+(.23+.08*curve)*Math.cos(t),.5+.29*Math.sin(t),.20+.07*asym,.29+.07*Math.sin(t+a.phase),.02,t*180/Math.PI+45,.92);}add(.5,.5,.14,.22,.02,45,.65);break;
 case 'drift':for(let i=0;i<5;i++){const t=i*1.256+a.phase;add(.5+(.15+.07*asym)*Math.cos(t),.5+.19*Math.sin(t),.19+.06*curve,.48+.12*asym,.12,t*180/Math.PI+58+24*curve,.75);}break;
 }return shapes;
 },[a,bare]);
 return <View accessible={false} pointerEvents="none" style={{width:size,height:size,flexShrink:0,overflow:bare?'visible':'hidden',borderRadius:bare?0:size*.22,backgroundColor:bare?'transparent':a.primary+'18'}}>{!bare&&size>=64?<LinearGradient pointerEvents="none" colors={[a.primary+'36','#080B19',a.accent+'15']} style={{position:'absolute',top:0,right:0,bottom:0,left:0}}/>:null}{!bare?<View style={{width:size,height:size,transform:[{rotate:a.tilt*45+'deg'}]}}>{shapes.map((s,i)=><View key={i} style={{position:'absolute',left:(s.x-s.w/2)*size,top:(s.y-s.h/2)*size,width:s.w*size,height:s.h*size,borderRadius:s.r*size,borderWidth:Math.max(.7,size*.025),borderColor:a.glow,backgroundColor:i%3===0?a.accent:a.primary,opacity:s.opacity*(size>=96?.12:size>=64?.23:size>=44?.38:1),transform:[{rotate:s.angle+'deg'}]}}/>)}</View>:null}{engraving.map((line,i)=><View key={'engraving-'+i} style={{position:'absolute',left:(line.x-line.length/2)*size,top:line.y*size,width:line.length*size,height:Math.max(.85,size*.010),backgroundColor:i%4===0?a.accent:a.glow,opacity:size>=96?.92:size>=64?.82:.88,transform:[{rotate:line.angle+'deg'}]}}/>)}</View>;
});
