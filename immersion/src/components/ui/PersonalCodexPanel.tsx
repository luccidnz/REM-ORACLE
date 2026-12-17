import {useCallback,useRef,useState} from 'react';
import {AppState,Platform,Pressable,StyleSheet,Text,TextInput,View} from 'react-native';
import {useFocusEffect} from 'expo-router';
import {decodePersonalCodex,encodePersonalCodex,mergePersonalCodex} from '@/core/analysis/personalCodex';
import {PERSONAL_NOTE_LIMIT,type PersonalAssociation} from '@/core/analysis/personalSymbolism';
import {PersonalCodexService} from '@/services/backup/PersonalCodexService';
import {colours,typography} from '@/theme/tokens';

export function PersonalCodexPanel({notes,onChange}:{notes:PersonalAssociation[];onChange:(notes:PersonalAssociation[])=>void}){
 const [mode,setMode]=useState<'save'|'store'|'open'|null>(null),[sealed,setSealed]=useState<string|null>(null);
 const [pass,setPass]=useState(''),[confirm,setConfirm]=useState(''),[busy,setBusy]=useState(false),[status,setStatus]=useState('');
 const [removePending,setRemovePending]=useState(false);
 const removalSnapshot=useRef<string|null>(null);
 const [replaceLocal,setReplaceLocal]=useState(false);
 const [review,setReview]=useState(false),[limit,setLimit]=useState(6);
 const epoch=useRef(0),running=useRef(false),latest=useRef(notes);latest.current=notes;
 const changeRef=useRef(onChange);changeRef.current=onChange;
 const clear=useCallback(()=>{epoch.current++;running.current=false;setMode(null);setSealed(null);setPass('');setConfirm('');setBusy(false);setStatus('');setReview(false);setRemovePending(false);removalSnapshot.current=null;setReplaceLocal(false);setLimit(6);},[]);
 useFocusEffect(useCallback(()=>{
  const a=AppState.addEventListener('change',s=>{if(s==='background'||s==='inactive'){if(!PersonalCodexService.isPicking())clear();else{setPass('');setConfirm('');setReview(false);}}});
  const visibility=()=>{if(document.hidden){if(!PersonalCodexService.isPicking())clear();else{setPass('');setConfirm('');setReview(false);}}};
  if(Platform.OS==='web'&&typeof document!=='undefined')document.addEventListener('visibilitychange',visibility);
  return()=>{a.remove();if(Platform.OS==='web'&&typeof document!=='undefined')document.removeEventListener('visibilitychange',visibility);clear();};
 },[clear]));
 const available=PersonalCodexService.available();
 const localAvailable=PersonalCodexService.localAvailable();
 let localExists=false;
 try{localExists=PersonalCodexService.hasLocal();}catch{/* unavailable storage */}
 function openLocal(){
  if(running.current)return;
  setStatus('');setPass('');setConfirm('');setRemovePending(false);
  try{const file=PersonalCodexService.readLocal();if(file){setSealed(file);setMode('open');}else setStatus('No local codex found.');}
  catch(e){setStatus(e instanceof Error?e.message:'Could not open local codex.');}
 }
 function requestRemoval(){
  if(running.current)return;
  if(removePending){removalSnapshot.current=null;setRemovePending(false);return;}
  try{const expected=PersonalCodexService.snapshotLocalForRemoval();if(expected===null){setStatus('No local codex found.');return;}removalSnapshot.current=expected;setRemovePending(true);setStatus('');}
  catch(e){setStatus(e instanceof Error?e.message:'Could not verify local codex.');}
 }
 async function removeLocal(){
  if(running.current||!removePending||removalSnapshot.current===null)return;
  const ticket=++epoch.current,expected=removalSnapshot.current;
  running.current=true;setBusy(true);removalSnapshot.current=null;setRemovePending(false);
  try{await PersonalCodexService.removeLocal(expected,()=>epoch.current===ticket);if(epoch.current===ticket)setStatus('Local encrypted copy removed. Downloaded copies and current session notes are unchanged.');}
  catch(e){if(epoch.current===ticket)setStatus(e instanceof Error?e.message:'Could not remove local codex.');}
  finally{if(epoch.current===ticket){running.current=false;setBusy(false);}}
 }
 const nonempty=notes.filter(n=>n.note.trim());
 async function choose(){
  if(running.current)return;
  const ticket=++epoch.current;running.current=true;setBusy(true);setStatus('');setPass('');setConfirm('');setSealed(null);setMode(null);
  try{const file=await PersonalCodexService.pick();if(epoch.current===ticket&&file){setSealed(file);setMode('open');}}
  catch(e){if(epoch.current===ticket)setStatus(e instanceof Error?e.message:'Could not read the encrypted codex.');}
  finally{if(epoch.current===ticket){running.current=false;setBusy(false);}}
 }
 async function submit(){
  if(running.current||!mode)return;
  if(pass.length<16||pass.length>1024){setStatus('Use a unique passphrase of 16–1024 characters.');return;}
  if((mode==='save'||mode==='store')&&pass!==confirm){setStatus('Passphrases do not match.');return;}
  const ticket=++epoch.current,phrase=pass,operation=mode;
  running.current=true;setBusy(true);setStatus('');setPass('');setConfirm('');
  try{
   if(operation==='save'){
    const snapshot=encodePersonalCodex(latest.current);
    await PersonalCodexService.save(snapshot,phrase,()=>epoch.current===ticket&&encodePersonalCodex(latest.current)===snapshot);
    if(epoch.current===ticket)setStatus(Platform.OS==='web'?'Encrypted download requested. Check your saved file; the app cannot verify an external copy.':'Encrypted share requested. Verify your external copy separately.');
   }else if(operation==='store'){
    const snapshot=encodePersonalCodex(latest.current);
    const retained=await PersonalCodexService.storeLocal(snapshot,phrase,()=>epoch.current===ticket&&encodePersonalCodex(latest.current)===snapshot,replaceLocal);
    if(epoch.current===ticket)setStatus('Encrypted local codex saved and verified. '+(retained?retained+' previous associations preserved. ':'')+'Keep a separate encrypted download in case device storage is lost.');
   }else if(sealed){
    const decoded=decodePersonalCodex(await PersonalCodexService.open(sealed,phrase));
    if(epoch.current!==ticket)return;
    const merged=mergePersonalCodex(latest.current,decoded);
    changeRef.current(merged.notes);setStatus(merged.added+' associations imported; '+merged.skipped+' existing associations retained.');
   }
   if(epoch.current===ticket){setMode(null);setSealed(null);setReplaceLocal(false);}
  }catch(e){if(epoch.current===ticket)setStatus(e instanceof Error?e.message:'Could not complete the encrypted codex operation.');}
  finally{if(epoch.current===ticket){running.current=false;setBusy(false);}}
 }
 return <View testID="personal-codex" style={s.panel}>
  <Text style={s.title}>Personal Codex · protected portable copy</Text>
  <Text style={s.note}>Your notes remain session-only unless you explicitly save an encrypted file or local encrypted copy. Reopen either in another reading to reuse your own associations. Dream backups and recovery checkpoints are unchanged. Keep the passphrase separately.</Text>
  {!available?<Text style={s.note}>Encrypted codex files require supported secure device storage and cryptography. No plaintext fallback is used.</Text>:<>
   {mode===null?<View style={s.row}><Pressable accessibilityRole="button" disabled={busy||!nonempty.length} onPress={()=>{setStatus('');setMode('save');}} style={[s.button,(busy||!nonempty.length)&&{opacity:.45}]}><Text style={s.buttonText}>Save encrypted codex</Text></Pressable><Pressable accessibilityRole="button" disabled={busy} onPress={()=>void choose()} style={s.button}><Text style={s.buttonText}>Open encrypted codex</Text></Pressable></View>:<>
    <TextInput accessibilityLabel="Codex passphrase" secureTextEntry autoComplete="off" autoCapitalize="none" autoCorrect={false} editable={!busy} value={pass} onChangeText={setPass} maxLength={1024} style={s.input}/>
    {mode!=='open'?<TextInput accessibilityLabel="Confirm codex passphrase" secureTextEntry autoComplete="off" autoCapitalize="none" autoCorrect={false} editable={!busy} value={confirm} onChangeText={setConfirm} maxLength={1024} style={s.input}/>:null}
    <Text style={s.note}>{mode==='store'?(localExists?'Use the existing local codex passphrase. Current notes update matching symbols; other saved associations are preserved unless you explicitly replace the copy.':'At least 16 characters; no passphrase recovery. Keep an external encrypted copy.'):mode==='save'?'At least 16 characters. No passphrase recovery is available.':'Existing notes win if the codex contains the same motif.'}</Text>
    {mode==='store'&&localExists?<><Pressable accessibilityRole="checkbox" accessibilityState={{checked:replaceLocal,disabled:busy}} disabled={busy} onPress={()=>setReplaceLocal(v=>!v)} style={s.button}><Text style={s.buttonText}>{replaceLocal?'☑':'☐'} Replace all saved notes with this session</Text></Pressable>{replaceLocal?<Text style={s.note}>Warning: saved associations absent from this session will be removed. Export a separate copy first.</Text>:null}</>:null}
    <View style={s.row}><Pressable accessibilityRole="button" disabled={busy} onPress={()=>void submit()} style={s.button}><Text style={s.buttonText}>{mode==='save'?'Encrypt and download':mode==='store'?'Encrypt and save locally':'Unlock and merge'}</Text></Pressable><Pressable accessibilityRole="button" onPress={clear} style={s.button}><Text style={s.buttonText}>Cancel codex operation</Text></Pressable></View>
   </>}
  </>}
  {localAvailable&&mode===null?<View style={s.entry}>
   <Text style={s.title}>Remember across readings</Text>
   <Text style={s.note}>The optional local copy stays encrypted on this device until removed. It is not unlocked automatically. Clearing app or browser data can erase it; an encrypted file is the independent recovery copy.</Text>
   <View style={s.row}>
    <Pressable accessibilityRole="button" disabled={busy||!nonempty.length} onPress={()=>{setStatus('');setRemovePending(false);setReplaceLocal(false);setMode('store');}} style={[s.button,(busy||!nonempty.length)&&{opacity:.45}]}><Text style={s.buttonText}>{localExists?'Update local encrypted codex':'Save local encrypted codex'}</Text></Pressable>
    {localExists?<Pressable accessibilityRole="button" disabled={busy} onPress={openLocal} style={s.button}><Text style={s.buttonText}>Open local encrypted codex</Text></Pressable>:null}
    {localExists?<Pressable accessibilityRole="button" disabled={busy} onPress={requestRemoval} style={s.button}><Text style={s.buttonText}>Remove local copy…</Text></Pressable>:null}
   </View>
   {removePending?<View style={s.entry}><Text style={s.note}>Remove only the encrypted copy stored on this device? Current session notes and external files will remain.</Text><Pressable accessibilityRole="button" disabled={busy} onPress={()=>void removeLocal()} style={s.button}><Text style={s.buttonText}>Confirm remove local codex</Text></Pressable></View>:null}
  </View>:null}
  {busy?<Text accessibilityLiveRegion="polite" style={s.note}>Processing locally…</Text>:null}
  {status?<Text accessibilityLiveRegion="polite" style={s.note}>{status}</Text>:null}
  {notes.length>0?<Pressable accessibilityRole="button" accessibilityState={{expanded:review}} onPress={()=>setReview(v=>!v)} style={s.button}><Text style={s.buttonText}>{review?'Hide':'Review'} all {notes.length} codex associations</Text></Pressable>:null}
  {review?notes.slice(0,limit).map(n=><View key={n.motifId} style={s.entry}><Text style={s.title}>{n.motifId.replace(/-/g,' ')}</Text><TextInput accessibilityLabel={'Edit codex '+n.motifId} multiline autoCorrect={false} autoComplete="off" maxLength={PERSONAL_NOTE_LIMIT} editable={!busy} value={n.note} onChangeText={note=>onChange(latest.current.map(a=>a.motifId===n.motifId?{...a,note}:a))} style={s.input}/><Pressable accessibilityRole="button" disabled={busy} onPress={()=>onChange(latest.current.filter(a=>a.motifId!==n.motifId))} style={s.button}><Text style={s.buttonText}>Remove {n.motifId} from this session</Text></Pressable></View>):null}
  {review&&notes.length>limit?<Pressable accessibilityRole="button" onPress={()=>setLimit(n=>n+6)} style={s.button}><Text style={s.buttonText}>Reveal more notes</Text></Pressable>:null}
  {review?<Text style={s.note}>Editing or removing a note here does not change previous copies. Updates preserve unseen saved symbols; to persist removals, unlock all saved notes, edit them, then explicitly replace the local copy. Export an independent copy first.</Text>:null}
 </View>;
}
const s=StyleSheet.create({
 panel:{padding:12,gap:10,borderWidth:1,borderColor:'#566867',borderRadius:12,backgroundColor:'#14232B'},
 title:{...typography.bodyStrong,color:'#E9D5A8'},note:{...typography.caption,color:'#C4D2D7',lineHeight:20},
 row:{flexDirection:'row',flexWrap:'wrap',gap:8},button:{minHeight:44,borderRadius:8,borderWidth:1,borderColor:'#617D7A',justifyContent:'center',padding:10},buttonText:{...typography.caption,color:'#B9E1DC'},
 input:{...typography.body,minHeight:48,padding:10,color:colours.text,borderWidth:1,borderColor:'#617D7A',borderRadius:8,backgroundColor:'#101C26'},entry:{gap:6,borderTopWidth:1,borderTopColor:'#40565B',paddingTop:10}
});
