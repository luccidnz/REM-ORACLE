import {useEffect,useRef,useState} from 'react';
import {AppState,Linking,Pressable,StyleSheet,Switch,Text,TextInput,View} from 'react-native';
import {GlassCard} from './GlassCard';
import {OracleButton} from './OracleButton';
import {colours,typography} from '@/theme/tokens';
import {defaultEcho,ECHO_DAYS,ECHO_MESSAGE,ECHO_TITLE,echoTime,parseEchoTime,type EchoPreferences} from '@/core/reminders/morningEcho';
import {echoSupported,loadEcho,saveEcho,testEcho} from '@/services/reminders/morningEcho';
export function MorningEchoSettings(){
 const [draft,setDraft]=useState(defaultEcho),[time,setTime]=useState('07:00'),[ready,setReady]=useState(false),[busy,setBusy]=useState(false);
 const [notice,setNotice]=useState('Checking reminder settings…'),[blocked,setBlocked]=useState(false);
 const lock=useRef(false),alive=useRef(true),edited=useRef(false);
 const hydrate=async()=>{try{const s=await loadEcho();if(!alive.current||lock.current)return;setNotice(s.notice);setBlocked(s.available&&!s.permission);if(!edited.current){setDraft(s.preferences);setTime(echoTime(s.preferences));}setReady(true);}catch{if(alive.current)setNotice('Could not read reminder settings. Reopen Settings to retry.');}};
 useEffect(()=>{alive.current=true;void hydrate();const sub=AppState.addEventListener('change',s=>{if(s==='active')void hydrate();});return()=>{alive.current=false;sub.remove();};},[]);
 const update=(patch:Partial<EchoPreferences>)=>{edited.current=true;setDraft(p=>({...p,...patch}));if(echoSupported)setNotice('Unsaved changes. Save to apply your reminder preferences.');};
 const save=async()=>{if(lock.current||!ready||!echoSupported)return;
  const parsed=parseEchoTime(time);
  if(draft.enabled&&(!parsed||!draft.days.length)){setNotice('Choose a valid 24-hour time and at least one day.');return;}
  lock.current=true;setBusy(true);
  try{const s=await saveEcho({...draft,...(parsed??{})});if(alive.current){edited.current=false;setDraft(s.preferences);setTime(echoTime(s.preferences));setNotice(s.notice);setBlocked(!s.permission);}}
  catch(e){if(alive.current){setNotice(e instanceof Error?e.message:'Reminder could not be saved.');}}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 };
 const sendTest=async()=>{
  if(lock.current||!ready||!echoSupported)return;
  lock.current=true;setBusy(true);
  try{await testEcho(draft);if(alive.current)setNotice('Test notification requested. Check your notification shade. Your repeating schedule has not changed.');}
  catch(e){if(alive.current)setNotice(e instanceof Error?e.message:'Test notification could not be requested.');}
  finally{lock.current=false;if(alive.current)setBusy(false);}
 };
 return <GlassCard strong style={{padding:14}}><View testID="morning-echo-card" style={styles.wrap}>
  <Text style={styles.heading}>The Morning Echo</Text>
  <Text style={styles.body}>Give your sleeping mind a little space before the day begins. A word, an image or a feeling is enough.</Text>
  <View style={styles.row}><Text style={styles.label}>Wake-up reminder</Text><Switch accessibilityLabel="Wake-up reminder" value={draft.enabled} disabled={!ready||busy} onValueChange={enabled=>update({enabled})}/></View>
  <Text style={styles.label}>Wake-up time · 24-hour local time</Text>
  <TextInput accessibilityLabel="Reminder time" editable={!busy&&ready} value={time} onChangeText={v=>{edited.current=true;setTime(v.slice(0,5));if(echoSupported)setNotice('Unsaved changes. Save to apply your reminder preferences.');}} placeholder="07:00" placeholderTextColor={colours.textFaint} style={styles.input} keyboardType="numbers-and-punctuation" maxLength={5}/>
  <Text style={styles.label}>Reminder days</Text>
  <View style={styles.days}>{ECHO_DAYS.map(({day,label})=><Pressable key={day} accessibilityRole="button" accessibilityLabel={'Reminder '+label} accessibilityState={{selected:draft.days.includes(day),disabled:busy||!ready}} disabled={busy||!ready} onPress={()=>update({days:draft.days.includes(day)?draft.days.filter(d=>d!==day):[...draft.days,day]})} style={[styles.day,draft.days.includes(day)&&styles.selected]}><Text style={styles.label}>{label}</Text></Pressable>)}</View>
  <View style={styles.row}><Text style={styles.label}>Play notification sound</Text><Switch accessibilityLabel="Reminder sound" value={draft.sound} disabled={busy||!ready} onValueChange={sound=>update({sound})}/></View>
  <Text style={styles.label}>Reminder wording</Text>
  <TextInput accessibilityLabel="Reminder wording" value={draft.message} editable={!busy&&ready} onChangeText={message=>update({message})} maxLength={180} multiline style={[styles.input,{minHeight:90}]} placeholder={ECHO_MESSAGE} placeholderTextColor={colours.textFaint}/>
  <Pressable accessibilityRole="button" disabled={busy||!ready} onPress={()=>update({message:ECHO_MESSAGE})} style={{minHeight:44,justifyContent:'center'}}><Text style={styles.small}>Restore default wording</Text></Pressable>
  <Text style={styles.body}>Use wording you are comfortable seeing on your lock screen. No dream entries are included automatically.</Text>
  <View style={styles.preview}><Text style={styles.heading}>{ECHO_TITLE}</Text><Text style={styles.body}>{draft.message.trim()||ECHO_MESSAGE}</Text><Text style={styles.small}>{parseEchoTime(time)?time:'Invalid time'} · {draft.sound?'Sound':'Silent'} · Preview</Text></View>
  <Text accessibilityLiveRegion="polite" style={styles.body}>{notice}</Text>
  {echoSupported?<><OracleButton label={draft.enabled?'Save reminder':'Turn off reminder'} loading={busy} disabled={!ready} onPress={()=>void save()}/><OracleButton label="Send one test notification" secondary disabled={!ready||busy} onPress={()=>void sendTest()}/>{blocked?<OracleButton label="Open device notification settings" secondary onPress={()=>void Linking.openSettings().catch(()=>setNotice('Open notification permissions in your device settings.'))}/>:null}</>:<Text style={styles.small}>Native Android and iOS scheduling only. This browser preview does not send notifications.</Text>}
 </View></GlassCard>;
}
const styles=StyleSheet.create({wrap:{gap:12},heading:{...typography.bodyStrong,color:colours.violetBright},body:{...typography.caption,color:colours.textMuted,lineHeight:20},small:{...typography.caption,color:colours.textFaint},label:{...typography.bodyStrong,color:colours.text,flexShrink:1},row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,minHeight:44},input:{...typography.body,color:colours.text,minHeight:48,borderWidth:1,borderColor:colours.borderStrong,borderRadius:12,padding:12},days:{flexDirection:'row',flexWrap:'wrap',gap:6},day:{minWidth:44,minHeight:44,padding:8,borderWidth:1,borderColor:colours.borderStrong,borderRadius:10,justifyContent:'center',alignItems:'center'},selected:{borderColor:colours.violetBright,backgroundColor:'#34294A'},preview:{padding:14,borderRadius:16,borderWidth:1,borderColor:'#546075',backgroundColor:'#172337',gap:5}});
