import {useMemo,useRef} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import type {useFrame as frameHook} from '@react-three/fiber';
import {Vector3} from 'three';
import {horizonBearing,placeHorizonRoutes,type HorizonRoute,type PlacedRoute} from '@/core/map/horizonNavigation';

// Native and web use the same camera-derived bearing and placement code.
// Probe at most five times a second, and avoid state writes for identical layouts.
export function bindHorizonProbe(useFrame:typeof frameHook){
 return function HorizonProbe({routes,width,height,topInset,bottomInset,onRoutes}:{routes:readonly HorizonRoute[];width:number;height:number;topInset:number;bottomInset:number;onRoutes:(routes:PlacedRoute[])=>void}){
  const elapsed=useRef(.21),last=useRef(''),scratch=useRef(new Vector3());
  const points=useMemo(()=>routes.map(route=>({route,point:new Vector3(route.position.x,route.position.y,route.position.z)})),[routes]);
  useFrame(({camera},delta)=>{
   elapsed.current+=Math.min(.25,delta);if(elapsed.current<.2)return;elapsed.current=0;
   camera.updateMatrixWorld();
   const projected=points.flatMap(({route,point})=>{const p=scratch.current.copy(point).applyMatrix4(camera.matrixWorldInverse),bearing=horizonBearing(p,width,height);return bearing?[{...route,...bearing}]:[];});
   const placed=placeHorizonRoutes(projected,width,height,topInset,bottomInset);
   const key=JSON.stringify(placed.map(p=>[p.id,p.title,p.reason,p.colour,p.left,p.top,p.width,p.height,p.arrow,p.direction]));
   if(key!==last.current){last.current=key;onRoutes(placed);}
  });
  return null;
 };
}

export function HorizonOverlay({routes,onTravel}:{routes:readonly PlacedRoute[];onTravel:(id:string)=>void}){
 return <View pointerEvents="box-none" style={StyleSheet.absoluteFill} testID="horizon-overlay">
  {routes.map(route=><Pressable key={route.id} testID="horizon-route" accessibilityRole="button" accessibilityLabel={'Travel to '+route.title} accessibilityHint={route.direction+'; '+route.reason} onPress={()=>onTravel(route.id)} style={[styles.marker,{left:route.left,top:route.top,width:route.width,height:route.height,borderColor:route.colour}]}>
   <View style={[styles.direction,{borderColor:route.colour}]}><Text style={[styles.arrow,{color:route.colour}]}>{route.arrow}</Text></View>
   <View style={styles.copy}><Text numberOfLines={1} style={styles.title}>{route.title}</Text><Text numberOfLines={1} style={[styles.reason,{color:route.colour}]}>{route.behind?'Behind · ':''}{route.reason}</Text></View>
  </Pressable>)}
 </View>;
}
const styles=StyleSheet.create({
 marker:{position:'absolute',flexDirection:'row',alignItems:'center',paddingHorizontal:5,gap:5,borderWidth:1,borderRadius:10,backgroundColor:'#080F20ED'},
 direction:{width:23,height:23,borderRadius:7,borderWidth:1,alignItems:'center',justifyContent:'center',backgroundColor:'#141E31'},
 arrow:{fontSize:16,lineHeight:20,fontWeight:'600'},copy:{flex:1,minWidth:0},title:{fontSize:12,color:'#EDEDF9',fontWeight:'600'},reason:{fontSize:10,lineHeight:13}
});
