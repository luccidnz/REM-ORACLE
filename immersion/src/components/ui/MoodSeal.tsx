import {memo,useMemo} from 'react';
import {Image,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {astralPortrait} from '@/core/map/astralGeometry';
import {astralMiniature} from '@/core/map/astralMiniature';
import {orbAppearance} from '@/core/map/orbAppearance';

// One actual ID-derived miniature, not a generic family icon. The bare
// portal retains the engraved animation projected from the same mesh.
export const MoodSeal=memo(function MoodSeal({dreamId,size=36,bare=false}:{dreamId:string;size?:number;bare?:boolean}){
 const a=useMemo(()=>orbAppearance(dreamId),[dreamId]);
 const uri=useMemo(()=>bare?null:astralMiniature(a,size),[a,size,bare]);
 const engraving=useMemo(()=>bare?astralPortrait(a,size>=96?96:size>=64?56:24):[],[a,size,bare]);
 return <View accessible={false} pointerEvents="none" style={{width:size,height:size,flexShrink:0,overflow:bare?'visible':'hidden',borderRadius:bare?0:size*.22,backgroundColor:bare?'transparent':a.primary+'18'}}>
  {!bare&&size>=64?<LinearGradient pointerEvents="none" colors={[a.primary+'36','#080B19',a.accent+'15']} style={{position:'absolute',top:0,right:0,bottom:0,left:0}}/>:null}
  {uri?<Image testID="astral-mesh-miniature" accessible={false} source={{uri}} resizeMode="contain" fadeDuration={0} style={{width:size,height:size}}/>:null}
  {engraving.map((line,i)=><View key={'engraving-'+i} style={{position:'absolute',left:(line.x-line.length/2)*size,top:line.y*size,width:line.length*size,height:Math.max(.85,size*.010),backgroundColor:i%4===0?a.accent:a.glow,opacity:size>=96?.92:size>=64?.82:.88,transform:[{rotate:line.angle+'deg'}]}}/>)}
 </View>;
});
