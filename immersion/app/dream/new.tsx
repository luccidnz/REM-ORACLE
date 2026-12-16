import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import { BackHandler,Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View,useWindowDimensions } from 'react-native';
import { router,useFocusEffect,useNavigation,Stack } from 'expo-router';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { OracleAlert } from '@/services/ui/OracleAlert';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassCard } from '@/components/ui/GlassCard';
import { OracleButton } from '@/components/ui/OracleButton';
import { useDreamStore } from '@/stores/useDreamStore';
import { useEntitlements, useSettingsStore } from '@/stores/useSettingsStore';
import { DreamDraftSchema } from '@/utils/validation';
import { todayIso } from '@/utils/date';
import { colours, gradients, radius, shadows, spacing, typography } from '@/theme/tokens';
import { deleteTransientAudio } from '@/services/audio/transientAudio';
import {loadDraft,saveDraft,clearDraft} from '@/services/draft/draftStorage';
import {hasRecoverableDraft,parseRecoverableDraft,encodeRecoverableDraft,captureDateOffset,captureWordCount,draftReadState} from '@/core/map/draftRecovery';


async function restorePlaybackMode() {
  try {
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
  } catch {
    // Audio mode recovery is best-effort; the draft must remain usable even if native audio teardown fails.
  }
}

const PROMPTS = [
  'What was the atmosphere?',
  'Who or what appeared?',
  'What changed suddenly?',
  'How did your body feel?',
  'What colour or sound remains?',
  'Was there a doorway or a change of place?',
  'What detail felt impossible?',
  'What was the last moment before waking?',
];

