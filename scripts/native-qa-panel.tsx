// Copied ONLY into the separately packaged Android QA app by prepare-native-qa.
import {useRef,useState} from 'react';
import {Pressable,StyleSheet,Text,View} from 'react-native';
import * as Crypto from 'expo-crypto';
import * as SQLite from 'expo-sqlite';
import * as FileSystem from 'expo-file-system/legacy';
import {sealNativeCodex,unsealNativeCodex} from '@/core/analysis/nativeCodexCipher';
import {encodePersonalCodex,prepareLocalCodexUpdate,decodePersonalCodex} from '@/core/analysis/personalCodex';
import {orbAppearance,orbFamilyLabels} from '@/core/map/orbAppearance';
import {MoodSeal} from '@/components/ui/MoodSeal';
const phrase='fictional QA passphrase only';
const vector="{\"format\":\"rem-oracle-encrypted-backup\",\"version\":1,\"kdf\":\"PBKDF2-SHA256\",\"iterations\":600000,\"cipher\":\"AES-256-GCM\",\"salt\":\"AAECAwQFBgcICQoLDA0ODw==\",\"iv\":\"EBESExQVFhcYGRob\",\"data\":\"yI3kZsFJFM+q3zE3/r596KhAw1qbxiDGYLQooX/sYlZyh7A9TjGpsQRYz1+9uQQtDfKsqYlv5WbbSeGPza/QL7rrzn4EM3St7m+XQ3okR6HgkmsvJ8Q6GoIcbiNhmsUSNbcrLXjxKSnMA4/SBcBraEH18Tg9jS0rfexn7/W20fDR\"}";
const raw=encodePersonalCodex([{motifId:'water',note:'Whānau at the awa 🌊'}]);
const specimens=Array.from({length:150},(_,i)=>'synthetic-specimen-'+i).filter((id,i,all)=>all.findIndex(other=>orbAppearance(other).family===orbAppearance(id).family)===i);
type Result={label:string;ms:number;ok:boolean};
export function NativeQaPanel(){
 const [busy,setBusy]=useState(false),[results,setResults]=useState<Result[]>([]);
 const running=useRef(false);
 async function run(){
  if(running.current)return;running.current=true;setBusy(true);setResults([]);
  const check=async(label:string,fn:()=>Promise<boolean>)=>{
   const start=Date.now();let ok=false;try{ok=await fn();}catch{/* Show only fixed test label, never error payload or private text. */}
   setResults(old=>[...old,{label,ok,ms:Date.now()-start}]);return ok;
  };
  try{
   await check('Independent AES-GCM / PBKDF2 Unicode vector',async()=>await unsealNativeCodex(vector,phrase)===raw);
   let sealed:string|null=null;
   await check('Secure native RNG and encrypted round trip',async()=>{
    sealed=await sealNativeCodex(raw,phrase,Crypto.getRandomBytesAsync);
    return !sealed.includes('Whānau')&&!sealed.includes(phrase)&&await unsealNativeCodex(sealed,phrase)===raw;
   });
   await check('Wrong passphrase rejected',async()=>{try{await unsealNativeCodex(vector,'fictional incorrect passphrase');return false;}catch{return true;}});
   await check('Authenticated ciphertext tampering rejected',async()=>{
    const v=JSON.parse(vector);v.data=(v.data[0]==='A'?'B':'A')+v.data.slice(1);
    try{await unsealNativeCodex(JSON.stringify(v),phrase);return false;}catch{return true;}
   });
   await check('Preserve unseen personal associations',async()=>{
    const next=encodePersonalCodex([{motifId:'door',note:'Synthetic new association'}]);
    const result=await prepareLocalCodexUpdate(next,vector,phrase,unsealNativeCodex);
    return result.retained===1&&decodePersonalCodex(result.raw).length===2;
   });
   await check('Temporary SQLite transaction and rollback',async()=>{
    // In-memory only: do not open the user's dream or Codex database.
    const db=SQLite.openDatabaseSync(':memory:');
    try{
     db.execSync('CREATE TABLE qa (id INTEGER PRIMARY KEY, envelope TEXT NOT NULL)');
     db.withTransactionSync(()=>db.runSync('INSERT INTO qa VALUES(1,?)',vector));
     try{db.withTransactionSync(()=>{db.runSync('UPDATE qa SET envelope=? WHERE id=1','invalid');throw Error('QA rollback');});}catch{}
     return db.getFirstSync<{envelope:string}>('SELECT envelope FROM qa WHERE id=1')?.envelope===vector;
    }finally{db.closeSync();}
   });
   await check('Temporary encrypted file round trip',async()=>{
    if(!FileSystem.cacheDirectory)return false;
    const uri=FileSystem.cacheDirectory+'rem-oracle-qa-'+Crypto.randomUUID()+'.json';
    try{await FileSystem.writeAsStringAsync(uri,vector,{encoding:FileSystem.EncodingType.UTF8});return await FileSystem.readAsStringAsync(uri,{encoding:FileSystem.EncodingType.UTF8})===vector;}
    finally{await FileSystem.deleteAsync(uri,{idempotent:true});}
   });
  }finally{running.current=false;setBusy(false);}
 }
 return <View style={s.panel}>
  <Text accessibilityRole="header" style={s.title}>Native QA laboratory</Text>
  <Text selectable style={s.note}>Build: {process.env.EXPO_PUBLIC_REM_ORACLE_BUILD??'revision unavailable'}</Text>
  <Text style={s.note}>Synthetic fixtures only. No real dream records or saved Codex are read or written. Timings are measured on this device; file sharing and graphics still need manual testing.</Text>
  <Pressable accessibilityRole="button" disabled={busy} onPress={()=>void run()} style={s.button}><Text style={s.title}>{busy?'Running local checks…':'Run native self-test'}</Text></Pressable>
  {results.length>0?<Text accessibilityLiveRegion="polite" style={s.note}>{results.filter(r=>r.ok).length} of 7 checks passed{busy?' · running':''}</Text>:null}
  {results.map(r=><Text key={r.label} accessibilityLiveRegion="polite" style={[s.note,{color:r.ok?'#91D8BC':'#FF98A2'}]}>{r.ok?'PASS':'FAIL'} · {r.label} · {r.ms} ms</Text>)}
  <Text style={s.title}>Astral family specimens</Text>
  <View style={s.gallery}>{specimens.map(id=><View key={id} style={s.specimen}><MoodSeal dreamId={id} size={72}/><Text style={s.note}>{orbFamilyLabels[orbAppearance(id).family]}</Text></View>)}</View>
 </View>;
}
const s=StyleSheet.create({panel:{gap:12,padding:16,borderRadius:16,borderWidth:1,borderColor:'#75684F',backgroundColor:'#14222E',marginTop:16},title:{fontSize:17,fontWeight:'600',color:'#F4D9AD'},note:{fontSize:14,lineHeight:21,color:'#D6DDE5'},button:{minHeight:48,justifyContent:'center',padding:10,borderRadius:8,borderWidth:1,borderColor:'#92C2B8'},gallery:{flexDirection:'row',flexWrap:'wrap',gap:10},specimen:{width:112,alignItems:'center',gap:5}});
