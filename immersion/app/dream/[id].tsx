import { useCallback,useMemo,useRef,useState } from 'react';
import { AppState,Image,Platform,Pressable, StyleSheet, Text, View,useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router,useFocusEffect,useLocalSearchParams } from 'expo-router';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Screen } from '@/components/ui/Screen';
import { MoodSeal } from '@/components/ui/MoodSeal';
import { compareDreams,describeDreamSpan } from '@/core/map/livingUniverse';
import { orbAppearance,orbFamilyLabels,orbColourName } from '@/core/map/orbAppearance';
import { DreamMeaningsReading } from '@/components/ui/DreamMeaningsReading';
import { GlassCard } from '@/components/ui/GlassCard';
import { TagPill } from '@/components/ui/TagPill';
import { SectionLabel } from '@/components/ui/Typography';
import { useDreamStore } from '@/stores/useDreamStore';
import { readingPresentation } from '@/core/analysis/readingPresentation';
import { MOOD_PALETTE } from '@/core/analysis/lexicons';
import { formatDreamDate } from '@/utils/date';
import { colours, radius, spacing, typography } from '@/theme/tokens';
import { OracleAlert } from '@/services/ui/OracleAlert';

export default function DreamDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const {width,fontScale}=useWindowDimensions();
  const narrowHeader=width<340||fontScale>1.35;
  const [expandedDream, setExpandedDream] = useState<string | null>(null);
  const [compareId,setCompareId]=useState<string|null>(null);
  const [showEvidence,setShowEvidence]=useState(false);
  const [busy,setBusy]=useState(false);
  const [relatedLimit,setRelatedLimit]=useState(8);
  const busyRef=useRef(false);
  const vaultError=useDreamStore(state=>state.error);
  const vaultLoading=useDreamStore(state=>state.loading);
  const dreams = useDreamStore((state) => state.dreams);
  const connections = useDreamStore((state) => state.connections);
  const deleteDream = useDreamStore((state) => state.deleteDream);
  const updateDreamFlags = useDreamStore((state) => state.updateDreamFlags);
  const setSelectedDream = useDreamStore((state) => state.setSelectedDream);
  const dream = vaultError?undefined:dreams.find((item) => item.id === id);
  const presentation=useMemo(()=>dream?readingPresentation(dream):null,[dream]);
  const related = useMemo(() => {
    if (!dream) return [];
    const byId=new Map(dreams.map(d=>[d.id,d]));
    return connections
      .filter((connection) => connection.fromDreamId === dream.id || connection.toDreamId === dream.id)
      .map((connection) => ({ connection, dream: byId.get(connection.fromDreamId === dream.id ? connection.toDreamId : connection.fromDreamId) }))
      .filter((entry): entry is { connection: typeof connections[number]; dream: typeof dreams[number] } => Boolean(entry.dream))
      .sort((a, b) => b.connection.score - a.connection.score);
  }, [dream, dreams, connections]);

  const player = useAudioPlayer(dream?.audioUri ?? null);
  const playerStatus = useAudioPlayerStatus(player);
  useFocusEffect(useCallback(()=>{
    const pause=()=>{try{player.pause();}catch{/* disposed audio */}};
    const sync=(state=AppState.currentState)=>{if(state==='background'||state==='inactive'||(Platform.OS==='web'&&typeof document!=='undefined'&&document.hidden))pause();};
    const visibility=()=>sync();
    const subscription=AppState.addEventListener('change',sync);
    if(Platform.OS==='web'&&typeof document!=='undefined')document.addEventListener('visibilitychange',visibility);
    return()=>{subscription.remove();if(Platform.OS==='web'&&typeof document!=='undefined')document.removeEventListener('visibilitychange',visibility);pause();};
  },[player]));

  if (!dream) {
    return <Screen><View style={styles.missing}><Text style={styles.missingTitle}>{vaultError?'Vault unavailable':vaultLoading?'Checking dream vault…':'Dream not found'}</Text>{vaultError?<Text style={styles.date}>The journal read could not be verified. Keep the existing storage intact and retry from the journal.</Text>:null}<Pressable onPress={() => router.canGoBack()?router.back():router.replace('/(tabs)/journal')}><Text style={styles.backLink}>Return to the journal</Text></Pressable></View></Screen>;
  }

  const reading= presentation?.analysis??dream.analysis;
  const palette = MOOD_PALETTE[dream.analysis.dominantMood];
  const signature = orbAppearance(dream.id);
  const signatureName=orbFamilyLabels[signature.family];

  const updateFlagsSafely = async (flags: { isPinned?: boolean; isFavourite?: boolean }) => {
    if(busyRef.current)return;
    const state=useDreamStore.getState();if(state.error||state.loading||state.saving){OracleAlert.alert('Vault unavailable','Retry the journal read before changing this dream.');return;}
    busyRef.current=true;setBusy(true);
    try {
      await updateDreamFlags(dream.id, flags);
    } catch (error) {
      OracleAlert.alert('Dream update failed', error instanceof Error ? error.message : 'The change could not be saved to the local vault.');
    } finally {busyRef.current=false;setBusy(false);}
  };

  const deleteDreamSafely = async () => {
    if(busyRef.current)return;
    const state=useDreamStore.getState();if(state.error||state.loading||state.saving){OracleAlert.alert('Vault unavailable','Retry the journal read before changing this dream.');return;}
    busyRef.current=true;setBusy(true);
    try {
      try{player.pause();}catch{/* audio already stopped */}
      await deleteDream(dream.id);
      router.replace('/(tabs)/journal');
    } catch (error) {
      OracleAlert.alert('Delete failed', error instanceof Error ? error.message : 'The dream could not be removed from the local vault.');
    } finally {busyRef.current=false;setBusy(false);}
  };

  const confirmDelete = () => OracleAlert.alert('Delete this dream?', 'This removes the dream and rebuilds its connections. Vault Echo will discard its previous checkpoint before deletion only if no other missing dreams are detected in it. External backups you have already saved are not changed.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => { void deleteDreamSafely(); } },
  ]);

  return (
    <Screen header={
      <View style={[styles.header,narrowHeader&&styles.headerWrap]}>
        <Pressable style={styles.circleButton} onPress={() => router.canGoBack()?router.back():router.replace('/(tabs)/journal')} accessibilityRole="button" accessibilityLabel="Go back"><WebSafeIcon name="chevron-back" size={26} color={colours.text} /></Pressable>
        <View style={[styles.headerActions,narrowHeader&&{flexWrap:'wrap',flexShrink:1}]}>
          <Pressable style={styles.smallCircleButton} onPress={() => { setSelectedDream(dream.id); router.replace({pathname:'/(tabs)/map',params:{focus:dream.id}}); }} accessibilityRole="button" accessibilityLabel="Locate dream on map"><WebSafeIcon name="locate-outline" size={20} color={colours.cyan} /></Pressable>
          <Pressable style={styles.smallCircleButton} disabled={busy} accessibilityRole="button" accessibilityState={{selected:dream.isPinned,disabled:busy}} onPress={() => { void updateFlagsSafely({ isPinned: !dream.isPinned }); }} accessibilityLabel={dream.isPinned ? 'Unpin dream' : 'Pin dream'}><WebSafeIcon name={dream.isPinned ? 'pin' : 'pin-outline'} size={20} color={dream.isPinned ? colours.cyan : colours.textMuted} /></Pressable>
          <Pressable style={styles.smallCircleButton} disabled={busy} accessibilityRole="button" accessibilityState={{selected:dream.isFavourite,disabled:busy}} onPress={() => { void updateFlagsSafely({ isFavourite: !dream.isFavourite }); }} accessibilityLabel={dream.isFavourite ? 'Remove favourite' : 'Favourite dream'}><WebSafeIcon name={dream.isFavourite ? 'star' : 'star-outline'} size={20} color={dream.isFavourite ? colours.amber : colours.textMuted} /></Pressable>
          <Pressable style={[styles.smallCircleButton, styles.delete]} onPress={confirmDelete} disabled={busy} accessibilityRole="button" accessibilityLabel="Delete dream"><WebSafeIcon name="trash-outline" size={20} color={colours.danger} /></Pressable>
        </View>
      </View>
    } contentStyle={styles.content}>
      <LinearGradient colors={[`${palette.primary}28`, '#101022', '#0D0E1D']} start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }}
        style={[styles.hero, { borderColor: `${palette.glow}42` }]}>
        <Image source={require('../../assets/branding/veil.jpg')} accessible={false} resizeMode="cover" style={styles.heroArt}/>
        <LinearGradient colors={['#0A0C1AE8',`${signature.primary}30`,'#0C1021F5']} locations={[0,.45,1]} style={StyleSheet.absoluteFill}/>
        <View style={styles.heroRow}>
          <View accessible={false} style={[styles.signatureFrame,{borderColor:signature.glow+'70'},!narrowHeader&&{width:112,height:112}]}><MoodSeal dreamId={dream.id} size={narrowHeader?72:96}/></View>
          <View style={styles.heroMeta}>
            <Text style={[styles.heroKicker,{color:signature.glow}]}>MEMORY RECORD</Text>
            <Text style={styles.date}>{formatDreamDate(dream.dreamDate)}</Text>
            <Text style={[styles.heroMood, { color: palette.glow }]}>{palette.label}{dream.isLucid ? ' · Lucid' : ''}</Text>
          </View>
        </View>
        <Text accessibilityRole="header" style={styles.title}>{dream.title}</Text>
        <Pressable accessibilityRole="button" onPress={() => { setSelectedDream(dream.id); router.replace({pathname:'/(tabs)/map',params:{focus:dream.id}}); }} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:8,marginTop:8}}><WebSafeIcon name="locate-outline" size={19} color={signature.glow}/><Text style={{...typography.caption,color:signature.glow,flex:1}}>Astral signature · {signatureName} · {orbColourName(signature.paletteIndex)} · locate on map</Text><WebSafeIcon name="arrow-forward" size={17} color={signature.glow}/></Pressable>
      </LinearGradient>

      <Pressable accessibilityRole="button" accessibilityLabel="Return to Sleep" onPress={()=>{try{player.pause();}catch{/* already stopped */}router.push('/return-to-sleep');}} style={{marginTop:16,padding:14,borderRadius:16,minHeight:54,borderWidth:1,borderColor:colours.borderStrong,backgroundColor:'#171326',flexDirection:'row',alignItems:'center',gap:10}}><WebSafeIcon name="moon-outline" size={24} color={colours.lunar}/><View style={{flex:1}}><Text style={{...typography.bodyStrong,color:colours.text}}>Return to Sleep</Text><Text style={{...typography.caption,color:colours.textMuted}}>Beyond the Waking Veil · rest after recording</Text></View><WebSafeIcon name="chevron-forward" size={18} color={colours.textMuted}/></Pressable>
      <SectionLabel style={styles.section}>In your words</SectionLabel>
      <GlassCard>
        <Text selectable numberOfLines={dream.content.length > 500 && expandedDream !== dream.id ? 6 : undefined} style={styles.raw}>{dream.content}</Text>
        {dream.content.length > 500 && (
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: expandedDream === dream.id }}
            style={styles.readMore} onPress={() => setExpandedDream(expandedDream === dream.id ? null : dream.id)}>
            <Text style={styles.readMoreText}>{expandedDream === dream.id ? 'Show less' : 'Read full entry'}</Text>
          </Pressable>
        )}
      </GlassCard>

      <DreamMeaningsReading key={dream.id} content={dream.content} current={dream} records={dreams}/>

      <SectionLabel style={styles.section}>Oracle Summary</SectionLabel>
      {presentation?.recomputed?<Text style={[styles.date,{marginBottom:10}]}>Refreshed on this screen using the latest local reading logic. Your saved entry and map identity remain unchanged.</Text>:null}
      <GlassCard><Text style={styles.readingKicker}>01 · WHAT WAS RECORDED</Text><Text selectable style={styles.cardText}>{reading.summary}</Text></GlassCard>

      <SectionLabel style={styles.section}>Narrative Reflection</SectionLabel>
      <GlassCard strong style={{ borderColor: `${palette.primary}55` }}>
        <LinearGradient colors={[`${palette.primary}15`, 'transparent']} style={StyleSheet.absoluteFill} />
        <Text style={[styles.readingKicker,{color:palette.glow}]}>02 · ANOTHER VIEW OF THE ACCOUNT</Text><Text selectable style={styles.reflection}>{reading.interpretation}</Text><Text style={styles.readingNote}>A symbolic lens, not a verdict. Keep what resonates with your own experience.</Text>
      </GlassCard>

      {dream.analysis.emotions.length > 0 && <>
      <SectionLabel style={styles.section}>Emotional cues in the wording</SectionLabel>
      <View style={styles.track}><View style={[styles.fill, { width: `${Math.round(dream.analysis.emotionalIntensity * 100)}%`, backgroundColor: palette.glow }]} /></View>
      <Text style={[styles.mood, { color: palette.glow }]}>{palette.label}</Text><Text style={styles.date}>Relative intensity of language cues, not a measurement of your actual emotional state.</Text>
      </>}

      <SectionLabel style={styles.section}>Emotional language cues</SectionLabel>
      {presentation?.recomputed?<Text style={[styles.date,{marginBottom:10}]}>Journal links below use the original tags. Your refreshed reading and Insights use the updated wording.</Text>:null}
      <View style={styles.wrap}>{!dream.analysis.emotions.length && <Text style={styles.date}>The wording leaves the feeling open.</Text>}{dream.analysis.emotions.map((emotion) => <TagPill key={emotion.key} label={emotion.key} accent={palette.glow} />)}</View>

      <SectionLabel style={styles.section}>{presentation?.recomputed?'Saved symbols':'Symbols'}</SectionLabel>
      <View style={styles.wrap}>{!dream.analysis.symbols.length && <Text style={styles.date}>The local oracle found no matching symbols in this entry.</Text>}{dream.analysis.symbols.map((symbol) => <Pressable key={symbol.canonical} accessibilityRole="button" accessibilityLabel={'Explore symbol '+symbol.label} onPress={()=>router.push({pathname:'/(tabs)/journal',params:{query:'symbolid:'+symbol.canonical}})} style={styles.motifChip}><Text style={styles.motifText}>{symbol.label} ↗</Text></Pressable>)}</View>

      {dream.analysis.themes.length>0?<><SectionLabel style={styles.section}>{presentation?.recomputed?'Saved themes':'Themes to explore'}</SectionLabel><View style={styles.wrap}>{dream.analysis.themes.map(theme=><Pressable key={theme.key} accessibilityRole="button" accessibilityLabel={'Explore theme '+theme.label} onPress={()=>router.push({pathname:'/(tabs)/journal',params:{query:'themeid:'+theme.key}})} style={styles.motifChip}><Text style={[styles.motifText,{color:palette.glow}]}>{theme.label} ↗</Text></Pressable>)}</View><Text style={{...typography.caption,color:colours.textMuted,marginTop:8}}>Possible threads in the wording, not fixed meanings.</Text></>:null}
      {dream.analysis.symbols.length>0?<GlassCard style={{marginTop:10,padding:14}}>
        <Pressable accessibilityRole="button" accessibilityState={{expanded:showEvidence}} onPress={()=>setShowEvidence(v=>!v)} style={{minHeight:44,flexDirection:'row',alignItems:'center',gap:8}}>
          <Text style={{...typography.bodyStrong,color:colours.text,flex:1}}>How the oracle found these symbols</Text><Text style={{color:colours.violetBright}}>{showEvidence?'−':'+'}</Text>
        </Pressable>
        {showEvidence?<><Text style={{...typography.caption,color:colours.textMuted,marginBottom:8}}>These are word matches from your entry, not fixed meanings or proof of an interpretation.</Text>{dream.analysis.symbols.map(s=><View key={s.canonical} style={{paddingVertical:8,borderTopWidth:1,borderTopColor:colours.border}}><Text style={{...typography.bodyStrong,color:palette.glow}}>{s.label}</Text><Text selectable style={{...typography.caption,color:colours.textMuted}}>{s.evidence.map(e=>'“'+e+'”').join(' · ')||'No matched wording available'}</Text></View>)}</>:null}
      </GlassCard>:null}
      {dream.audioUri ? (
        <GlassCard style={styles.audioCard}>
          <Pressable accessibilityRole="button" accessibilityLabel={playerStatus.playing?'Pause voice note':'Play voice note'} style={styles.audioRow} onPress={() => { if (playerStatus.playing) player.pause(); else player.play(); }}>
            <View style={styles.audioIcon}><WebSafeIcon name={playerStatus.playing ? 'pause' : 'play'} size={23} color={colours.white} /></View>
            <View style={{ flex: 1 }}><Text style={styles.audioTitle}>Dream voice note</Text><Text style={styles.audioBody}>Stored privately on this device</Text></View>
          </Pressable>
        </GlassCard>
      ) : null}

      <SectionLabel style={styles.section}>Questions to Carry</SectionLabel>
      <GlassCard>
        <Text style={styles.readingKicker}>03 · YOUR OWN REFLECTION</Text>
        <View style={styles.questions}>{reading.reflectionPrompts.map((prompt, index) => <View key={prompt} style={[styles.question, index > 0 && styles.questionDivider]}><Text style={styles.questionNumber}>{String(index + 1).padStart(2, '0')}</Text><Text style={styles.questionText}>{prompt}</Text></View>)}</View>
      </GlassCard>

      {related.length ? (
        <>
          <SectionLabel style={styles.section}>Connected Dreams</SectionLabel>
          <Text style={{...typography.caption,color:colours.textMuted,marginBottom:8}}>Resonance is a local similarity score, not the likelihood of a supernatural connection.</Text>
          <GlassCard>
            {related.slice(0,relatedLimit).map(({ dream: linked, connection }, index) => (
              <View key={linked.id}>
              <Pressable accessibilityRole="button" style={[styles.related, index > 0 && styles.questionDivider]} onPress={() => router.push(`/dream/${linked.id}`)}>
                <View style={[styles.relatedDot, { backgroundColor: MOOD_PALETTE[linked.analysis.dominantMood].glow }]} />
                <View style={{ flex: 1 }}><Text numberOfLines={1} style={styles.relatedTitle}>{linked.title}</Text><Text style={styles.relatedSub}>{Math.round(connection.score * 100)}% resonance · {connection.reasons.join(' · ')}</Text></View>
                <WebSafeIcon name="arrow-forward" size={18} color={colours.textFaint} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityState={{expanded:compareId===linked.id}} onPress={()=>setCompareId(v=>v===linked.id?null:linked.id)} style={{minHeight:44,paddingHorizontal:16,justifyContent:'center'}}><Text style={{...typography.caption,color:colours.violetBright}}>{compareId===linked.id?'Hide comparison':'Compare these dreams'} {compareId===linked.id?'−':'+'}</Text></Pressable>
              {compareId===linked.id?(()=>{const match=compareDreams(dream,linked);return <View style={{padding:14,margin:10,borderRadius:14,backgroundColor:'#211D35',gap:8}}><Text style={{...typography.caption,color:colours.cyan}}>SHARED MOTIFS · {describeDreamSpan(match.daysApart)}</Text><Text style={{...typography.body,color:colours.text}}>{match.shared.map(m=>m.label).join(' · ')||'No identical matched motifs; the graph may use other signals.'}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}><View style={{flex:1,minWidth:100}}><Text style={{...typography.caption,color:colours.textMuted}}>This dream · {dream.dreamDate}</Text><Text style={{...typography.bodyStrong,color:palette.glow}}>{palette.label}</Text></View><View style={{flex:1,minWidth:100}}><Text style={{...typography.caption,color:colours.textMuted}}>Connected dream · {linked.dreamDate}</Text><Text style={{...typography.bodyStrong,color:MOOD_PALETTE[linked.analysis.dominantMood].glow}}>{MOOD_PALETTE[linked.analysis.dominantMood].label}</Text></View></View><Text style={{...typography.caption,color:colours.textMuted}}>Mood labels reflect matched wording, not proof of an emotional change.</Text><Text style={{...typography.caption,color:colours.textMuted}}>Only in this dream: {match.onlyA.map(m=>m.label).join(' · ')||'None detected'}</Text><Text style={{...typography.caption,color:colours.textMuted}}>Only in the connected dream: {match.onlyB.map(m=>m.label).join(' · ')||'None detected'}</Text></View>;})():null}
              </View>
            ))}
            {related.length>relatedLimit?<Pressable accessibilityRole="button" onPress={()=>setRelatedLimit(n=>n+8)} style={{minHeight:44,padding:14}}><Text style={{...typography.caption,color:colours.violetBright}}>Reveal more connections · {related.length-relatedLimit} remaining</Text></Pressable>:null}
          </GlassCard>
        </>
      ) : null}

      <Text style={styles.disclaimer}>{dream.analysis.disclaimer}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerWrap:{height:'auto',minHeight:76,flexWrap:'wrap',gap:8,paddingVertical:12},
  header: { height: 76, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, backgroundColor: '#080914' },
  circleButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: colours.surfaceRaised, borderWidth: 1, borderColor: colours.border, alignItems: 'center', justifyContent: 'center' },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  smallCircleButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: colours.surfaceRaised, borderWidth: 1, borderColor: colours.border, alignItems: 'center', justifyContent: 'center' },
  delete: { borderColor: 'rgba(255,107,125,0.28)' },
  content: { paddingTop: 20 },
  hero: { borderRadius: radius.lg, padding: 18, borderWidth: 1,overflow:'hidden' },
  heroArt:{position:'absolute',top:0,left:0,width:'100%',height:'100%',opacity:.82},
  signatureFrame:{width:88,height:88,borderRadius:21,borderWidth:1,backgroundColor:'#0B0B19B8',alignItems:'center',justifyContent:'center'},
  heroKicker:{...typography.overline,fontSize:10,letterSpacing:1.7,marginBottom:5},
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  heroMeta: { flex: 1,minWidth:0 },
  heroMood: { ...typography.caption, marginTop: 4 },
  title: { ...typography.h1, color: colours.text, marginTop: 16 },
  date: { ...typography.caption, color: colours.textMuted },
  section: { marginTop: spacing.xl, marginBottom: spacing.sm },
  track: { height: 7, borderRadius: 5, backgroundColor: colours.surfaceRaised, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  mood: { ...typography.bodyStrong, marginTop: 9 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  motifChip:{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderRadius:14,borderWidth:1,borderColor:colours.borderStrong,backgroundColor:'#211B35'},motifText:{...typography.caption,color:colours.violetBright},
  readingKicker:{...typography.overline,color:colours.violetBright,paddingHorizontal:20,paddingTop:16,letterSpacing:1.2},
  readingNote:{...typography.caption,color:colours.textMuted,paddingHorizontal:20,paddingBottom:18},
  cardText: { ...typography.body, color: colours.text, lineHeight: 27, padding: 20 },
  raw: { ...typography.body, fontSize: 17, lineHeight: 28, color: colours.text, padding: 20 },
  readMore: { paddingHorizontal: 20, minHeight: 44, justifyContent: 'center', borderTopWidth: 1, borderTopColor: colours.border },
  readMoreText: { ...typography.bodyStrong, color: colours.violetBright },
  reflection: { ...typography.body, color: colours.text, lineHeight: 27, padding: 20, borderLeftWidth: 2, borderLeftColor: colours.violetBright },
  audioCard: { marginTop: spacing.lg },
  audioRow: { padding: 16, flexDirection: 'row', alignItems: 'center', gap: 13 },
  audioIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: colours.violet, alignItems: 'center', justifyContent: 'center' },
  audioTitle: { ...typography.bodyStrong, color: colours.text },
  audioBody: { ...typography.caption, color: colours.textMuted },
  questions: { paddingHorizontal: 18 },
  question: { flexDirection: 'row', gap: 14, paddingVertical: 17 },
  questionDivider: { borderTopWidth: 1, borderTopColor: colours.border },
  questionNumber: { ...typography.overline, color: colours.violetBright },
  questionText: { ...typography.body, color: colours.text, flex: 1 },
  related: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 72, paddingHorizontal: 18 },
  relatedDot: { width: 11, height: 11, borderRadius: 6 },
  relatedTitle: { ...typography.bodyStrong, color: colours.text },
  relatedSub: { ...typography.caption, color: colours.textMuted, marginTop: 3 },
  disclaimer: { ...typography.caption, color: colours.textFaint, lineHeight: 19, marginTop: 18, marginBottom: 18 },
  missing: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  missingTitle: { ...typography.h2, color: colours.text },
  backLink: { ...typography.bodyStrong, color: colours.violetBright, marginTop: 14 },
});
