import {useCallback,useEffect,useRef,useState} from 'react';
import {AppState,Platform,Pressable,ScrollView,StyleSheet,Text,View} from 'react-native';
import {router,useFocusEffect} from 'expo-router';
import {useAudioPlayer,useAudioPlayerStatus,setAudioModeAsync} from 'expo-audio';
import {SafeAreaView} from 'react-native-safe-area-context';
import {LinearGradient} from 'expo-linear-gradient';
import {WebSafeIcon} from '@/components/ui/WebSafeIcon';
import {SLEEP_TIMERS,SLEEP_VOLUMES,sleepEnvelope,type SleepMinutes} from '@/core/map/sleepSoundscape';
import {typography} from '@/theme/tokens';

const SOURCE=require('../assets/beyond_the_waking_veil.ogg');
type Session={started:number;deadline:number|null};
const volumeLabels=['Whisper','Soft','Full'] as const;

export default function ReturnToSleepScreen(){
 const player=useAudioPlayer(SOURCE);
 const status=useAudioPlayerStatus(player);
 const [minutes,setMinutes]=useState<SleepMinutes>(30);
 const [volume,setVolume]=useState<number>(.16);
 const [session,setSession]=useState<Session|null>(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState<string|null>(null);
 const [remaining,setRemaining]=useState<number|null>(null);
 const sessionRef=useRef<Session|null>(null);
 const volumeRef=useRef(volume);volumeRef.current=volume;
 const focused=useRef(false);
 const generation=useRef(0);
 const pending=useRef(false);
 const stop=useCallback(()=>{
  generation.current++;pending.current=false;sessionRef.current=null;
  try{player.volume=0;player.pause();}catch{/* already disposed */}
  if(Platform.OS!=='web'){try{player.setActiveForLockScreen(false);}catch{/* already disposed */}}
  setSession(null);setBusy(false);setRemaining(null);
 },[player]);
 useFocusEffect(useCallback(()=>{
  focused.current=true;
  return ()=>{focused.current=false;stop();void setAudioModeAsync({shouldPlayInBackground:false,interruptionMode:'mixWithOthers'}).catch(()=>undefined);};
 },[stop]));
 const tick=useCallback(()=>{
  const current=sessionRef.current;if(!current)return;
  const now=Date.now(),envelope=sleepEnvelope(volumeRef.current,current.started,current.deadline,now);
  if(envelope.expired){stop();return;}
  try{player.volume=envelope.gain;}catch{stop();return;}
  setRemaining(current.deadline===null?null:Math.max(0,Math.ceil((current.deadline-now)/1000)));
 },[player,stop]);
 useEffect(()=>{
  if(!session)return;
  tick();
  const interval=setInterval(tick,200);
  const sub=AppState.addEventListener('change',()=>tick());
  return ()=>{clearInterval(interval);sub.remove();};
 },[session,tick]);
 const start=async()=>{
  if(!focused.current||pending.current||sessionRef.current)return;
  pending.current=true;setBusy(true);setError(null);
  const token=++generation.current;
  try{
   await setAudioModeAsync({allowsRecording:false,playsInSilentMode:true,shouldPlayInBackground:true,interruptionMode:'doNotMix'});
   if(!focused.current||token!==generation.current)return;
   player.volume=0;player.loop=true;
   await player.seekTo(0);
   if(!focused.current||token!==generation.current)return;
   if(Platform.OS!=='web')player.setActiveForLockScreen(true,{title:'Beyond the Waking Veil',artist:'REM ORACLE',albumTitle:'Signature Soundscapes'});
   const now=Date.now();
   const current={started:now,deadline:minutes===0?null:now+minutes*60000};
   sessionRef.current=current;
   player.play();setSession(current);tick();
  }catch{
   if(token===generation.current){stop();setError('Soundscape could not start. Check media volume and try again.');}
  }finally{if(token===generation.current){pending.current=false;setBusy(false);}}
 };
 const running=Boolean(session);
 const time=remaining===null?'Continuous':Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0');
 return <SafeAreaView style={styles.safe} edges={['top','bottom','left','right']}>
  <LinearGradient colors={['#100D20','#070811','#03040A']} style={StyleSheet.absoluteFill}/>
  <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
   <Pressable accessibilityRole="button" accessibilityLabel="Leave Return to Sleep" onPress={()=>{stop();if(router.canGoBack())router.back();else router.replace('/(tabs)/journal');}} style={styles.back}><WebSafeIcon name="chevron-back" size={22} color="#B8A9D0"/><Text style={styles.caption}>Back</Text></Pressable>
   <View style={styles.hero}>
    <View accessible={false} style={styles.orbOuter}><LinearGradient colors={['#211C39','#161228','#0B0C19']} style={styles.orb}><WebSafeIcon name="moon-outline" size={50} color="#B6A6D4"/></LinearGradient></View>
    <Text style={styles.kicker}>REM ORACLE · SOUND SANCTUARY</Text>
    <Text accessibilityRole="header" style={styles.title}>Return to Sleep</Text>
    <Text style={styles.track}>Beyond the Waking Veil</Text>
    <Text style={styles.caption}>Let the dream rest. There is nothing more you need to do.</Text>
   </View>
   <Text style={styles.label}>Sleep timer</Text>
   <View style={styles.wrap}>{SLEEP_TIMERS.map(m=><Pressable key={m} accessibilityRole="button" accessibilityState={{selected:minutes===m,disabled:running||busy}} disabled={running||busy} onPress={()=>setMinutes(m)} style={[styles.chip,minutes===m&&styles.selected]}><Text style={styles.chipText}>{m===0?'Continuous':m+' min'}</Text></Pressable>)}</View>
   <Text style={styles.label}>Playback volume</Text>
   <View style={styles.wrap}>{SLEEP_VOLUMES.map((v,i)=><Pressable key={v} accessibilityRole="button" accessibilityState={{selected:volume===v}} onPress={()=>setVolume(v)} style={[styles.chip,volume===v&&styles.selected]}><Text style={styles.chipText}>{volumeLabels[i]}</Text></Pressable>)}</View>
   <Text accessibilityLiveRegion="polite" style={styles.status}>{running?(status.playing?'Playing · '+time:'Session active · '+time):'Ready when you are'}</Text>
   <Pressable accessibilityRole="button" accessibilityLabel={busy?'Preparing soundscape':running?'Stop soundscape':'Play soundscape'} accessibilityState={{disabled:busy}} disabled={busy} onPress={()=>running?stop():void start()} style={[styles.play,busy&&{opacity:.5}]}><WebSafeIcon name={running?'stop':'play'} size={22} color="#E5DDF3"/><Text style={styles.playText}>{busy?'Preparing soundscape…':running?'Stop soundscape':'Play soundscape'}</Text></Pressable>
   {error?<Text accessibilityRole="alert" style={styles.error}>{error}</Text>:null}
   <Text style={styles.caption}>Start at a comfortable low volume. The sound fades in gently and timed sessions fade out. Leaving this screen stops playback. Background timer timing depends on the device.</Text>
  </ScrollView>
 </SafeAreaView>;
}
const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:'#03040A'},
 content:{flexGrow:1,width:'100%',maxWidth:520,alignSelf:'center',padding:22,gap:12},
 back:{flexDirection:'row',alignItems:'center',gap:4,minHeight:44,alignSelf:'flex-start'},
 hero:{alignItems:'center',gap:9,marginVertical:10},
 orbOuter:{width:122,height:122,borderRadius:61,borderWidth:1,borderColor:'#49405C',alignItems:'center',justifyContent:'center',marginBottom:8},
 orb:{width:104,height:104,borderRadius:52,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#74668D'},
 kicker:{...typography.overline,color:'#A79ABF',textAlign:'center',fontSize:10},
 title:{...typography.h1,color:'#E4DDF0',textAlign:'center'},
 track:{...typography.h3,color:'#C7B9DE',textAlign:'center'},
 caption:{...typography.caption,color:'#A6A0B6',textAlign:'center'},
 label:{...typography.bodyStrong,color:'#BDB3D0',marginTop:8},
 wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},
 chip:{borderColor:'#373047',borderWidth:1,borderRadius:14,minHeight:46,paddingHorizontal:13,justifyContent:'center',flexGrow:1},
 selected:{backgroundColor:'#262039',borderColor:'#8673AB'},
 chipText:{...typography.caption,color:'#D0C7E1',textAlign:'center'},
 status:{...typography.caption,color:'#BEB1D6',textAlign:'center',marginTop:10},
 play:{minHeight:56,borderRadius:18,borderWidth:1,borderColor:'#74668D',backgroundColor:'#2B2340',flexDirection:'row',gap:10,justifyContent:'center',alignItems:'center',padding:10},
 playText:{...typography.bodyStrong,color:'#E5DDF3'},
 error:{...typography.caption,color:'#E7A3AC',textAlign:'center'},
});
