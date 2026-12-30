import { useEffect,useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View,useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArchaeologyPanel } from '@/components/ui/ArchaeologyPanel';
import { VeilHeader } from '@/components/ui/VeilHeader';
import { MOOD_PALETTE } from '@/core/analysis/lexicons';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { router,useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { GlassCard } from '@/components/ui/GlassCard';
import { SectionLabel } from '@/components/ui/Typography';
import { ResonanceGraph } from '@/components/ui/ResonanceGraph';
import { scopedConnections } from '@/core/map/mapExploration';
import { observatoryIndex } from '@/core/insights/renaissanceIndex';
import { FeelingObservatory } from '@/components/ui/FeelingObservatory';
import { NarrativePathways } from '@/components/ui/NarrativePathways';
import { observatoryEvidence,elapsedPosition,chronologicalEvidence,intensityValue,relationshipLabel,emotionalWindow,emotionalChartDates,motifRecurrence } from '@/core/map/observatoryEvidence';
import { filterDreamsByWindow } from '@/core/map/views';
import { useDreamStore } from '@/stores/useDreamStore';
import { useEntitlements } from '@/stores/useSettingsStore';
import { colours, radius, spacing, typography } from '@/theme/tokens';

const destinations=[
  {key:'overview',label:'Overview',description:'Your vault at a glance',icon:'albums-outline',tone:'#A9D9D6'},
  {key:'symbols',label:'Symbols',description:'Trace recurring images and themes',icon:'sparkles-outline',tone:'#BDA9E8'},
  {key:'emotion',label:'Emotions',description:'Compare feelings and mood over time',icon:'moon-outline',tone:'#8EDCD4'},
  {key:'choices',label:'Choices',description:'Explore decisions and actions in your own words',icon:'git-network-outline',tone:'#C6B1EA'},
  {key:'archive',label:'Archaeology',description:'Revisit memories and discover landmarks',icon:'time-outline',tone:'#E1C29A'},
  {key:'resonance',label:'Resonance',description:'Explore connections between motifs',icon:'git-compare-outline',tone:'#9AC6EC'},
] as const;
type InsightSection=typeof destinations[number]['key'];

export default function InsightsScreen() {
  const {width,height,fontScale}=useWindowDimensions();
  const shortScreen=height<440;
  const wideNavigation=width>=660&&fontScale<=1.2;
  const largeText=fontScale>1.35;
  const dreams = useDreamStore((state) => state.dreams);
  const connections = useDreamStore((state) => state.connections);
  const vaultError = useDreamStore((state) => state.error);
  const vaultLoading=useDreamStore(state=>state.loading);
  const entitlements = useEntitlements();
  const historyDays = entitlements.limits['insights.historyDays'];
  const deepUnlocked = entitlements.limits['insights.deepPatterns'] === true;
  const scopedDreams = useMemo(
    () => filterDreamsByWindow(dreams, typeof historyDays === 'number' && Number.isFinite(historyDays) ? historyDays : null),
    [dreams, historyDays],
  );
  const index = useMemo(()=>observatoryIndex(scopedDreams),[scopedDreams]);
  const visibleDreams=index.dreams;
  const visibleIds = useMemo(() => new Set(visibleDreams.map((dream) => dream.id)), [visibleDreams]);
  const visibleConnections = useMemo(
    () => scopedConnections(connections,visibleIds),
    [connections, visibleIds],
  );
  const [section,setSection]=useState<InsightSection>('overview');
  const needsRelationships=deepUnlocked&&section==='resonance';
  const evidence=useMemo(()=>observatoryEvidence(visibleDreams,needsRelationships),[visibleDreams,needsRelationships]);
  const [sectionMenuOpen,setSectionMenuOpen]=useState(false);
  const [emotionLens,setEmotionLens]=useState<'feelings'|'journey'>('feelings');
  const [archiveLens,setArchiveLens]=useState<'archive'|'discoveries'>('archive');
  const [resonanceLens,setResonanceLens]=useState<'field'|'catalogue'>('field');
  const [motif,setMotif]=useState<string|null>(null);
  const [relation,setRelation]=useState<string|null>(null);
  const [more,setMore]=useState(8);
  const [includeRules,setIncludeRules]=useState(true);
  const [entryLimit,setEntryLimit]=useState(12);
  const relationships=useMemo(()=>evidence.relationships.filter(r=>includeRules||!r.ruleLinked),[evidence,includeRules]);
  const selectedRelationship=relationships.find(r=>r.key===relation);
  const [relationshipQuery,setRelationshipQuery]=useState('');
  const shownRelationships=relationships.filter(r=>!relationshipQuery.trim()||[r.a.label,r.b.label].some(label=>label.toLocaleLowerCase().includes(relationshipQuery.trim().toLocaleLowerCase())));
  const toggleRules=()=>{setIncludeRules(v=>!v);setRelation(null);setEntryLimit(12);setMore(8);};
  const params=useLocalSearchParams<{section?:string}>();
  const selectSection=(next:InsightSection)=>{
    setSectionMenuOpen(false);
    if(next===section)return;
    setSection(next);setMore(8);setMotif(null);setRelation(null);setEntryLimit(12);setRelationshipQuery('');
    setArcSelection(null);setArcListOpen(false);
  };
  useEffect(()=>{if(params.section==='symbols'){setSection('symbols');setMore(8);setMotif(null);setEntryLimit(12);router.setParams({section:undefined});}},[params.section]);
  const [arcMode,setArcMode]=useState<'sequence'|'elapsed'>('sequence');
  const [arcSelection,setArcSelection]=useState<string|null>(null);
  const [arcDays,setArcDays]=useState<number|null>(null);
  const [arcListOpen,setArcListOpen]=useState(false);
  const [chartWidth,setChartWidth]=useState(240);
  const emotionalDreams=useMemo(()=>emotionalWindow(visibleDreams,arcDays),[visibleDreams,arcDays]);

  const arc=useMemo(()=>emotionalDreams.slice(-14).map(d=>({id:d.id,date:d.dreamDate,mood:d.analysis.dominantMood,intensity:intensityValue(d.analysis.emotionalIntensity),dream:d})),[emotionalDreams]);
  const selectedArc=arc.find(p=>p.id===arcSelection);
  const chartDates=emotionalChartDates(arc);
  const chartPoints=arc.map((point,i)=>({x:arcMode==='elapsed'?elapsedPosition(point.date,chartDates.first,chartDates.last):(i+.5)/arc.length,y:point.intensity}));
  const moodCounts=Object.entries(emotionalDreams.reduce<Record<string,number>>((counts,d)=>{const mood=d.analysis.dominantMood;counts[mood]=(counts[mood]??0)+1;return counts;},{})).sort((a,b)=>b[1]-a[1]);
  const activeMotif=evidence.motifs.find(m=>m.key===motif);
  const motifEntries=useMemo(()=>activeMotif?chronologicalEvidence(visibleDreams,activeMotif.ids):[],[activeMotif,visibleDreams]);
  const recurrence=useMemo(()=>activeMotif?motifRecurrence(visibleDreams,activeMotif.ids):null,[activeMotif,visibleDreams]);
  const [motifKind,setMotifKind]=useState<'all'|'symbol'|'theme'>('all');
  const [motifQuery,setMotifQuery]=useState('');
  const shownMotifs=evidence.motifs.filter(m=>(motifKind==='all'||m.kind===motifKind)&&(!motifQuery.trim()||[m.label,m.canonical].some(v=>v.toLocaleLowerCase().includes(motifQuery.trim().toLocaleLowerCase()))));

  if(vaultError)return <Screen>
    <VeilHeader title="Oracle Insights" body="Your dream patterns will return when the local vault can be read."/>
    <View accessibilityRole="alert" style={styles.historyNotice}><WebSafeIcon name="warning-outline" size={20} color={colours.amber}/><View style={{flex:1}}><Text style={styles.historyTitle}>Vault read unavailable</Text><Text style={styles.historyBody}>Analysis and counts cannot be verified. Keep your existing storage intact.</Text></View></View>
    <Pressable accessibilityRole="button" style={styles.historyNotice} onPress={()=>router.push({pathname:'/(tabs)/journal',params:{filter:'all'}})}><WebSafeIcon name="albums-outline" size={20} color={colours.amber}/><View style={{flex:1}}><Text style={styles.historyTitle}>Open journal to retry</Text><Text style={styles.historyBody}>Check the vault before continuing.</Text></View><WebSafeIcon name="chevron-forward" size={20} color={colours.textFaint}/></Pressable>
  </Screen>;
  if(vaultLoading)return <Screen><VeilHeader title="Oracle Insights" body="Checking the local dream vault…"/></Screen>;
  const scope=typeof historyDays==='number'&&Number.isFinite(historyDays)?'Last '+historyDays+' days':'Whole vault';
  const activeDestination=destinations.find(tab=>tab.key===section)!;
  const tabs=destinations.map(tab=><Pressable key={tab.key} testID="observatory-tab" accessibilityRole="button" accessibilityLabel={tab.label} accessibilityState={{selected:section===tab.key}} onPress={()=>selectSection(tab.key)} style={[styles.destinationTab,section===tab.key&&{backgroundColor:'#233241',borderColor:tab.tone}]}>
    <View style={[styles.menuIcon,{borderColor:tab.tone+'65',backgroundColor:tab.tone+'15'}]}><WebSafeIcon name={tab.icon} color={tab.tone} size={20}/></View>
    <View style={styles.rowText}><Text style={[styles.destinationLabel,section===tab.key&&{color:tab.tone}]}>{tab.label}</Text><Text style={styles.rowSub}>{tab.description}{tab.key==='resonance'&&!deepUnlocked?' · Pro':''}</Text></View>
    <WebSafeIcon name={section===tab.key?'checkmark-circle':'chevron-forward'} color={tab.tone} size={18}/>
  </Pressable>);
  const panorama=section==='overview'&&width>=960&&width>height&&fontScale<=1.2;
  const header=<View testID="observatory-navigation" style={[styles.fixedNavigation,panorama&&{maxWidth:1440,paddingHorizontal:20}]}>
    <View style={styles.navigationBar}>
      {section!=='overview'?<Pressable testID="observatory-home" accessibilityRole="button" accessibilityLabel="Return to Insights overview" onPress={()=>selectSection('overview')} style={styles.homeButton}><WebSafeIcon name="albums-outline" color={colours.cyan} size={21}/></Pressable>:null}
      <Pressable testID="observatory-compact-selector" accessibilityRole="button" accessibilityLabel="Choose Insights section" accessibilityHint={'Current section: '+activeDestination.label} accessibilityState={{expanded:sectionMenuOpen}} onPress={()=>setSectionMenuOpen(true)} style={[styles.compactSelector,{borderColor:activeDestination.tone+'80'}]}>
        <View style={styles.rowText}><Text numberOfLines={1} style={[styles.rowTitle,{color:activeDestination.tone}]}>{section==='overview'?'Oracle Insights':activeDestination.label}</Text><Text numberOfLines={1} style={styles.scope}>{scope}</Text></View><View style={styles.sectionSwitch}><WebSafeIcon name="chevron-down" color={activeDestination.tone} size={17}/></View>
      </Pressable>
    </View>
    <Modal visible={sectionMenuOpen} transparent animationType="none" onRequestClose={()=>setSectionMenuOpen(false)}>
      <View style={styles.menuScrim}><Pressable accessibilityRole="button" accessibilityLabel="Dismiss section chooser" onPress={()=>setSectionMenuOpen(false)} style={StyleSheet.absoluteFill}/>
        <View accessibilityViewIsModal style={styles.menuPanel}>
          <View style={styles.navigationTitle}><Text accessibilityRole="header" style={styles.navigationHeading}>Insights sections</Text><Pressable accessibilityRole="button" accessibilityLabel="Close section chooser" onPress={()=>setSectionMenuOpen(false)} style={styles.menuClose}><WebSafeIcon name="close-circle" color={colours.text} size={23}/></Pressable></View>
          <ScrollView keyboardShouldPersistTaps="handled" style={{flexShrink:1}} contentContainerStyle={styles.menuList}>{tabs}</ScrollView>
        </View>
      </View>
    </Modal>
    {section==='archive'?<View style={styles.lensNav}>{([{key:'archive',label:'Earlier memories'},{key:'discoveries',label:'Landmarks'}] as const).map(lens=><Pressable key={lens.key} accessibilityRole="button" accessibilityState={{selected:archiveLens===lens.key}} onPress={()=>setArchiveLens(lens.key)} style={[styles.lensButton,archiveLens===lens.key&&styles.navActive]}><Text style={styles.navText}>{lens.label}</Text></Pressable>)}</View>:section==='emotion'?<View style={styles.lensNav}>{([{key:'feelings',label:'Feelings in your words'},{key:'journey',label:'Mood & intensity'}] as const).map(lens=><Pressable key={lens.key} accessibilityRole="button" accessibilityState={{selected:emotionLens===lens.key}} onPress={()=>{setEmotionLens(lens.key);setArcSelection(null);setArcListOpen(false);}} style={[styles.lensButton,emotionLens===lens.key&&styles.navActive]}><Text style={styles.navText}>{lens.label}</Text></Pressable>)}</View>:section==='resonance'&&deepUnlocked?<View style={styles.lensNav}>{([{key:'field',label:'Explore field'},{key:'catalogue',label:'All relationships'}] as const).map(lens=><Pressable key={lens.key} accessibilityRole="button" accessibilityState={{selected:resonanceLens===lens.key}} onPress={()=>{if(lens.key!==resonanceLens){setResonanceLens(lens.key);setRelation(null);setEntryLimit(12);setMore(8);setRelationshipQuery('');}}} style={[styles.lensButton,resonanceLens===lens.key&&styles.navActive]}><Text style={styles.navText}>{lens.label}</Text></Pressable>)}</View>:null}
  </View>;
  const scrollKey=section+':'+(section==='emotion'?emotionLens:section==='archive'?archiveLens:section==='resonance'?resonanceLens+(resonanceLens==='catalogue'?':'+(selectedRelationship?.key??'list'):''):'main');
  return (
    <Screen header={header} scrollKey={scrollKey} contentStyle={panorama?{maxWidth:1440}:{}}>
      {(section==='overview'||index.deferred+index.failed>0)&&index.refreshed+index.deferred+index.failed>0?<View style={styles.historyNotice}><WebSafeIcon name="information-circle-outline" size={20} color={colours.cyan}/><View style={{flex:1}}><Text style={styles.historyTitle}>Read-only Oracle lens</Text><Text style={styles.historyBody}>{index.refreshed} older {index.refreshed===1?'reading refreshed':'readings refreshed'} for Insights. {index.deferred+index.failed>0?`${index.deferred} deferred, ${index.failed} unavailable; those entries still use their saved analysis. `:''}Saved readings, journal tags and map links remain unchanged.</Text></View></View>:null}
      {section==='overview'?<>
      <View testID="observatory-layout" style={panorama?{flexDirection:'row',gap:16}:undefined}>
      <View style={[styles.overviewHero,panorama&&{flex:1.42,minWidth:0}]}>
        <View style={[styles.heroArt,{height:panorama?Math.max(240,Math.min(460,height*.49)):shortScreen?90:wideNavigation?174:width<350?126:154}]}>
          <Image testID="observatory-art" accessible={false} source={require('../../assets/observatory/threshold.jpg')} resizeMode="cover" style={[StyleSheet.absoluteFill,{width:'100%',height:'100%'}]}/>
          <LinearGradient pointerEvents="none" colors={['#0B122000','#0B12206A','#0D1828']} locations={[0,.48,1]} style={StyleSheet.absoluteFill}/>
        </View>
        <View style={styles.heroCopy}>
          <Text accessibilityRole="header" style={styles.heroTitle}>Your dream observatory</Text>
          <View testID="observatory-overview-metrics" style={[styles.stats,largeText&&{flexDirection:'column'}]}>
            {[{value:evidence.total,label:'Dreams in view'},{value:evidence.motifs.filter(m=>m.kind==='symbol'&&m.ids.size>=2).length,label:'Recurring symbols'},{value:visibleConnections.length,label:'Saved dream links'}].map(stat=><View key={stat.label} style={styles.metric}><Text style={styles.metricValue}>{stat.value}</Text><Text style={styles.metricLabel}>{stat.label}</Text></View>)}
          </View>
        </View>
      </View>
      <View testID="observatory-explore-list" style={[styles.exploreList,panorama?{flex:1,minWidth:0}:wideNavigation&&styles.exploreWide]}>
        {destinations.filter(tab=>tab.key!=='overview').map(tab=><Pressable key={tab.key} accessibilityRole="button" accessibilityLabel={'Explore '+tab.label.toLowerCase()+' insights'} onPress={()=>selectSection(tab.key)} style={[styles.exploreRow,panorama?{flexGrow:1}:wideNavigation&&styles.exploreTile,{borderLeftColor:tab.tone}]}>
          <View style={[styles.exploreIcon,{borderColor:tab.tone+'60',backgroundColor:tab.tone+'12'}]}><WebSafeIcon name={tab.icon} size={25} color={tab.tone}/></View>
          <View style={styles.rowText}><Text style={[styles.exploreTitle,{color:tab.tone}]}>{tab.label}{tab.key==='resonance'&&!deepUnlocked?' · Pro':''}</Text><Text style={styles.rowSub}>{tab.description}</Text></View><WebSafeIcon name="chevron-forward" size={18} color={tab.tone}/>
        </Pressable>)}
      </View>

      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Open complete dream journal" style={styles.historyNotice} onPress={()=>router.push({pathname:'/(tabs)/journal',params:{filter:'all'}})}>
        <WebSafeIcon name="albums-outline" size={20} color={colours.amber}/>
        <View style={{flex:1}}><Text style={styles.historyTitle}>{`Complete journal · ${dreams.length} ${dreams.length===1?'dream':'dreams'}`}</Text><Text style={styles.historyBody}>The journal includes all saved dates, not only the Insights window.</Text></View>
        <WebSafeIcon name="chevron-forward" size={20} color={colours.textFaint}/>
      </Pressable>

      {!deepUnlocked && dreams.length > visibleDreams.length ? (
        <Pressable style={styles.historyNotice} onPress={() => router.push('/paywall')}>
          <WebSafeIcon name="time-outline" size={20} color={colours.amber} />
          <View style={{ flex: 1 }}><Text style={styles.historyTitle}>30-day insight window</Text><Text style={styles.historyBody}>{dreams.length - visibleDreams.length} older dreams remain in your vault. Pro reveals the full long-range arc.</Text></View>
          <WebSafeIcon name="chevron-forward" size={20} color={colours.textFaint} />
        </Pressable>
      ) : null}

      </>:null}
      {section==='symbols'?<>
        <SectionLabel style={styles.section}>Symbol Observatory</SectionLabel>
        <Text style={styles.explain}>Occurrences count distinct dreams in this insight window, not mentions. Open a motif to see its timeline, mood labels and available wording evidence. Themes are local interpretation cues.</Text>
        <View style={styles.sectionNav}>{(['all','symbol','theme'] as const).map(k=><Pressable key={k} accessibilityRole="button" accessibilityState={{selected:motifKind===k}} onPress={()=>{setMotifKind(k);setMore(8);setMotif(null);}} style={[styles.navChip,motifKind===k&&styles.navActive]}><Text style={styles.navText}>{k==='all'?'All motifs':k==='symbol'?'Symbols only':'Themes only'}</Text></Pressable>)}</View>
        <View style={styles.motifSearch}><WebSafeIcon name="search-outline" size={20} color={colours.textMuted}/><TextInput accessibilityLabel="Search motifs" placeholder="Find a symbol or theme…" placeholderTextColor={colours.textFaint} value={motifQuery} onChangeText={value=>{setMotifQuery(value);setMore(8);setMotif(null);}} style={styles.motifInput} autoCorrect={false}/>{motifQuery?<Pressable accessibilityRole="button" accessibilityLabel="Clear motif search" onPress={()=>{setMotifQuery('');setMore(8);setMotif(null);}} style={{width:44,height:44,justifyContent:'center',alignItems:'center'}}><WebSafeIcon name="close-circle" size={20} color={colours.textMuted}/></Pressable>:null}</View>
        <Text style={styles.explain}>{shownMotifs.length} matching {shownMotifs.length===1?'motif':'motifs'} · {evidence.total} {evidence.total===1?'dream':'dreams'} in this window</Text>
        <SectionLabel style={styles.section}>Motif Timelines</SectionLabel>
        <GlassCard><View style={styles.listBlock}>
        {shownMotifs.slice(0,more).map(m=><View key={m.key}><Pressable accessibilityRole="button" accessibilityLabel={'Trace '+m.label} accessibilityState={{expanded:motif===m.key}} style={styles.row} onPress={()=>{setEntryLimit(12);setMotif(k=>k===m.key?null:m.key);}}><View style={styles.rowText}><Text style={styles.rowTitle}>{m.label}</Text><Text style={styles.rowSub}>{m.kind} · {m.ids.size} of {evidence.total} {evidence.total===1?'dream':'dreams'}</Text><View style={[styles.themeTrack,{width:'100%',height:5,marginTop:8}]}><View style={[styles.themeWeight,{height:5,width:`${100*m.ids.size/Math.max(1,evidence.total)}%`}]}/></View></View><Text style={styles.countText}>  {motif===m.key?'−':'+'}</Text></Pressable>
        {motif===m.key?<><Text style={[styles.countText,{marginBottom:8}]}>{'TRACE · '+m.label.toUpperCase()}</Text><Text style={[styles.rowSub,{marginBottom:8}]}>{recurrence?.first?(recurrence.first===recurrence.last?recurrence.first:recurrence.first+' → '+recurrence.last):'No valid dates'} · {recurrence?.distinctDates??0} recorded dates</Text>{recurrence?<View style={{padding:10,marginBottom:8,borderRadius:10,backgroundColor:'#201A32',gap:5}}><Text style={styles.rowSub}>{recurrence.count-recurrence.datedCount} without a valid date</Text>{recurrence.longestGap!==null?<Text style={styles.rowSub}>Longest observed gap: {recurrence.longestGap} {recurrence.longestGap===1?'day':'days'} · latest gap: {recurrence.latestGap} days</Text>:null}<Text style={styles.explain}>Recorded recurrence only. Unrecorded nights and dreams outside this window are unknown.</Text></View>:null}{motifEntries.slice(0,entryLimit).map(d=><Pressable key={d.id} accessibilityRole="button" onPress={()=>router.push(`/dream/${d.id}`)} style={styles.symbolDream}><View style={styles.rowText}><Text style={styles.rowTitle}>{d.title}</Text><Text style={styles.rowSub}>{d.dreamDate} · {MOOD_PALETTE[d.analysis.dominantMood].label}{m.kind==='symbol'?' · '+((d.analysis.symbols.find(s=>s.canonical===m.canonical)?.evidence??[]).join(', ')||'No retained wording evidence'):''}</Text></View><WebSafeIcon name="arrow-forward" size={16} color={colours.cyan}/></Pressable>)}</>:null}{motif===m.key&&m.ids.size>entryLimit?<Pressable accessibilityRole="button" style={styles.row} onPress={()=>setEntryLimit(n=>n+12)}><Text style={styles.countText}>Reveal more dreams</Text></Pressable>:null}</View>)}
        {shownMotifs.length>more?<Pressable accessibilityRole="button" style={styles.row} onPress={()=>setMore(n=>n+8)}><Text style={styles.countText}>Reveal more motifs</Text></Pressable>:null}
        {!shownMotifs.length?<Text style={styles.empty}>{motifQuery?'No motifs match this search.':'No recognised motifs in this window yet.'}</Text>:null}
        </View></GlassCard>
      </>:null}
      {section==='choices'?<NarrativePathways dreams={scopedDreams}/>:null}
      {section==='archive'?<>
        <ArchaeologyPanel key={archiveLens} dreams={visibleDreams} section={archiveLens}/>
      </>:null}
      {section==='emotion'?<>
      {emotionLens==='feelings'?<View style={{marginTop:14}}><FeelingObservatory dreams={scopedDreams}/></View>:<>
      <SectionLabel style={styles.section}>Emotional Journey</SectionLabel>
      <Text style={styles.explain}>Local wording-derived intensity, not a measurement of emotion or wellbeing. Select a chart point or a dream below to inspect it. Missing intensity values are not plotted. Unknown dates are excluded from elapsed-time placement.</Text>
      <View style={styles.sectionNav}>{(['sequence','elapsed'] as const).map(k=><Pressable key={k} accessibilityRole="button" accessibilityState={{selected:arcMode===k}} style={[styles.navChip,arcMode===k&&styles.navActive]} onPress={()=>setArcMode(k)}><Text style={styles.navText}>{k==='sequence'?'Dream sequence':'Elapsed time'}</Text></Pressable>)}</View>
      <View style={styles.sectionNav}>{([{label:'All in view',days:null},{label:'90 days',days:90},{label:'30 days',days:30}] as const).map(r=><Pressable key={r.label} accessibilityRole="button" accessibilityState={{selected:arcDays===r.days}} onPress={()=>{setArcDays(r.days);setArcSelection(null);setArcListOpen(false);}} style={[styles.navChip,arcDays===r.days&&styles.navActive]}><Text style={styles.navText}>{r.label}</Text></Pressable>)}</View>
      <Text style={styles.explain}>Ranges end on the latest recorded date in your permitted Insights window.</Text>
      <GlassCard><View style={styles.arcPanel}>
      <Text style={styles.arcKey}>Latest {arc.length} of {emotionalDreams.length} {emotionalDreams.length===1?'dream':'dreams'} · intensity 0–100</Text>
      <View onLayout={e=>setChartWidth(e.nativeEvent.layout.width)} style={{height:150,position:'relative',borderLeftWidth:1,borderBottomWidth:1,borderColor:colours.borderStrong,marginHorizontal:10}}>
      {[0,50,100].map(v=><View key={v} style={{position:'absolute',bottom:`${v}%`,left:0,right:0,borderTopWidth:1,borderColor:colours.border}}><Text style={[styles.arcDate,{position:'absolute',left:-28,top:-8}]}>{v}</Text></View>)}
      {chartPoints.slice(1).map((point,i)=>{const prev=chartPoints[i]!;if(point.x===null||prev.x===null||point.y===null||prev.y===null)return null;const dx=(point.x-prev.x)*chartWidth,dy=-(point.y-prev.y)*1.5,length=Math.hypot(dx,dy);return <View key={'trace:'+i} pointerEvents="none" style={{position:'absolute',left:(point.x+prev.x)*chartWidth/2-length/2,bottom:(point.y+prev.y)*.75,width:length,height:1.5,backgroundColor:'#9182C6',opacity:.65,transform:[{rotate:Math.atan2(dy,dx)*180/Math.PI+'deg'}]}}/>;})}
      {arc.map((point,index)=>{const palette=MOOD_PALETTE[point.mood];const x=arcMode==='elapsed'?elapsedPosition(point.date,chartDates.first,chartDates.last):(index+.5)/arc.length;if(x===null||point.intensity===null)return null;return <Pressable key={point.id} accessibilityRole="button" accessibilityLabel={'Inspect '+point.dream.title+' on emotional chart'} accessibilityState={{selected:arcSelection===point.id}} onPress={()=>setArcSelection(point.id)} style={{position:'absolute',left:`${x*100}%`,bottom:`${point.intensity}%`,width:44,height:44,alignItems:'center',justifyContent:'center',transform:[{translateX:-22},{translateY:22}],zIndex:arcSelection===point.id?2:1}}><View style={{width:24,height:24,borderRadius:12,backgroundColor:palette.glow+'24',alignItems:'center',justifyContent:'center'}}><View style={{width:arcSelection===point.id?15:9,height:arcSelection===point.id?15:9,borderRadius:8,borderWidth:arcSelection===point.id?2:0,borderColor:colours.white,backgroundColor:palette.glow}}/></View></Pressable>;})}
      </View><View style={styles.axis}><Text style={styles.arcDate}>{arcMode==='elapsed'?chartDates.first||'No dated entries':arc.length?'First entry':'No entries'}</Text><Text style={styles.arcDate}>{arcMode==='elapsed'?chartDates.last:arc.length?'Last entry':''}</Text></View>
      {arcMode==='elapsed'&&chartDates.unknown>0?<Text style={styles.explain}>{chartDates.unknown} {chartDates.unknown===1?'entry has':'entries have'} an unknown date and remain available in the list.</Text>:null}
      <View style={styles.sectionNav}>{[...new Set(arc.map(p=>p.mood))].map(m=><Text key={m} style={[styles.rowSub,{color:MOOD_PALETTE[m].glow}]}>● {MOOD_PALETTE[m].label}</Text>)}</View>
      <Text style={styles.explain}>Lines connect recorded entries only; they do not estimate feelings between dreams.</Text>
      </View></GlassCard>
      <GlassCard style={{padding:12,marginTop:10}}><Text style={styles.rowTitle}>Mood distribution · {emotionalDreams.length} dreams</Text>{moodCounts.map(([key,count])=>{const mood=MOOD_PALETTE[key as keyof typeof MOOD_PALETTE];return <View key={key} style={{marginTop:8}}><Text style={styles.rowSub}>{mood?.label??key} · {count}</Text><View style={{height:5,borderRadius:4,backgroundColor:'#293047',marginTop:4}}><View style={{height:5,borderRadius:4,width:`${100*count/Math.max(1,emotionalDreams.length)}%`,backgroundColor:mood?.glow??colours.cyan}}/></View></View>;})}</GlassCard>
      {selectedArc?<GlassCard strong style={{padding:12,marginTop:8}}><Text style={styles.rowTitle}>{selectedArc.dream.title}</Text><Text style={styles.rowSub}>{selectedArc.date} · {MOOD_PALETTE[selectedArc.mood].label} · {selectedArc.intensity===null?'Intensity unavailable':selectedArc.intensity+'/100 wording intensity'}</Text><Pressable accessibilityRole="button" onPress={()=>router.push(`/dream/${selectedArc.id}`)} style={styles.row}><Text style={styles.countText}>Open selected dream →</Text></Pressable></GlassCard>:null}
      <Pressable accessibilityRole="button" accessibilityState={{expanded:arcListOpen}} onPress={()=>setArcListOpen(v=>!v)} style={styles.row}><Text style={styles.rowTitle}>{arcListOpen?'Hide':'Explore'} {arc.length} dreams {arcListOpen?'−':'+'}</Text></Pressable>
      {arcListOpen?<GlassCard><View style={styles.listBlock}>{arc.slice().reverse().map(({dream:d,intensity})=><View key={d.id}><Pressable accessibilityRole="button" accessibilityLabel={'Open original dream '+d.title} onPress={()=>router.push(`/dream/${d.id}`)} style={styles.row}><View style={styles.rowText}><Text style={styles.rowTitle}>{d.title}</Text><Text style={styles.rowSub}>{d.dreamDate} · {MOOD_PALETTE[d.analysis.dominantMood].label} · {intensity===null?'Intensity unavailable':intensity+'/100'}</Text></View><WebSafeIcon name="chevron-forward" size={18} color={colours.violetBright}/></Pressable></View>)}</View></GlassCard>:null}
      </>}
      </>:null}
      {section==='resonance'?<>
      <SectionLabel style={styles.section}>Resonance Observatory</SectionLabel>
      {deepUnlocked?<><Text style={styles.explain}>Observed co-occurrence, not statistical confidence. Rule-linked pairs may share an Oracle interpretation rule rather than independent evidence.</Text>
      {resonanceLens==='field'?<ResonanceGraph relationships={evidence.relationships} selected={relation} onSelect={key=>{setEntryLimit(12);setRelation(key||null);}} includeRules={includeRules} onRules={toggleRules}/>:<>
        <View style={styles.catalogueControls}><Pressable accessibilityRole="switch" accessibilityState={{checked:includeRules}} onPress={toggleRules} style={styles.navChip}><Text style={styles.navText}>{includeRules?'Rule links on':'Rule links off'}</Text></Pressable><Text style={styles.rowSub}>{shownRelationships.length} matching relationships</Text></View>
        {!selectedRelationship?<View style={styles.motifSearch}><WebSafeIcon name="search-outline" size={20} color={colours.textMuted}/><TextInput accessibilityLabel="Search relationships" value={relationshipQuery} onChangeText={value=>{setRelationshipQuery(value);setRelation(null);setMore(8);setEntryLimit(12);}} placeholder="Find either motif…" placeholderTextColor={colours.textFaint} style={styles.motifInput} autoCorrect={false}/>{relationshipQuery?<Pressable accessibilityRole="button" accessibilityLabel="Clear relationship search" onPress={()=>{setRelationshipQuery('');setRelation(null);setMore(8);}} style={styles.menuClose}><WebSafeIcon name="close-circle" size={20} color={colours.textMuted}/></Pressable>:null}</View>:null}
      </>}
      {selectedRelationship?<GlassCard strong style={styles.relationEvidence}><View testID="resonance-evidence" style={{gap:8}}>
        <View style={styles.catalogueControls}><Text accessibilityRole="header" style={[styles.deepTitle,{flex:1,minWidth:0}]}>{selectedRelationship.a.label} ↔ {selectedRelationship.b.label}</Text><Pressable accessibilityRole="button" accessibilityLabel="Close relationship evidence" onPress={()=>setRelation(null)} style={styles.menuClose}><WebSafeIcon name="close-circle" size={23} color={colours.textMuted}/></Pressable></View>
        <Text style={styles.deepBody}>{selectedRelationship.count} of {selectedRelationship.total} {selectedRelationship.total===1?'dream':'dreams'} · {relationshipLabel(selectedRelationship)}</Text>
        <Text style={styles.deepBody}>{selectedRelationship.count}/{selectedRelationship.a.ids.size} dreams with {selectedRelationship.a.label}; {selectedRelationship.count}/{selectedRelationship.b.ids.size} with {selectedRelationship.b.label}.</Text>
        <Text style={styles.deepBody}>{selectedRelationship.ruleLinked?selectedRelationship.ruleCount+' of '+selectedRelationship.count+' shared dreams contain a detected source symbol that can produce this relationship under the current Oracle rules. Other cues may also contribute; this does not establish independent evidence.':'No direct or shared symbol-rule dependency detected. Shared presence alone does not establish causation or significance.'}</Text>
        {visibleDreams.filter(d=>selectedRelationship.ids.includes(d.id)).slice(0,entryLimit).map(d=><Pressable key={d.id} accessibilityRole="button" style={styles.symbolDream} onPress={()=>router.push(`/dream/${d.id}`)}><View style={styles.rowText}><Text style={styles.rowTitle}>{d.title}</Text><Text style={styles.rowSub}>{d.dreamDate}</Text>{selectedRelationship.ruleEvidence.find(e=>e.id===d.id)?<Text style={styles.rowSub}>Rule sources: {selectedRelationship.ruleEvidence.find(e=>e.id===d.id)!.sources.map(s=>s.label).join(' · ')}</Text>:<Text style={styles.rowSub}>No detected shared source rule</Text>}</View><WebSafeIcon name="arrow-forward" size={16} color={colours.cyan}/></Pressable>)}
        {selectedRelationship.ids.length>entryLimit?<Pressable accessibilityRole="button" onPress={()=>setEntryLimit(n=>n+12)} style={styles.row}><Text style={styles.countText}>Reveal more dreams</Text></Pressable>:null}
      </View></GlassCard>:null}
      {resonanceLens==='catalogue'&&!selectedRelationship?<GlassCard><View style={styles.deepBlock}>
        {shownRelationships.slice(0,more).map(pair=><Pressable key={pair.key} testID={pair.ruleLinked?'resonance-rule-row':'resonance-observed-row'} accessibilityRole="button" accessibilityLabel={'Explore relationship '+pair.a.label+' and '+pair.b.label} style={styles.deepRow} onPress={()=>{setEntryLimit(12);setRelation(pair.key);}}><View style={styles.deepIcon}><WebSafeIcon name="git-compare-outline" size={20} color={pair.ruleLinked?colours.amber:colours.cyan}/></View><View style={{flex:1,minWidth:0}}><Text style={styles.deepTitle}>{pair.a.label} ↔ {pair.b.label}</Text><Text style={styles.deepBody}>{pair.count} of {pair.total} dreams · {relationshipLabel(pair)}</Text></View><WebSafeIcon name="chevron-forward" size={18} color={colours.textMuted}/></Pressable>)}
        {shownRelationships.length>more?<Pressable accessibilityRole="button" style={styles.row} onPress={()=>setMore(n=>n+8)}><Text style={styles.countText}>Reveal more relationships</Text></Pressable>:null}
        {!shownRelationships.length?<Text style={styles.empty}>{relationshipQuery?'No relationships match this search.':'A relationship needs at least two distinct dreams.'}</Text>:null}
      </View></GlassCard>:null}</>:(
        <Pressable onPress={() => router.push('/paywall')}>
          <GlassCard strong style={styles.lockedCard}>
            <LinearGradient colors={['#34283A', '#1E192B', '#151523']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <View style={styles.lockedContent}>
              <View style={styles.lockedIcon}><WebSafeIcon name="lock-closed" size={24} color={colours.amber} /></View>
              <View style={{ flex: 1 }}><Text style={styles.lockedTitle}>Reveal relationships between patterns</Text><Text style={styles.lockedBody}>Pro detects recurring symbol pairs, symbol–theme bonds, and long-range resonance across the whole vault.</Text></View>
              <WebSafeIcon name="arrow-forward" size={22} color={colours.violetBright} />
            </View>
          </GlassCard>
        </Pressable>
      )}
      </>:null}
      <Text style={styles.disclaimer}>Patterns are reflective signals, not diagnosis or prediction. Your personal associations remain the highest authority.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  motifSearch:{flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,minHeight:48,borderRadius:12,borderWidth:1,borderColor:colours.border,backgroundColor:'#14182B',marginTop:8},motifInput:{flex:1,minWidth:0,minHeight:44,color:colours.text,...typography.body},
  fixedNavigation:{width:'100%',maxWidth:820,alignSelf:'center',paddingHorizontal:12,paddingTop:5,paddingBottom:6,backgroundColor:'#101322',borderBottomWidth:1,borderBottomColor:'#344755',gap:5},
  navigationBar:{flexDirection:'row',alignItems:'stretch',gap:6},homeButton:{width:46,minHeight:46,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#344755',borderRadius:11,backgroundColor:'#152032'},sectionSwitch:{width:32,minHeight:32,alignItems:'center',justifyContent:'center',borderRadius:8,backgroundColor:'#0D1728'},
  navigationTitle:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12,paddingHorizontal:4,flexWrap:'wrap'},
  navigationHeading:{...typography.h3,color:colours.text},scope:{...typography.caption,color:'#A9D9D6'},
  destinationTab:{minHeight:58,borderWidth:1,borderColor:'#354052',borderRadius:12,backgroundColor:'#151C2B',paddingVertical:8,paddingHorizontal:10,flexDirection:'row',alignItems:'center',gap:10},
  menuIcon:{width:34,height:34,borderRadius:10,borderWidth:1,alignItems:'center',justifyContent:'center'},destinationLabel:{...typography.bodyStrong,color:'#D4DFE7',flexShrink:1},
  overviewHero:{overflow:'hidden',borderRadius:20,borderWidth:1,borderColor:'#48696F',marginTop:12,backgroundColor:'#0D1828'},heroArt:{width:'100%',position:'relative',overflow:'hidden',backgroundColor:'#122C39'},heroCopy:{paddingHorizontal:14,paddingTop:0,paddingBottom:12},
  heroTitle:{...typography.h1,fontSize:27,lineHeight:34,color:colours.text},exploreList:{marginTop:12,gap:7},exploreWide:{flexDirection:'row',flexWrap:'wrap'},exploreTile:{flexBasis:'48%',flexGrow:1},exploreRow:{minHeight:74,flexDirection:'row',alignItems:'center',gap:10,paddingHorizontal:11,paddingVertical:9,backgroundColor:'#152134',borderColor:'#33475B',borderWidth:1,borderLeftWidth:3,borderRadius:13},exploreTitle:{...typography.bodyStrong},
  exploreIcon:{width:40,height:40,borderRadius:12,borderWidth:1,alignItems:'center',justifyContent:'center'},lensNav:{flexDirection:'row',gap:7,marginTop:0,marginBottom:0},lensButton:{flex:1,minWidth:0,minHeight:44,padding:7,justifyContent:'center',alignItems:'center',borderRadius:12,borderWidth:1,borderColor:colours.border,backgroundColor:'#14182B'},
  sectionNav:{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:12,marginBottom:8},navChip:{minHeight:44,paddingHorizontal:12,justifyContent:'center',borderRadius:12,borderWidth:1,borderColor:colours.border,backgroundColor:'#14182B'},navActive:{backgroundColor:'#34264A',borderColor:colours.violetBright},navText:{...typography.caption,color:colours.text},explain:{...typography.caption,color:colours.textMuted,lineHeight:19,marginBottom:10},
  stats:{flexDirection:'row',gap:6,marginTop:8,borderTopWidth:1,borderTopColor:'#547276',paddingTop:8},
  metric:{flex:1,minWidth:0,gap:4,alignItems:'center',paddingHorizontal:3},metricValue:{...typography.h2,color:colours.lunar,fontVariant:['tabular-nums']},metricLabel:{...typography.caption,color:colours.textSoft,textAlign:'center'},
  compactSelector:{flex:1,minWidth:0,flexDirection:'row',gap:8,alignItems:'center',minHeight:48,paddingHorizontal:12,paddingVertical:6,borderRadius:10,borderWidth:1,borderColor:'#48696F',backgroundColor:'#182638'},
  menuScrim:{flex:1,justifyContent:'center',alignItems:'center',padding:12,backgroundColor:'#050814D9'},
  menuPanel:{width:'100%',maxWidth:460,maxHeight:'90%',borderRadius:16,borderWidth:1,borderColor:'#48696F',padding:12,gap:8,backgroundColor:'#101B2D'},
  menuClose:{minWidth:44,minHeight:44,alignItems:'center',justifyContent:'center'},menuList:{gap:6},
  historyNotice: { marginTop: 14, minHeight: 76, padding: 15, borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(255,200,107,0.24)', backgroundColor: 'rgba(255,200,107,0.06)', flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyTitle: { ...typography.bodyStrong, color: colours.text },
  historyBody: { ...typography.caption, color: colours.textMuted, marginTop: 2 },
  section: { marginTop: spacing.xl, marginBottom: spacing.sm },
  listBlock: { paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 17 },
  divider: { borderTopWidth: 1, borderTopColor: colours.border },
  rowText: { flex: 1,minWidth:0 },
  rowTitle: { ...typography.bodyStrong, color: colours.text },
  rowSub: { ...typography.caption, color: colours.textMuted, marginTop: 3 },
  count: { minWidth: 46, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12, backgroundColor: 'rgba(157,92,255,0.12)', alignItems: 'center' },
  countText: { ...typography.caption, color: colours.violetBright },
  empty: { ...typography.body, color: colours.textMuted, paddingVertical: 22 },
  symbolDream: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 13, minHeight: 52, borderRadius: 12, backgroundColor: '#201A32', marginBottom: 7 },
  symbolMarker: { width: 6, height: 6, marginRight: 13, backgroundColor: colours.violetBright, transform: [{ rotate: '45deg' }] },
  themeRow: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14 },
  themeName: { flex: 1, ...typography.bodyStrong, color: colours.text },
  themeTrack: { width: '28%', height: 3, backgroundColor: colours.surfaceRaised, borderRadius: 2 },
  themeWeight: { height: 3, backgroundColor: colours.violetBright, borderRadius: 2 },
  arcPanel: { padding: 18 },
  arcKey: { ...typography.caption, color: colours.textMuted, marginBottom: 16 },
  arc: { minHeight: 100, flexDirection: 'row', alignItems: 'flex-end', gap: 4, borderBottomWidth: 1, borderBottomColor: colours.borderStrong },
  arcColumn: { flex: 1, alignItems: 'center' },
  arcBar: { width: '80%', maxWidth: 18, borderTopLeftRadius: 8, borderTopRightRadius: 8 },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  arcDate: { ...typography.caption, fontSize: 11, color: colours.textMuted },
  catalogueControls:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:8,justifyContent:'space-between'},relationEvidence:{padding:14,marginVertical:10},
  deepBlock: { paddingHorizontal: 17 },
  deepRow: { flexDirection: 'row',alignItems:'center', gap: 10, paddingVertical: 13,borderBottomWidth:1,borderBottomColor:colours.border },
  deepIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: 'rgba(86,232,255,0.09)', alignItems: 'center', justifyContent: 'center' },
  deepTitle: { ...typography.bodyStrong, color: colours.text },
  deepBody: { ...typography.caption, color: colours.textMuted, lineHeight: 19, marginTop: 3 },
  deepMeta: { ...typography.overline, fontSize: 9, color: colours.cyan, marginTop: 8 },
  lockedCard: { borderColor: 'rgba(240,198,123,0.4)' },
  lockedContent: { flexDirection: 'row', alignItems: 'center', gap: 13, padding: 19 },
  lockedIcon: { width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,200,107,0.1)' },
  lockedTitle: { ...typography.bodyStrong, color: colours.text },
  lockedBody: { ...typography.caption, color: colours.textMuted, marginTop: 3 },
  disclaimer: { ...typography.caption, color: colours.textFaint, lineHeight: 19, marginTop: spacing.lg, marginBottom: 10 },
});
