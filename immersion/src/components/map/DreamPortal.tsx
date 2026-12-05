import {useEffect,useRef} from 'react';
import {Animated,Easing,Modal,Platform,Pressable,StyleSheet,Text,View} from 'react-native';
import {LinearGradient} from 'expo-linear-gradient';
import {MoodSeal} from '@/components/ui/MoodSeal';
import {orbAppearance} from '@/core/map/orbAppearance';
import {colours,typography} from '@/theme/tokens';
export function DreamPortal({id,title,reduceMotion,onEnter,onCancel}:{id:string;title:string;reduceMotion:boolean;onEnter:()=>void;onCancel:()=>void}){
  const progress=useRef(new Animated.Value(0)).current;
  const finished=useRef(false);
  const actions=useRef({onEnter,onCancel});actions.current={onEnter,onCancel};
  const shape=orbAppearance(id);
  useEffect(()=>{
    finished.current=false;progress.setValue(0);
    const animation=Animated.timing(progress,{toValue:1,duration:reduceMotion?120:820,easing:Easing.inOut(Easing.cubic),useNativeDriver:Platform.OS!=='web'});
    animation.start(({finished:done})=>{if(done&&!finished.current){finished.current=true;actions.current.onEnter();}});
    return()=>{finished.current=true;animation.stop();};
  },[id,progress,reduceMotion]);
  const skip=()=>{if(!finished.current){finished.current=true;progress.stopAnimation();actions.current.onEnter();}};
  const cancel=()=>{if(!finished.current){finished.current=true;progress.stopAnimation();actions.current.onCancel();}};
  return <Modal visible transparent animationType="none" onRequestClose={cancel}><View style={styles.root} accessibilityViewIsModal>
    <Animated.View style={[StyleSheet.absoluteFill,{opacity:progress.interpolate({inputRange:[0,.28,1],outputRange:[.15,.96,1]})}]}>
      <LinearGradient colors={['#050511',shape.primary+'D9','#080817']} style={StyleSheet.absoluteFill}/>
    </Animated.View>
    <Animated.View accessible={false} style={[styles.portal,{borderColor:shape.glow,transform:[{scale:reduceMotion?1:progress.interpolate({inputRange:[0,.5,1],outputRange:[.6,1.1,2.6]})}],opacity:progress.interpolate({inputRange:[0,.7,1],outputRange:[.95,.95,0]})}]}>
      <View style={[styles.inner,{borderColor:shape.glow+'88'}]}><MoodSeal dreamId={id} size={108}/></View>
    </Animated.View>
    <View style={styles.copy}><Text style={styles.kicker}>CROSSING THE VEIL</Text><Text numberOfLines={2} style={styles.title}>{title}</Text><View style={styles.actions}><Pressable accessibilityRole="button" onPress={cancel} style={styles.button}><Text style={styles.label}>Cancel</Text></Pressable><Pressable accessibilityRole="button" onPress={skip} style={styles.button}><Text style={styles.label}>Enter now</Text></Pressable></View></View>
  </View></Modal>;
}
const styles=StyleSheet.create({
 root:{position:'absolute',top:0,right:0,bottom:0,left:0,zIndex:100,justifyContent:'center',alignItems:'center',backgroundColor:'transparent'},
 portal:{width:180,height:180,borderRadius:90,borderWidth:1,alignItems:'center',justifyContent:'center'},
 inner:{width:148,height:148,borderRadius:74,borderWidth:1,alignItems:'center',justifyContent:'center'},
 copy:{position:'absolute',bottom:'16%',left:24,right:24,alignItems:'center'},kicker:{...typography.overline,color:colours.textMuted},
 title:{...typography.h2,color:colours.text,textAlign:'center',marginTop:8},actions:{flexDirection:'row',gap:10,marginTop:12},
 button:{minHeight:44,paddingHorizontal:16,justifyContent:'center',borderRadius:14,borderWidth:1,borderColor:colours.borderStrong,backgroundColor:'#161328'},label:{...typography.bodyStrong,color:colours.text}
});
