import {useCallback,useMemo,useState} from 'react';
import {Platform,Pressable,StyleSheet,Text,View} from 'react-native';
import {router,useFocusEffect} from 'expo-router';
import {DreamRepository} from '@/db/repositories/DreamRepository';
import {useDreamStore} from '@/stores/useDreamStore';
import {WebSafeIcon} from './WebSafeIcon';
import {colours,radius,typography} from '@/theme/tokens';

type Status=Awaited<ReturnType<typeof DreamRepository.echoStatus>>;
export function VaultProtectionCard({compact=false}:{compact?:boolean}){
 const [status,setStatus]=useState<Status|null>(null);
 const [persisted,setPersisted]=useState<boolean|null>(null);
 const [expanded,setExpanded]=useState(false);
 const [statusFailed,setStatusFailed]=useState(false);
 const [retry,setRetry]=useState(0);
 const dreams=useDreamStore(s=>s.dreams);
 const count=dreams.length;
 const ids=useMemo(()=>dreams.map(d=>d.id),[dreams]);
 const error=useDreamStore(s=>s.error);
 const loading=useDreamStore(s=>s.loading);
 useFocusEffect(useCallback(()=>{
  let active=true;
  setStatus(null);setPersisted(null);setStatusFailed(false);
  void DreamRepository.echoStatus(!loading&&!error?ids:undefined).then(s=>{if(active)setStatus(s);}).catch(()=>{if(active)setStatusFailed(true);});
  if(Platform.OS==='web'&&typeof navigator!=='undefined'&&navigator.storage?.persisted){
   void navigator.storage.persisted().then(p=>{if(active)setPersisted(p);}).catch(()=>undefined);
  }
  return()=>{active=false;};
 },[ids,error,loading,retry]));
 const mismatch=Boolean(status?.checkpoint&&(status.coverage?status.coverage.missingFromJournal>0:status.checkpoint.recordCount>count)&&!loading&&!error);
 const behind=Boolean(status?.checkpoint&&(status.coverage?status.coverage.missingFromCheckpoint>0:status.checkpoint.recordCount<count)&&!loading&&!error);
 const attention=Boolean(error||statusFailed||mismatch||behind||status?.warning||status&&!status.available);
 const label=error?'Vault read unavailable':loading?'Checking journal…':mismatch?'Recovery checkpoint needs attention':behind?'Checkpoint may be out of date':statusFailed?'Checkpoint status unavailable':!status?'Checking protection…':!status.available?'Checkpoint status unavailable':status.warning?'Checkpoint needs attention':!status.enabled?'Set up vault protection':!status.checkpoint?(count?'Vault Echo enabled · no checkpoint available':'Vault Echo enabled · awaiting records'):'Local recovery checkpoint available';
 const healthy=Boolean(status?.enabled&&status.checkpoint&&!attention&&!loading);
 const browserRisk=Platform.OS==='web'&&persisted!==true;
 if(compact&&healthy&&count>0&&!expanded&&!browserRisk)return <Pressable accessibilityRole="button" accessibilityLabel="Show vault protection" onPress={()=>setExpanded(true)} style={styles.compact}><WebSafeIcon name="shield-checkmark-outline" size={17} color={colours.violetBright}/><Text style={styles.detail}>Local checkpoint · external backup recommended</Text><WebSafeIcon name="chevron-down" size={16} color={colours.textMuted}/></Pressable>;
 return <View style={[styles.card,attention&&{borderColor:colours.amber}]}>
  <View style={styles.heading}><WebSafeIcon name="shield-checkmark-outline" size={22} color={attention?colours.amber:colours.violetBright}/><Text style={styles.title}>{label}</Text></View>
  <Text style={styles.detail}>{error?'Do not clear storage or reinstall. Retry the journal read first.':mismatch?'The local checkpoint contains records missing from the journal. Inspect recovery options before recording, deleting or replacing dreams.':behind?'The current journal contains records not included in the checkpoint. Export an external backup.':statusFailed?'Protection status could not be checked. Retry or keep an external backup.':status?.warning??'Your dreams stay local. Keep an external JSON backup; a local checkpoint cannot survive every type of storage loss.'}</Text>
  {status?.coverage&&(mismatch||behind)?<Text style={styles.detail}>{status.coverage.missingFromJournal} missing from journal · {status.coverage.missingFromCheckpoint} missing from checkpoint</Text>:null}
  {status?.checkpoint&&!loading?<Text style={styles.detail}>{status.checkpoint.recordCount} checkpoint records · {new Date(status.checkpoint.capturedAt).toLocaleString()}</Text>:null}
  {!compact||expanded||browserRisk?<Text style={styles.detail}>{Platform.OS==='web'?(persisted===true?'Browser eviction protection granted.':persisted===false?'Browser eviction protection not granted. Keep an encrypted backup outside this app.':'Browser protection status unknown.'):'Local app storage · external copies recommended.'}</Text>:null}
  {statusFailed?<Pressable accessibilityRole="button" style={styles.action} onPress={()=>setRetry(v=>v+1)}><Text style={styles.actionText}>Retry protection check</Text></Pressable>:null}
 <Pressable accessibilityRole="button" style={styles.action} onPress={()=>router.push('/settings')}><Text style={styles.actionText}>{attention?'Open recovery options':'Manage vault protection'}</Text><WebSafeIcon name="chevron-forward" size={18} color={colours.violetBright}/></Pressable>
 </View>;
}
const styles=StyleSheet.create({
 card:{borderColor:colours.borderStrong,borderWidth:1,borderRadius:radius.lg,padding:14,gap:8,backgroundColor:'#1A152B'},
 heading:{flexDirection:'row',alignItems:'center',gap:10},
 title:{...typography.bodyStrong,color:colours.text,flex:1},
 detail:{...typography.caption,color:colours.textMuted,flexShrink:1},
 action:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
 actionText:{...typography.bodyStrong,color:colours.violetBright,flex:1},
 compact:{minHeight:44,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:8},
});
