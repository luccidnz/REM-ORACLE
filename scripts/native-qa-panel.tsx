// Copied ONLY into the separately packaged Android QA app by prepare-native-qa.
import {useFocusEffect} from 'expo-router';
import {runChecks,type Probe,type Snapshot} from '@/core/analysis/qaRunner';
import {useCallback,useRef,useState} from 'react';
import {AppState,Pressable,StyleSheet,Text,View} from 'react-native';
import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';
import {sealNativeCodex,unsealNativeCodex} from '@/core/analysis/qaFixtureCipher';
import {encodePersonalCodex,prepareLocalCodexUpdate,decodePersonalCodex} from '@/core/analysis/personalCodex';
import {orbAppearance,orbFamilyLabels} from '@/core/map/orbAppearance';
import {MoodSeal} from '@/components/ui/MoodSeal';
const phrase='fictional QA passphrase only';
const vector="{\"format\":\"rem-oracle-encrypted-backup\",\"version\":1,\"kdf\":\"PBKDF2-SHA256\",\"iterations\":600000,\"cipher\":\"AES-256-GCM\",\"salt\":\"AAECAwQFBgcICQoLDA0ODw==\",\"iv\":\"EBESExQVFhcYGRob\",\"data\":\"yI3kZsFJFM+q3zE3/r596KhAw1qbxiDGYLQooX/sYlZyh7A9TjGpsQRYz1+9uQQtDfKsqYlv5WbbSeGPza/QL7rrzn4EM3St7m+XQ3okR6HgkmsvJ8Q6GoIcbiNhmsUSNbcrLXjxKSnMA4/SBcBraEH18Tg9jS0rfexn7/W20fDR\"}";
const raw=encodePersonalCodex([{motifId:'water',note:'Whānau at the awa 🌊'}]);
const specimens=Array.from({length:150},(_,i)=>'synthetic-specimen-'+i).filter((id,i,all)=>all.findIndex(other=>orbAppearance(other).family===orbAppearance(id).family)===i);
const checks:Probe[]=[
   ['Independent AES-GCM / PBKDF2 Unicode vector',async()=>await unsealNativeCodex(vector,phrase)===raw],
   ['Secure native RNG and encrypted round trip',async(active)=>{
    const sealed=await sealNativeCodex(raw,phrase,Crypto.getRandomBytesAsync);
    return active()&&!sealed.includes('Whānau')&&!sealed.includes(phrase)&&await unsealNativeCodex(sealed,phrase)===raw;
   }],
   ['Wrong passphrase rejected',async()=>{try{await unsealNativeCodex(vector,'fictional incorrect passphrase');return false;}catch(error){return error instanceof Error&&error.message==='Unable to unlock codex. Check passphrase or file integrity.';}}],
   ['Authenticated ciphertext tampering rejected',async()=>{
    const v=JSON.parse(vector);v.data=(v.data[0]==='A'?'B':'A')+v.data.slice(1);
    try{await unsealNativeCodex(JSON.stringify(v),phrase);return false;}catch(error){return error instanceof Error&&error.message==='Unable to unlock codex. Check passphrase or file integrity.';}
   }],
   ['Preserve unseen personal associations',async()=>{
    const next=encodePersonalCodex([{motifId:'door',note:'Synthetic new association'}]);
    const result=await prepareLocalCodexUpdate(next,vector,phrase,unsealNativeCodex);
    return result.retained===1&&decodePersonalCodex(result.raw).length===2;
   }],
   ['Temporary SQLite transaction and rollback',async()=>{
    // In-memory only: do not open the user's dream or Codex database.
    const db=await SQLite.openDatabaseAsync(':memory:',{useNewConnection:true});
    try{
     await db.execAsync('CREATE TABLE qa (id INTEGER PRIMARY KEY, envelope TEXT NOT NULL)');
     await db.withTransactionAsync(async()=>{await db.runAsync('INSERT INTO qa VALUES(1,?)',vector);});
     const rollback=Error('QA rollback');
     try{await db.withTransactionAsync(async()=>{await db.runAsync('UPDATE qa SET envelope=? WHERE id=1','invalid');throw rollback;});return false;}catch(e){if(e!==rollback)return false;}
     return (await db.getFirstAsync<{envelope:string}>('SELECT envelope FROM qa WHERE id=1'))?.envelope===vector;
    }finally{await db.closeAsync();}
   }],
   ['Temporary encrypted file round trip',async()=>{
    if(!FileSystem.cacheDirectory)return false;
    const uri=FileSystem.cacheDirectory+'rem-oracle-qa-'+Crypto.randomUUID()+'.json';
    try{await FileSystem.writeAsStringAsync(uri,vector,{encoding:FileSystem.EncodingType.UTF8});return await FileSystem.readAsStringAsync(uri,{encoding:FileSystem.EncodingType.UTF8})===vector;}
    finally{await FileSystem.deleteAsync(uri,{idempotent:true});}
   }],
];
export function NativeQaPanel(){
 const [{busy,label,results},update]=useState<Snapshot>({busy:false,label:'Ready',results:[]});
 const current=useRef<AbortController|null>(null);
 useFocusEffect(useCallback(()=>{
  const sub=AppState.addEventListener('change',state=>{if(state!=='active')current.current?.abort();});
  return ()=>{
   sub.remove();
   const old=current.current;current.current=null;
   if(old){old.abort();update(prev=>({...prev,busy:false,label:'Stopped'}));}
  };
 },[]));
 function run(){
  if(current.current){current.current.abort();return;}
  const controller=new AbortController();
  current.current=controller;
  const report=(snapshot:Snapshot)=>{if(current.current===controller)update(snapshot);};
  void runChecks(checks,controller.signal,report)
   .catch(()=>report({busy:false,label:'Test interrupted',results:[]}))
   .finally(()=>{if(current.current===controller)current.current=null;});
 }
 return <View style={s.panel}>
  <Text accessibilityRole="header" style={s.title}>Native QA laboratory</Text>
  <Text selectable style={s.note}>Build: {process.env.EXPO_PUBLIC_REM_ORACLE_BUILD??'revision unavailable'}</Text>
  <Text style={s.note}>Uses fictional data and Android background key derivation. Leaving this tab stops the test. Your dreams and saved Codex stay untouched.</Text>
  <Pressable accessibilityRole="button" onPress={run} style={s.button}><Text style={s.title}>{busy?'Stop self-test':'Run native self-test'}</Text></Pressable>
  <Text accessibilityLiveRegion="polite" style={s.note}>{label}</Text>
  {results.length>0?<Text style={s.note}>{results.filter(r=>r.ok).length} passed · {results.filter(r=>!r.ok).length} failed · {results.length}/{checks.length} completed</Text>:null}
  {results.map(r=><Text key={r.label} accessibilityLiveRegion="polite" style={[s.note,{color:r.ok?'#91D8BC':'#FF98A2'}]}>{r.ok?'PASS':'FAIL'} · {r.label} · {r.ms} ms</Text>)}
  <Text style={s.title}>Astral family specimens</Text>
  <View style={s.gallery}>{specimens.map(id=><View key={id} style={s.specimen}><MoodSeal dreamId={id} size={72}/><Text style={s.note}>{orbFamilyLabels[orbAppearance(id).family]}</Text></View>)}</View>
 </View>;
}
const s=StyleSheet.create({panel:{gap:12,padding:16,borderRadius:16,borderWidth:1,borderColor:'#75684F',backgroundColor:'#14222E',marginTop:16},title:{fontSize:17,fontWeight:'600',color:'#F4D9AD'},note:{fontSize:14,lineHeight:21,color:'#D6DDE5'},button:{minHeight:48,justifyContent:'center',padding:10,borderRadius:8,borderWidth:1,borderColor:'#92C2B8'},gallery:{flexDirection:'row',flexWrap:'wrap',gap:10},specimen:{width:112,alignItems:'center',gap:5}});