export default function NewDreamScreen() {
  const {width,fontScale}=useWindowDimensions();
  const compact=width<350||fontScale>1.3;
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [dreamDate, setDreamDate] = useState(todayIso());
  const [isLucid, setIsLucid] = useState(false);
  const [audioUri, setAudioUri] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [memoryKey, setMemoryKey] = useState<string | null>(null);
  const [draftReady,setDraftReady]=useState(false);
  const [recovered,setRecovered]=useState(false);
  const [draftStorageError,setDraftStorageError]=useState(false);
  const [draftReadBlocked,setDraftReadBlocked]=useState(false);
  const [draftRetry,setDraftRetry]=useState(0);
  const [draftStatus,setDraftStatus]=useState<'idle'|'writing'|'verified'>('idle');
  const [writeRetry,setWriteRetry]=useState(0);
  const discardingRef=useRef(false);
  const draftSaved=useRef(false);
  const draftAlive=useRef(false);
  useEffect(()=>{
    let alive=true;draftAlive.current=true;setDraftReady(false);setDraftReadBlocked(false);
    void loadDraft().then(raw=>{
      if(!alive)return;
      if(draftReadState(raw)==='unreadable'){setDraftReadBlocked(true);return;}
      const prior=parseRecoverableDraft(raw);
      if(prior){setTitle(prior.title);setContent(prior.content);setDreamDate(prior.dreamDate);setIsLucid(prior.isLucid);setRecovered(true);draftSaved.current=true;setDraftStatus('verified');}
      else{draftSaved.current=false;setDraftStatus('idle');}
      setDraftStorageError(false);setDraftReady(true);
    }).catch(()=>{if(alive)setDraftReadBlocked(true);});
    return()=>{alive=false;draftAlive.current=false;};
  },[draftRetry]);
  useEffect(()=>{
    if(!draftReady||discardingRef.current||savedRef.current)return;
    let latest=true;
    const draft={title,content,dreamDate,isLucid};
    const finish=(status:'idle'|'verified')=>{if(latest&&draftAlive.current){setDraftStorageError(false);setDraftStatus(status);}};
    const fail=()=>{if(latest&&draftAlive.current){setDraftStorageError(true);setDraftStatus('idle');}};
    if(hasRecoverableDraft(draft,todayIso())){
      draftSaved.current=true;setDraftStatus('writing');
      void saveDraft(encodeRecoverableDraft(draft)).then(()=>finish('verified')).catch(fail);
    }else if(draftSaved.current){
      setDraftStatus('writing');
      void clearDraft().then(()=>{if(latest)draftSaved.current=false;finish('idle');}).catch(fail);
    }else finish('idle');
    return()=>{latest=false;};
  },[draftReady,title,content,dreamDate,isLucid,writeRetry]);
  const contentRef = useRef<TextInput>(null);
  const audioUriRef = useRef<string | null>(null);
  const savedRef = useRef(false);
  const recordingRef=useRef(false);
  const leaveRequested=useRef(false);
  const navigation=useNavigation();
  const busyRef=useRef(false);
  const [busy,setBusy]=useState(false);
  const [allowLeave,setAllowLeave]=useState(false);
  const [savedDreamId,setSavedDreamId]=useState<string|null>(null);
  const pendingLeave=useRef<Parameters<typeof navigation.dispatch>[0]|null>(null);
  useEffect(()=>{if(allowLeave&&savedDreamId)router.replace(`/dream/${savedDreamId}`);},[allowLeave,savedDreamId]);
  const createDream = useDreamStore((state) => state.createDream);
  const saving = useDreamStore((state) => state.saving);
  const vaultError=useDreamStore(state=>state.error);
  const vaultLoading=useDreamStore(state=>state.loading);
  const dreamCount = useDreamStore((state) => state.dreams.length);
  const entitlements = useEntitlements();
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled);
  const audioUsage = useDreamStore((state) => state.dreams.filter((dream) => Boolean(dream.audioUri)).length);
  const limit = entitlements.limits['dreams.create'];
  const audioLimit = entitlements.limits['audio.record'];
  const canCreate = typeof limit !== 'number' || dreamCount < limit;
  const canRecordAudio = typeof audioLimit !== 'number' || audioUsage < audioLimit;

  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, directory: 'document' });
  const recorderRef = useRef(recorder);
  recorderRef.current = recorder;
  const recorderState = useAudioRecorderState(recorder, 200);
  const seconds = Math.max(0, Math.round((recorderState.durationMillis ?? 0) / 1000));

  const promptRows = useMemo(() => PROMPTS, []);
  const wordCount=useMemo(()=>captureWordCount(content),[content]);
  const dirty=Boolean(title.trim()||content.trim()||audioUri||recorderState.isRecording||isLucid||dreamDate!==todayIso());
  const confirmLeave=useCallback((action?:Parameters<typeof navigation.dispatch>[0])=>{
    if(busyRef.current||saving||savedRef.current||leaveRequested.current)return;
    // Leaving an unreadable recovery screen must never erase the unknown value.
    if(!draftReady){if(action)pendingLeave.current=action;else leaveRequested.current=true;setAllowLeave(true);return;}
    const leave=()=>{if(discardingRef.current)return;discardingRef.current=true;const exitDraft=()=>{if(action)pendingLeave.current=action;else leaveRequested.current=true;setAllowLeave(true);};void clearDraft().then(exitDraft).catch(()=>{discardingRef.current=false;setDraftStorageError(true);OracleAlert.alert('Unable to clear draft recovery','The recovery copy may remain on this device. You can retry, or leave without confirming deletion.',[{text:'Stay',style:'cancel'},{text:'Leave anyway',onPress:()=>{discardingRef.current=true;exitDraft();}}]);});};
    if(!dirty&&!recordingRef.current){leave();return;}
    OracleAlert.alert('Leave this dream unfinished?','Your unsaved words, recovery copy and voice note will be discarded. You can keep writing instead.',[
      {text:'Keep writing',style:'cancel'},
      {text:'Discard dream',style:'destructive',onPress:leave},
    ]);
  },[dirty,saving,draftReady]);
  useEffect(()=>navigation.addListener('beforeRemove',event=>{
    if(allowLeave||(!dirty&&!busy&&!saving&&!recordingRef.current))return;
    event.preventDefault();confirmLeave(event.data.action);
  }),[navigation,allowLeave,dirty,busy,saving,confirmLeave]);
  useFocusEffect(useCallback(()=>{
    if(Platform.OS!=='android')return undefined;
    const listener=BackHandler.addEventListener('hardwareBackPress',()=>{if(allowLeave)return false;confirmLeave();return true;});
    return()=>listener.remove();
  },[allowLeave,confirmLeave]));
  useEffect(()=>{
    if(Platform.OS!=='web'||allowLeave||(!dirty&&!busy&&!saving))return;
    const guard=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};
    globalThis.addEventListener('beforeunload',guard);
    return()=>globalThis.removeEventListener('beforeunload',guard);
  },[allowLeave,dirty,busy,saving]);
  useEffect(()=>{
    if(!allowLeave||savedDreamId)return;
    if(pendingLeave.current){const action=pendingLeave.current;pendingLeave.current=null;navigation.dispatch(action);}
    else if(leaveRequested.current){leaveRequested.current=false;if(router.canGoBack())router.back();else router.replace('/(tabs)/map');}
  },[allowLeave,navigation,savedDreamId]);
  const beginAction=()=>{if(!draftReady||discardingRef.current||busyRef.current||saving||savedRef.current)return false;busyRef.current=true;setBusy(true);return true;};
  const endAction=()=>{busyRef.current=false;setBusy(false);};

  const attachAudio = (uri: string | null) => {
    audioUriRef.current = uri;
    setAudioUri(uri);
  };

  useEffect(() => () => {
    void restorePlaybackMode();
    if (savedRef.current) return;
    void (async () => {
      const activeRecorder = recorderRef.current;
      try { await activeRecorder.stop(); } catch { /* recorder may already be stopped */ }
      const uri = activeRecorder.uri ?? audioUriRef.current;
      await deleteTransientAudio(uri);
    })();
  }, []);

  const discardAndClose = () => confirmLeave();
  const keepForLater=async()=>{
    if(audioUriRef.current||recordingRef.current||recorderState.isRecording)return;
    if(!beginAction())return;
    const draft={title,content,dreamDate,isLucid};
    try{
      discardingRef.current=true;
      await saveDraft(encodeRecoverableDraft(draft));
      leaveRequested.current=true;setAllowLeave(true);
    }catch{discardingRef.current=false;setDraftStorageError(true);OracleAlert.alert('Draft not saved','Device recovery storage is unavailable. Your text is still here.');}
    finally{endAction();}
  };

  const toggleRecording = async () => {
    if(!beginAction())return;
    try {
      if (!recordingRef.current && !recorderState.isRecording && !canRecordAudio) {
        router.push('/paywall');
        return;
      }
      if (recordingRef.current || recorderState.isRecording) {
        await recorder.stop();recordingRef.current=false;
        attachAudio(recorder.uri ?? null);
        await restorePlaybackMode();
        return;
      }
      const permission = await requestRecordingPermissionsAsync();
      if (!permission.granted) {
        OracleAlert.alert('Microphone permission needed', 'You can still type your dream. Voice recording is entirely optional.');
        return;
      }
      if (audioUriRef.current) {
        await deleteTransientAudio(audioUriRef.current);
        attachAudio(null);
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();recordingRef.current=true;
      if (hapticsEnabled) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(()=>undefined);
    } catch (error) {
      await restorePlaybackMode();
      OracleAlert.alert('Recording unavailable', error instanceof Error ? error.message : 'The recording could not be started.');
    }
    finally {endAction();}
  };

  const save = async () => {
    if(busyRef.current||saving||savedRef.current)return;
    const currentVault=useDreamStore.getState();
    if(currentVault.error||currentVault.loading){setFormError('The vault is not verified. Keep this draft and retry after checking the journal.');return;}
    if (!canCreate) {
      router.push('/paywall');
      return;
    }

    if(!beginAction())return;
    try {
      let finalAudioUri = audioUri;
      if (recordingRef.current || recorderState.isRecording) {
        await recorder.stop();recordingRef.current=false;
        finalAudioUri = recorder.uri ?? audioUri;
        attachAudio(finalAudioUri);
        await restorePlaybackMode();
      }
      const parsed = DreamDraftSchema.safeParse({ title, content, dreamDate, isLucid, audioUri: finalAudioUri });
      if (!parsed.success) {
        setFormError(parsed.error.issues[0]?.message ?? 'Check the dream details and try again.');
        return;
      }
      // Recording teardown can await native work; recheck immediately before writing.
      const latestVault=useDreamStore.getState();
      if(latestVault.error||latestVault.loading||latestVault.saving){setFormError('The vault changed while preparing the entry. Your draft is retained; retry after checking the journal.');return;}
      setFormError(null);
      const dream = await createDream(parsed.data);
      savedRef.current = true;
      // createDream can return after a failed hydrate. Never discard the recovery
      // draft or announce success unless the reloaded vault contains this record.
      const vault = useDreamStore.getState();
      const verified = vault.dreams.find(record => record.id === dream.id);
      if (vault.error || !verified || verified.title !== dream.title || verified.content !== dream.content || verified.dreamDate !== dream.dreamDate || verified.isLucid !== dream.isLucid) {
        try {
          await saveDraft(encodeRecoverableDraft({title,content,dreamDate,isLucid}));
        } catch {
          OracleAlert.alert('Recovery copy unavailable','The vault could not be verified and the recovery copy could not be written. Copy your dream text before closing this screen.');
          setFormError('Save could not be verified. Copy your dream text before leaving. Do not submit it again.');
          setAllowLeave(true);
          return;
        }
        await restorePlaybackMode();
        OracleAlert.alert('Dream save unverified','Your recovery draft has been retained. The journal could not confirm the saved entry. Do not submit it again until the vault has been checked.');
        leaveRequested.current=true;
        setAllowLeave(true);
        return;
      }
      // A failed recovery cleanup must not make a successful vault insert look failed.
      try{await clearDraft();}catch{OracleAlert.alert('Dream saved','The journal confirmed the saved dream, but its recovery copy could not be cleared. Check your next draft before saving.');}
      await restorePlaybackMode();
      if (hapticsEnabled) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(()=>undefined);
      setAllowLeave(true);
      setSavedDreamId(dream.id);
    } catch (error) {
      await restorePlaybackMode();
      const message = error instanceof Error ? error.message : 'The dream could not be saved to the local vault.';
      setFormError(message);
      OracleAlert.alert('Unable to save dream', `${message}

Your draft is still here so you can try again.`);
    }
    finally {endAction();}
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Stack.Screen options={{gestureEnabled:false}}/>
      <LinearGradient colors={['#141127', '#080A18', '#0F1220']} style={StyleSheet.absoluteFill} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[styles.header,compact&&styles.headerWrap]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close dream entry" style={styles.close} disabled={busy||saving} onPress={discardAndClose}><WebSafeIcon name="close" size={30} color={colours.text} /></Pressable>
          <Text style={[styles.headerTitle,compact&&{flex:1,textAlign:'center',fontSize:18}]}>Record Dream</Text>
          <Pressable accessibilityRole="button" disabled={!draftReady||busy||saving||vaultLoading||Boolean(vaultError)||Boolean(savedDreamId)} style={[styles.saveMini, (!title || !content) && styles.muted]} onPress={() => { void save(); }}><Text style={styles.saveMiniText}>Save</Text></Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {!canCreate ? (
            <Pressable onPress={() => router.push('/paywall')}>
              <LinearGradient colors={gradients.pro} style={styles.limitCard}>
                <WebSafeIcon name="sparkles" size={24} color="#FFE970" />
                <View style={{ flex: 1 }}><Text style={styles.limitTitle}>Your free constellation is full</Text><Text style={styles.limitBody}>Upgrade to Pro for unlimited dreams and the full map timeline.</Text></View>
              </LinearGradient>
            </Pressable>
          ) : null}

          {vaultError||vaultLoading?<Text accessibilityRole="alert" style={styles.error}>{vaultError?'The dream vault could not be verified. Keep your draft; saving is paused until a successful vault read.':'Checking the dream vault before saving…'}</Text>:null}
          {recovered?<View style={{padding:12,borderRadius:12,backgroundColor:'#25233A',marginBottom:10}}><Text style={{...typography.bodyStrong,color:colours.violetBright}}>Recovered unfinished dream</Text><Text style={{...typography.caption,color:colours.textMuted}}>Your text was restored from this device. Voice notes are not recovered.</Text></View>:null}
          {draftReadBlocked?<GlassCard style={{padding:14,gap:10}}><Text accessibilityRole="alert" style={styles.error}>Existing draft recovery could not be read. It has not been replaced or cleared.</Text><Text style={styles.boundary}>Retry first. If you deliberately discard the unreadable recovery copy, its contents may be lost.</Text><OracleButton label="Retry draft recovery" secondary onPress={()=>setDraftRetry(v=>v+1)}/><Pressable accessibilityRole="button" disabled={busy} style={{minHeight:44,justifyContent:'center'}} onPress={()=>OracleAlert.alert('Discard unreadable draft?','This deletes only the unfinished recovery copy, not saved dreams. It cannot be undone.',[{text:'Cancel',style:'cancel'},{text:'Discard recovery copy',style:'destructive',onPress:()=>{if(busyRef.current)return;busyRef.current=true;setBusy(true);void clearDraft().then(()=>setDraftRetry(v=>v+1)).catch(()=>OracleAlert.alert('Recovery copy not cleared','The removal could not be verified. Retry recovery.')).finally(()=>{busyRef.current=false;setBusy(false);});}}])}><Text style={styles.error}>Discard unreadable recovery copy</Text></Pressable></GlassCard>:!draftReady?<Text accessibilityLiveRegion="polite" style={styles.boundary}>Checking unfinished dream recovery…</Text>:null}
          {draftStorageError?<View><Text accessibilityRole="alert" style={styles.error}>Draft recovery could not be verified. Your current words remain on screen.</Text><Pressable accessibilityRole="button" onPress={()=>setWriteRetry(v=>v+1)} disabled={busy||saving} style={{minHeight:44,justifyContent:'center'}}><Text style={{...typography.bodyStrong,color:colours.violetBright}}>Retry draft backup</Text></Pressable></View>:null}
          {draftReady&&!draftStorageError&&draftStatus!=='idle'?<Text accessibilityLiveRegion="polite" style={styles.boundary}>{draftStatus==='writing'?'Verifying local draft…':'Local text recovery verified · not yet a journal entry'}</Text>:null}
          <View style={styles.entryHeader}>
            <Image accessible={false} source={require('../../assets/branding/veil.jpg')} resizeMode="cover" style={styles.entryArt} />
            <LinearGradient colors={['rgba(9,10,25,0.64)', 'rgba(9,10,25,0.94)']} style={StyleSheet.absoluteFill} />
            <Text style={styles.entryLabel}>Dream title</Text>
            <TextInput
              accessibilityLabel="Dream title"
              editable={draftReady&&!busy&&!saving&&!savedRef.current}
              value={title}
              onChangeText={setTitle}
              placeholder="Name the dream…"
              placeholderTextColor={colours.textFaint}
              style={styles.titleInput}
              maxLength={120}
              returnKeyType="next"
              onSubmitEditing={() => contentRef.current?.focus()}
            />
            <View style={styles.dateRow}>
              <WebSafeIcon name="calendar-outline" size={19} color={colours.violetBright} />
              <Text style={styles.dateLabel}>Dream date</Text>
              <TextInput
                editable={draftReady&&!busy&&!saving&&!savedRef.current}
                value={dreamDate}
                onChangeText={setDreamDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colours.textFaint}
                style={styles.dateInput}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                accessibilityLabel="Dream date in year month day format"
              />
            </View>
            <View style={styles.dateShortcuts}>{[0,-1].map(offset=><Pressable key={offset} accessibilityRole="button" disabled={!draftReady||busy||saving||savedRef.current} onPress={()=>{const date=captureDateOffset(new Date(),offset);if(date)setDreamDate(date);}} style={styles.dateChip}><Text style={styles.promptText}>{offset===0?'Today':'Yesterday'}</Text></Pressable>)}</View>
          </View>

          <View style={styles.promptHeader}><Text style={styles.promptLabel}>MEMORY KEYS</Text><Text style={styles.promptHint}>Tap to reveal a memory cue</Text></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.prompts}>
            {promptRows.map((prompt) => (
              <Pressable key={prompt} accessibilityRole="button" accessibilityState={{selected:memoryKey===prompt}} style={[styles.prompt,memoryKey===prompt&&{borderColor:colours.violetBright,backgroundColor:'#30254B'}]} onPress={() => {
                setMemoryKey(current => current === prompt ? null : prompt);
              }}><Text style={styles.promptText}>{prompt}</Text></Pressable>
            ))}
          </ScrollView>

          <GlassCard style={styles.contentCard} strong>
            <Text style={styles.contentLabel}>Dream memory</Text>
            {memoryKey ? <Pressable accessibilityRole="button" onPress={() => contentRef.current?.focus()} style={{padding:12,marginHorizontal:12,marginTop:8,borderRadius:12,backgroundColor:'#24213A'}}><Text style={{...typography.caption,color:colours.violetBright}}>MEMORY CUE · {memoryKey}</Text><Text style={{...typography.caption,color:colours.textMuted,marginTop:4}}>Tap to write in your own words. This cue is not saved or analysed.</Text></Pressable> : null}
            <TextInput
              accessibilityLabel="Dream memory"
              editable={draftReady&&!busy&&!saving&&!savedRef.current}
              ref={contentRef}
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
              placeholder="Start with the detail you can still see, hear or feel…"
              placeholderTextColor={colours.textFaint}
              style={styles.contentInput}
              maxLength={20_000}
            />
            <View style={styles.counterRow}><Text style={styles.counter}>{wordCount.toLocaleString()} {wordCount===1?'word':'words'} · {content.length.toLocaleString()} / 20,000</Text></View>
          </GlassCard>

          <GlassCard style={styles.optionCard}>
            <View style={styles.optionRow}>
              <View style={[styles.optionIcon, { backgroundColor: 'rgba(86,232,255,0.11)' }]}><WebSafeIcon name="eye-outline" size={23} color={colours.cyan} /></View>
              <View style={styles.optionText}><Text style={styles.optionTitle}>Lucid Dream</Text><Text style={styles.optionBody}>Were you aware you were dreaming?</Text></View>
              <Switch accessibilityLabel="Lucid dream" disabled={!draftReady||busy||saving||savedRef.current} value={isLucid} onValueChange={setIsLucid} trackColor={{ false: '#2D2A3B', true: colours.violet }} thumbColor={colours.white} />
            </View>
          </GlassCard>

          <GlassCard style={styles.optionCard}>
            <View style={styles.optionRow}>
              <View style={[styles.optionIcon, { backgroundColor: 'rgba(255,105,200,0.11)' }]}><WebSafeIcon name={recorderState.isRecording ? 'stop' : 'mic-outline'} size={23} color={colours.pink} /></View>
              <View style={styles.optionText}><Text style={styles.optionTitle}>{recorderState.isRecording ? `Recording · ${seconds}s` : audioUri ? 'Voice note attached' : canRecordAudio ? 'Private voice note' : 'Pro voice memories'}</Text><Text style={styles.optionBody}>{audioUri ? 'Stored with this dream on your device.' : canRecordAudio ? 'Optional audio memory, kept locally.' : `The free tier includes ${audioLimit} attached voice memories.`}</Text></View>
              <Pressable accessibilityRole="button" accessibilityLabel={recorderState.isRecording ? 'Stop recording' : canRecordAudio ? 'Record voice note' : 'View Pro voice memories'} disabled={!draftReady||busy||saving} style={[styles.recordButton, recorderState.isRecording && styles.recording,(busy||saving)&&{opacity:.5}]} onPress={() => { void toggleRecording(); }}>
                <WebSafeIcon name={recorderState.isRecording ? 'stop' : 'mic'} size={20} color={colours.white} />
              </Pressable>
            </View>
          </GlassCard>

          <GlassCard style={styles.oracleCard}>
            <View style={styles.oracleRow}>
              <WebSafeIcon name="hardware-chip-outline" size={25} color={colours.violetBright} />
              <Text style={styles.oracleText}>On save, the local oracle reads for symbols, mood and themes, then places this dream on your map. Your words stay on this device.</Text>
            </View>
          </GlassCard>

          {formError ? <Text accessibilityRole="alert" style={styles.error}>{formError}</Text> : null}
          <OracleButton label={canCreate ? 'Save & enter the dream' : 'View Pro options'} onPress={() => { void save(); }} loading={saving} disabled={!draftReady||busy||vaultLoading||Boolean(vaultError)||Boolean(savedDreamId)} style={styles.primary} />
          {hasRecoverableDraft({title,content,dreamDate,isLucid},todayIso())&&!audioUri&&!recorderState.isRecording?<Pressable accessibilityRole="button" disabled={busy||saving||!draftReady} onPress={()=>void keepForLater()} style={{minHeight:48,marginTop:10,borderRadius:14,borderWidth:1,borderColor:colours.borderStrong,alignItems:'center',justifyContent:'center',backgroundColor:'#211A35'}}><Text style={{...typography.bodyStrong,color:colours.violetBright}}>Keep draft for later</Text></Pressable>:null}
          <Text style={styles.boundary}>Unfinished text is kept locally for recovery until saved or discarded. Voice notes are not recovered.</Text>
          <Text style={styles.boundary}>Symbolic reflection only — not diagnosis, prediction, or objective truth.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colours.void },
  flex: { flex: 1 },
  header: { height: 72, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18 },
  headerWrap:{height:'auto',minHeight:72,paddingVertical:8,gap:6},
  dateShortcuts:{flexDirection:'row',flexWrap:'wrap',gap:8,paddingBottom:12},dateChip:{minHeight:44,justifyContent:'center',paddingHorizontal:14,borderWidth:1,borderColor:colours.borderStrong,borderRadius:12},
  close: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colours.surfaceRaised, borderWidth: 1, borderColor: colours.border },
  headerTitle: { ...typography.h2, color: colours.text },
  saveMini: { minWidth: 76, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: '#5B358B', borderWidth: 1, borderColor: '#987BB6' },
  saveMiniText: { ...typography.bodyStrong, color: colours.white },
  muted: { opacity: 0.45 },
  scroll: { paddingHorizontal: 20, paddingBottom: 56, width: '100%', maxWidth: 780, alignSelf: 'center' },
  limitCard: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 16, borderRadius: radius.lg, marginBottom: 18 },
  limitTitle: { ...typography.bodyStrong, color: colours.white },
  limitBody: { ...typography.caption, color: 'rgba(255,255,255,0.78)', marginTop: 2 },
  entryHeader: { borderRadius: radius.lg, borderWidth: 1, borderColor: colours.borderStrong, overflow: 'hidden', paddingHorizontal: 18, paddingTop: 18 },
  entryArt: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  entryLabel: { ...typography.overline, color: colours.cyan },
  titleInput: { ...typography.h2, position: 'relative', color: colours.text, minHeight: 66, paddingVertical: 12 },
  dateRow: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: colours.border },
  dateLabel: { ...typography.caption, color: colours.textMuted, flex: 1 },
  dateInput: { ...typography.bodyStrong, color: colours.text, textAlign: 'right', minWidth: 112, paddingVertical: 10 },
  promptHeader: { marginTop: 24, flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center', justifyContent: 'space-between' },
  promptLabel: { ...typography.overline, color: colours.textMuted },
  promptHint: { ...typography.caption, color: colours.textFaint },
  prompts: { gap: 9, paddingVertical: 13 },
  prompt: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 15, paddingVertical: 10, borderRadius: radius.pill, borderWidth: 1, borderColor: colours.borderStrong, backgroundColor: 'rgba(157,92,255,0.08)' },
  promptText: { ...typography.caption, color: colours.violetBright },
  contentCard: { marginTop: 4, borderColor: '#514462' },
  contentLabel: { ...typography.overline, color: colours.violetBright, marginHorizontal: 18, marginTop: 18 },
  contentInput: { ...typography.body, color: colours.text, minHeight: 180, padding: 18, lineHeight: 26 },
  counterRow: { alignItems: 'flex-end', paddingHorizontal: 16, paddingBottom: 12 },
  counter: { ...typography.caption, color: colours.textFaint },
  optionCard: { marginTop: 14 },
  optionRow: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 13 },
  optionIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  optionText: { flex: 1 },
  optionTitle: { ...typography.bodyStrong, color: colours.text },
  optionBody: { ...typography.caption, color: colours.textMuted, marginTop: 2 },
  recordButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colours.pink, ...shadows.glow },
  recording: { backgroundColor: colours.danger },
  oracleCard: { marginTop: 14, borderColor: 'rgba(157,92,255,0.28)' },
  oracleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 13, padding: 17 },
  oracleText: { ...typography.caption, lineHeight: 20, color: colours.textMuted, flex: 1 },
  error: { ...typography.caption, color: colours.danger, marginTop: 14 },
  primary: { marginTop: 20 },
  boundary: { ...typography.caption, color: colours.textFaint, textAlign: 'center', marginTop: 14 },
});
