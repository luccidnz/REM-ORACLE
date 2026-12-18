import {useEffect,useMemo,useRef} from 'react';
import {Animated,AppState,Easing,Image,Modal,Platform,Pressable,ScrollView,StyleSheet,Text,View,useWindowDimensions} from 'react-native';
import {SafeAreaView,useSafeAreaInsets} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';
import {MoodSeal} from '@/components/ui/MoodSeal';
import {portalChoreography,portalCanEnter} from '@/core/map/portalChoreography';
import {colours,typography} from '@/theme/tokens';

export function DreamPortal({id,title,reduceMotion,onEnter,onCancel}:{id:string;title:string;reduceMotion:boolean;onEnter:()=>void;onCancel:()=>void}){
 const progress=useRef(new Animated.Value(0)).current;
 const finished=useRef(false);
 const generation=useRef(0);
 const actions=useRef({onEnter,onCancel});actions.current={onEnter,onCancel};
 const portal=useMemo(()=>portalChoreography(id),[id]);
 const canEnter=(state=AppState.currentState)=>portalCanEnter(state,Platform.OS==='web'&&typeof document!=='undefined'&&document.hidden);
 const shape=portal.appearance;
 const {width,height,fontScale}=useWindowDimensions();
 const insets=useSafeAreaInsets();
 const compact=height<540||fontScale>1.25;
 const split=width>=470&&width>height*1.25;
 const halo=shape.glow;
 const size=Math.min(width*(split?.39:.76),height*(split?.72:compact?.25:.38),340),unit=size/3.8;
 useEffect(()=>{
  const ticket=++generation.current;
  finished.current=false;progress.setValue(0);
  const animation=Animated.timing(progress,{toValue:1,duration:reduceMotion?120:portal.duration,easing:Easing.inOut(Easing.cubic),useNativeDriver:Platform.OS!=='web'});
  const abort=()=>{if(generation.current===ticket&&!finished.current){finished.current=true;animation.stop();actions.current.onCancel();}};
  const app=AppState.addEventListener('change',state=>{if(!canEnter(state))abort();});
  const visibility=()=>{if(!canEnter())abort();};
  if(Platform.OS==='web'&&typeof document!=='undefined')document.addEventListener('visibilitychange',visibility);
  if(canEnter())animation.start(({finished:done})=>{if(done&&generation.current===ticket&&!finished.current){finished.current=true;if(canEnter())actions.current.onEnter();else actions.current.onCancel();}});else abort();
  return()=>{if(generation.current===ticket){generation.current++;finished.current=true;}animation.stop();app.remove();if(Platform.OS==='web'&&typeof document!=='undefined')document.removeEventListener('visibilitychange',visibility);};
 },[id,progress,reduceMotion,portal.duration]);
 const skip=()=>{if(!finished.current){finished.current=true;progress.stopAnimation();if(canEnter())actions.current.onEnter();else actions.current.onCancel();}};
 const cancel=()=>{if(!finished.current){finished.current=true;progress.stopAnimation();actions.current.onCancel();}};
 const scale=progress.interpolate({inputRange:[0,.42,1],outputRange:[.64,1,portal.scale]});
 const echoOpacity=progress.interpolate({inputRange:[0,.18,.55,1],outputRange:[0,.34,.22,0]});
 const wakeScale=progress.interpolate({inputRange:[0,.38,1],outputRange:[.62,1.05,1.85]});
 const wakeOpacity=progress.interpolate({inputRange:[0,.25,.68,1],outputRange:[0,.65,.4,0]});
 const rotation=progress.interpolate({inputRange:[0,1],outputRange:['0deg',portal.rotate+'deg']});
 return <Modal visible transparent animationType="none" onRequestClose={cancel}><SafeAreaView style={styles.root} accessibilityViewIsModal>
  <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{opacity:progress.interpolate({inputRange:[0,.25,1],outputRange:[.65,1,1]})}]}>
   <Image testID="portal-chamber" accessible={false} source={require('../../../assets/observatory/threshold.jpg')} resizeMode="cover" style={[StyleSheet.absoluteFill,{width:'100%',height:'100%'}]}/>
   <LinearGradient colors={split?['#05051133','#05051199','#050511FA']:['#05051190',shape.primary+'18','#050511F7','#050511']} start={{x:0,y:0}} end={split?{x:1,y:0}:{x:0,y:1}} locations={split?[0,.42,1]:[0,.43,.73,1]} style={StyleSheet.absoluteFill}/>
  </Animated.View>
  <View pointerEvents="none" accessible={false} style={[styles.stage,split?styles.splitStage:compact?styles.smallStage:null]}>
   <View style={{width:size*.67,height:size*.67,borderRadius:size,borderWidth:1,borderColor:halo+'62',backgroundColor:'#05051190',position:'absolute',alignItems:'center',justifyContent:'center'}}>
    <View style={{width:size*.61,height:size*.61,borderRadius:size,borderWidth:1,borderColor:halo+'36',backgroundColor:'#05051170'}}/>
   </View>
  {!reduceMotion?<Animated.View accessible={false} pointerEvents="none" style={{position:'absolute',width:size,height:size,opacity:wakeOpacity,transform:[{scale:wakeScale},{rotate:portal.echoOffset+'deg'}]}}>{portal.wake.map((p,i)=><View key={i} style={{position:'absolute',left:size*(.5+p.x),top:size*(.5+p.y),width:Math.max(1,p.size*2.5),height:Math.max(1,p.size*2.5),borderRadius:3,backgroundColor:i%3===0?shape.accent:shape.glow,opacity:p.weight}}/>)}</Animated.View>:null}
  <Animated.View testID="portal-astral-field" accessible={false} pointerEvents="none" style={[styles.field,{width:size,height:size,opacity:progress.interpolate({inputRange:[0,.65,1],outputRange:[.82,1,0]}),transform:[{scale:reduceMotion?1:scale},{rotate:reduceMotion?'0deg':rotation},{scaleX:reduceMotion?1:portal.spread}]}]}>
   {portal.segments.map((s,i)=><View key={i} style={{position:'absolute',left:size/2+s.x*unit-s.length*unit/2,top:size/2+s.y*unit-1,width:Math.max(1,s.length*unit+1),height:s.edge?2:1,backgroundColor:s.edge?shape.glow:shape.accent,opacity:s.edge?.72:.42,transform:[{rotate:s.angle+'deg'}]}}/>)}
   {!reduceMotion?<Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{alignItems:'center',justifyContent:'center',opacity:echoOpacity,transform:[{scale:portal.echoScale},{rotate:portal.echoOffset+'deg'}]}]}><MoodSeal dreamId={id} size={size*.69} bare/></Animated.View>:null}
   <Animated.View style={{opacity:progress.interpolate({inputRange:[0,.45,1],outputRange:[1,.6,0]})}}><MoodSeal dreamId={id} size={size*.47} bare/></Animated.View>
  </Animated.View>
  </View>
  <ScrollView style={[styles.panel,split?styles.splitPanel:compact?styles.smallPanel:null]} contentContainerStyle={[styles.centre,{paddingBottom:12+insets.bottom,paddingRight:10+insets.right,paddingLeft:10+insets.left,paddingTop:12+(split?insets.top:0)}]} bounces={false}>
  <View testID="portal-actions" style={styles.copy}><View pointerEvents="none" accessible={false} style={styles.thresholdRule}><View style={[styles.thresholdLine,{backgroundColor:shape.glow+'70'}]}/><View style={[styles.thresholdMark,{borderColor:shape.glow}]}/><View style={[styles.thresholdLine,{backgroundColor:shape.glow+'70'}]}/></View><Text style={[styles.kicker,{color:shape.glow}]}>{portal.label.toUpperCase()}</Text><Text numberOfLines={2} style={styles.title}>{title}</Text><View style={styles.actions}><Pressable accessibilityRole="button" onPress={cancel} style={styles.button}><Text style={styles.label}>Cancel</Text></Pressable><Pressable accessibilityRole="button" onPress={skip} style={[styles.button,{borderColor:shape.glow}]}><Text style={styles.label}>Enter now</Text></Pressable></View></View>
 </ScrollView></SafeAreaView></Modal>;
}
const styles=StyleSheet.create({
 root:{position:'absolute',top:0,right:0,bottom:0,left:0,zIndex:100,justifyContent:'center',alignItems:'center',backgroundColor:'#050511'},
 field:{alignItems:'center',justifyContent:'center'},
 thresholdRule:{flexDirection:'row',alignItems:'center',gap:8,marginBottom:6},thresholdLine:{width:30,height:1},thresholdMark:{width:8,height:8,borderWidth:1,transform:[{rotate:'45deg'}]},
 stage:{position:'absolute',top:0,left:0,right:0,height:'62%',alignItems:'center',justifyContent:'center'},
 splitStage:{right:'55%',height:'100%'},smallStage:{height:'34%'},
 panel:{position:'absolute',left:0,right:0,top:'62%',bottom:0},
 splitPanel:{left:'45%',top:0},smallPanel:{top:'34%',backgroundColor:'#050511CF'},
 centre:{flexGrow:1,justifyContent:'center',paddingVertical:12,paddingHorizontal:10},
 copy:{alignItems:'center'},kicker:{...typography.overline,color:colours.textMuted},
 title:{...typography.h2,color:colours.text,textAlign:'center',marginTop:8},actions:{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:10,marginTop:12},
 button:{minHeight:44,paddingHorizontal:16,justifyContent:'center',borderRadius:14,borderWidth:1,borderColor:colours.borderStrong,backgroundColor:'#161328'},label:{...typography.bodyStrong,color:colours.text}
});
