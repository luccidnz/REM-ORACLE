import { useEffect,useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View,useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArchaeologyPanel } from '@/components/ui/ArchaeologyPanel';
import { VeilHeader } from '@/components/ui/VeilHeader';
import { MOOD_PALETTE } from '@/core/analysis/lexicons';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { router,useLocalSearchParams } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { GlassCard } from '@/components/ui/GlassCard';
import { StatCard } from '@/components/ui/StatCard';
import { SectionLabel } from '@/components/ui/Typography';
import { ResonanceGraph } from '@/components/ui/ResonanceGraph';
import { scopedConnections } from '@/core/map/mapExploration';
import { buildInsights } from '@/core/insights/insightEngine';
import { observatoryIndex } from '@/core/insights/renaissanceIndex';
import { FeelingObservatory } from '@/components/ui/FeelingObservatory';
import { NarrativePathways } from '@/components/ui/NarrativePathways';
import { observatoryEvidence,elapsedPosition,chronologicalEvidence,intensityValue,relationshipLabel,emotionalWindow,emotionalChartDates,motifRecurrence } from '@/core/map/observatoryEvidence';
import { filterDreamsByWindow } from '@/core/map/views';
import { useDreamStore } from '@/stores/useDreamStore';
import { useEntitlements } from '@/stores/useSettingsStore';
import { colours, radius, spacing, typography } from '@/theme/tokens';

export default function InsightsScreen() {
  const {width,fontScale}=useWindowDimensions();
  const wideNavigation=width>=400&&fontScale<=1;
  const largeText=fontScale>1.45;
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
  const insights = useMemo(() => buildInsights(visibleDreams, visibleConnections), [visibleConnections, visibleDreams]);
  const evidence=useMemo(()=>observatoryEvidence(visibleDreams,deepUnlocked),[visibleDreams,deepUnlocked]);
  const [section,setSection]=useState<'overview'|'symbols'|'emotion'|'archive'|'resonance'>('overview');
  const [motif,setMotif]=useState<string|null>(null);
  const [relation,setRelation]=useState<string|null>(null);
  const [more,setMore]=useState(8);
  const [includeRules,setIncludeRules]=useState(true);
  const [entryLimit,setEntryLimit]=useState(12);
  const relationships=useMemo(()=>evidence.relationships.filter(r=>includeRules||!r.ruleLinked),[evidence,includeRules]);
  const selectedRelationship=relationships.find(r=>r.key===relation);
  const orderedRelationships=selectedRelationship?[selectedRelationship,...relationships.filter(r=>r.key!==relation)]:relationships;
  const params=useLocalSearchParams<{section?:string}>();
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
  return (
    <Screen>
      <VeilHeader compact={section!=='overview'} title="Oracle Insights" body={deepUnlocked ? 'Reading across your whole dream vault.' : 'Reading the last 30 days of your dream vault.'} />
      <View testID="observatory-navigation" style={[styles.sectionNav,styles.primaryNav,wideNavigation&&{flexWrap:'nowrap'}]}>{([{key:'overview',label:'Overview'},{key:'symbols',label:'Symbols'},{key:'emotion',label:'Emotions'},{key:'archive',label:'Archaeology'},{key:'resonance',label:'Resonance'}] as const).map(tab=><Pressable key={tab.key} testID="observatory-tab" accessibilityRole="button" accessibilityState={{selected:section===tab.key}} onPress={()=>{setSection(tab.key);setMore(8);setMotif(null);setRelation(null);setEntryLimit(12);}} style={[styles.navChip,styles.primaryChip,{flexBasis:wideNavigation?0:largeText?'46%':'30%'},section===tab.key&&styles.navActive]}><Text style={[styles.navText,styles.primaryText,wideNavigation&&{fontSize:11}]}>{tab.label}</Text></Pressable>)}</View>
      {index.refreshed+index.deferred+index.failed>0?<View style={styles.historyNotice}><WebSafeIcon name="information-circle-outline" size={20} color={colours.cyan}/><View style={{flex:1}}><Text style={styles.historyTitle}>Read-only Oracle lens</Text><Text style={styles.historyBody}>{index.refreshed} older {index.refreshed===1?'reading refreshed':'readings refreshed'} for Insights. {index.deferred+index.failed>0?`${index.deferred} deferred, ${index.failed} unavailable; those entries still use their saved analysis. `:''}Saved readings, journal tags and map links remain unchanged.</Text></View></View>:null}
      {section==='overview'?<>
      <View style={[styles.stats,(width<350||largeText)&&{flexDirection:'column'}]}>
        <StatCard value={insights.dreamCount} label={deepUnlocked ? 'Dreams' : 'Recent'} />
        <StatCard value={insights.recurringSymbols.length} label="Recurring symbols" />
        <StatCard value={visibleConnections.length} label="Links" />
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

      <SectionLabel style={styles.section}>Current Oracle Thread</SectionLabel>
      <GlassCard strong style={styles.threadCard}>
        <LinearGradient colors={['#123036', '#161729', '#20182F']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        <View style={styles.message}>
          <View style={styles.threadRail} accessible={false}>
            <View style={styles.threadKnot} /><View style={styles.threadLine} /><View style={styles.threadEnd} />
          </View>
          <Text style={styles.messageText}>{(()=>{const m=evidence.motifs.find(m=>m.kind==='symbol'&&m.ids.size>=2);return m?m.label+' appears in '+m.ids.size+' recorded dreams. Consider what changes around it, rather than assuming it always means the same thing.':insights.oracleMessage;})()}</Text>
        </View>
      </GlassCard>


      <NarrativePathways dreams={scopedDreams}/>
      <ArchaeologyPanel dreams={visibleDreams} section="discoveries"/>
      </>:null}
      {section==='symbols'?<>
        <SectionLabel style={styles.section}>Symbol Observatory</SectionLabel>
        <Text style={styles.explain}>Occurrences count distinct dreams in this insight window, not mentions. Open a motif to see its timeline, mood labels and available wording evidence. Themes are local interpretation cues.</Text>
        <View style={styles.sectionNav}>{(['all','symbol','theme'] as const).map(k=><Pressable key={k} accessibilityRole="button" accessibilityState={{selected:motifKind===k}} onPress={()=>{setMotifKind(k);setMore(8);setMotif(null);}} style={[styles.navChip,motifKind===k&&styles.navActive]}><Text style={styles.navText}>{k==='all'?'All motifs':k==='symbol'?'Symbols only':'Themes only'}</Text></Pressable>)}</View>
        <View style={styles.motifSearch}><WebSafeIcon name="search-outline" size={20} color={colours.textMuted}/><TextInput accessibilityLabel="Search motifs" placeholder="Find a symbol or theme…" placeholderTextColor={colours.textFaint} value={motifQuery} onChangeText={value=>{setMotifQuery(value);setMore(8);setMotif(null);}} style={styles.motifInput} autoCorrect={false}/>{motifQuery?<Pressable accessibilityRole="button" accessibilityLabel="Clear motif search" onPress={()=>{setMotifQuery('');setMore(8);setMotif(null);}} style={{width:44,height:44,justifyContent:'center',alignItems:'center'}}><WebSafeIcon name="close-circle" size={20} color={colours.textMuted}/></Pressable>:null}</View>
        <Text style={styles.explain}>{shownMotifs.length} matching motifs · {evidence.total} dreams in the permitted window</Text>
        <SectionLabel style={styles.section}>Motif Timelines</SectionLabel>
        <GlassCard><View style={styles.listBlock}>
        {shownMotifs.slice(0,more).map(m=><View key={m.key}><Pressable accessibilityRole="button" accessibilityLabel={'Trace '+m.label} accessibilityState={{expanded:motif===m.key}} style={styles.row} onPress={()=>{setEntryLimit(12);setMotif(k=>k===m.key?null:m.key);}}><View style={styles.rowText}><Text style={styles.rowTitle}>{m.label}</Text><Text style={styles.rowSub}>{m.kind} · {m.ids.size} of {evidence.total} dreams</Text><View style={[styles.themeTrack,{width:'100%',height:5,marginTop:8}]}><View style={[styles.themeWeight,{height:5,width:`${100*m.ids.size/Math.max(1,evidence.total)}%`}]}/></View></View><Text style={styles.countText}>  {motif===m.key?'−':'+'}</Text></Pressable>
        {motif===m.key?<><Text style={[styles.countText,{marginBottom:8}]}>{'TRACE · '+m.label.toUpperCase()}</Text><Text style={[styles.rowSub,{marginBottom:8}]}>{recurrence?.first?(recurrence.first===recurrence.last?recurrence.first:recurrence.first+' → '+recurrence.last):'No valid dates'} · {recurrence?.distinctDates??0} recorded dates</Text>{recurrence?<View style={{padding:10,marginBottom:8,borderRadius:10,backgroundColor:'#201A32',gap:5}}><Text style={styles.rowSub}>{recurrence.count} matching dreams · {recurrence.count-recurrence.datedCount} without a valid date</Text>{recurrence.longestGap!==null?<Text style={styles.rowSub}>Longest observed gap: {recurrence.longestGap} {recurrence.longestGap===1?'day':'days'} · latest gap: {recurrence.latestGap} days</Text>:null}<Text style={styles.explain}>Recorded recurrence only. Unrecorded nights and dreams outside this window are unknown.</Text></View>:null}{motifEntries.slice(0,entryLimit).map(d=><Pressable key={d.id} accessibilityRole="button" onPress={()=>router.push(`/dream/${d.id}`)} style={styles.symbolDream}><View style={styles.rowText}><Text style={styles.rowTitle}>{d.title}</Text><Text style={styles.rowSub}>{d.dreamDate} · {MOOD_PALETTE[d.analysis.dominantMood].label}{m.kind==='symbol'?' · '+((d.analysis.symbols.find(s=>s.canonical===m.canonical)?.evidence??[]).join(', ')||'No retained wording evidence'):''}</Text></View><WebSafeIcon name="arrow-forward" size={16} color={colours.cyan}/></Pressable>)}</>:null}{motif===m.key&&m.ids.size>entryLimit?<Pressable accessibilityRole="button" style={styles.row} onPress={()=>setEntryLimit(n=>n+12)}><Text style={styles.countText}>Reveal more dreams</Text></Pressable>:null}</View>)}
        {shownMotifs.length>more?<Pressable accessibilityRole="button" style={styles.row} onPress={()=>setMore(n=>n+8)}><Text style={styles.countText}>Reveal more motifs</Text></Pressable>:null}
        {!shownMotifs.length?<Text style={styles.empty}>{motifQuery?'No motifs match this search.':'No recognised motifs in this window yet.'}</Text>:null}
        </View></GlassCard>
      </>:null}
      {section==='archive'?<ArchaeologyPanel dreams={visibleDreams} section="archive"/>:null}
      {section==='emotion'?<>
      <FeelingObservatory dreams={scopedDreams}/>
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
      <Pressable accessibilityRole="button" accessibilityState={{expanded:arcListOpen}} onPress={()=>setArcListOpen(v=>!v)} style={styles.row}><Text style={styles.rowTitle}>{arcListOpen?'Hide':'Explore'} {arc.length} plotted dreams {arcListOpen?'−':'+'}</Text></Pressable>
      {arcListOpen?<GlassCard><View style={styles.listBlock}>{arc.slice().reverse().map(({dream:d,intensity})=><View key={d.id}><Pressable accessibilityRole="button" accessibilityState={{selected:arcSelection===d.id}} onPress={()=>setArcSelection(k=>k===d.id?null:d.id)} style={styles.row}><View style={styles.rowText}><Text style={styles.rowTitle}>{d.title}</Text><Text style={styles.rowSub}>{d.dreamDate} · {MOOD_PALETTE[d.analysis.dominantMood].label} · {intensity===null?'Intensity unavailable':intensity+'/100'}</Text></View><Text style={styles.countText}>+</Text></Pressable>{arcSelection===d.id?<Pressable accessibilityRole="button" onPress={()=>router.push(`/dream/${d.id}`)} style={styles.symbolDream}><Text style={styles.rowTitle}>Open original dream →</Text></Pressable>:null}</View>)}</View></GlassCard>:null}
      </>:null}
      {section==='resonance'?<>
      <SectionLabel style={styles.section}>Resonance Observatory</SectionLabel>
      {deepUnlocked?<><Text style={styles.explain}>Observed co-occurrence, not statistical confidence. Direct symbol–theme and shared theme–theme rule dependencies are checked against detected symbols in each supporting dream. Turning rule links off hides any relationship with a known dependency.</Text><ResonanceGraph relationships={evidence.relationships} selected={relation} onSelect={key=>{setEntryLimit(12);setRelation(key||null);}} includeRules={includeRules} onRules={()=>{setIncludeRules(v=>!v);setRelation(null);setEntryLimit(12);}}/><GlassCard><View style={styles.deepBlock}>
        {orderedRelationships.slice(0,more).map(pair=><View key={pair.key} testID={pair.ruleLinked?'resonance-rule-row':'resonance-observed-row'}><Pressable accessibilityRole="button" accessibilityState={{expanded:relation===pair.key}} style={styles.deepRow} onPress={()=>{setEntryLimit(12);setRelation(k=>k===pair.key?null:pair.key);}}><View style={styles.deepIcon}><WebSafeIcon name="git-compare-outline" size={20} color={colours.cyan}/></View><View style={{flex:1}}><Text style={styles.deepTitle}>{pair.a.label} ↔ {pair.b.label}</Text><Text style={styles.deepBody}>{pair.count} of {pair.total} dreams · {relationshipLabel(pair)}</Text><Text style={styles.countText}>{relation===pair.key?'Hide evidence −':'Explore evidence +'}</Text></View></Pressable>
        {relation===pair.key?<View style={{paddingBottom:12}}><Text style={styles.deepBody}>{pair.count}/{pair.a.ids.size} dreams with {pair.a.label}; {pair.count}/{pair.b.ids.size} with {pair.b.label}.</Text><Text style={styles.deepBody}>{pair.ruleLinked?pair.ruleCount+' of '+pair.count+' shared dreams contain a detected source symbol that can produce this relationship under the current Oracle rules. Other cues may also contribute; this does not establish independent evidence.':'No direct or shared symbol-rule dependency detected. Shared presence alone does not establish causation or significance.'}</Text>{visibleDreams.filter(d=>pair.ids.includes(d.id)).slice(0,entryLimit).map(d=><Pressable key={d.id} accessibilityRole="button" style={styles.symbolDream} onPress={()=>router.push(`/dream/${d.id}`)}><View style={styles.rowText}><Text style={styles.rowTitle}>{d.title}</Text><Text style={styles.rowSub}>{d.dreamDate}</Text>{pair.ruleEvidence.find(e=>e.id===d.id)?<Text style={styles.rowSub}>Rule sources: {pair.ruleEvidence.find(e=>e.id===d.id)!.sources.map(s=>s.label).join(' · ')}</Text>:<Text style={styles.rowSub}>No detected shared source rule</Text>}</View><WebSafeIcon name="arrow-forward" size={16} color={colours.cyan}/></Pressable>)}{pair.ids.length>entryLimit?<Pressable accessibilityRole="button" onPress={()=>setEntryLimit(n=>n+12)} style={styles.row}><Text style={styles.countText}>Reveal more dreams</Text></Pressable>:null}</View>:null}</View>)}
        {relationships.length>more?<Pressable accessibilityRole="button" style={styles.row} onPress={()=>setMore(n=>n+8)}><Text style={styles.countText}>Reveal more relationships</Text></Pressable>:null}
        {!relationships.length?<Text style={styles.empty}>A relationship needs at least two distinct dreams.</Text>:null}
      </View></GlassCard></>:(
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
  primaryNav:{gap:4},primaryChip:{flexGrow:1,minWidth:0,paddingHorizontal:4,alignItems:'center',paddingVertical:4},primaryText:{textAlign:'center',flexShrink:1},
  sectionNav:{flexDirection:'row',flexWrap:'wrap',gap:6,marginTop:12,marginBottom:8},navChip:{minHeight:44,paddingHorizontal:12,justifyContent:'center',borderRadius:12,borderWidth:1,borderColor:colours.border,backgroundColor:'#14182B'},navActive:{backgroundColor:'#34264A',borderColor:colours.violetBright},navText:{...typography.caption,color:colours.text},explain:{...typography.caption,color:colours.textMuted,lineHeight:19,marginBottom:10},
  stats: { flexDirection: 'row', gap: 8, marginTop: 14 },
  historyNotice: { marginTop: 14, minHeight: 76, padding: 15, borderRadius: radius.lg, borderWidth: 1, borderColor: 'rgba(255,200,107,0.24)', backgroundColor: 'rgba(255,200,107,0.06)', flexDirection: 'row', alignItems: 'center', gap: 12 },
  historyTitle: { ...typography.bodyStrong, color: colours.text },
  historyBody: { ...typography.caption, color: colours.textMuted, marginTop: 2 },
  section: { marginTop: spacing.xl, marginBottom: spacing.sm },
  message: { padding: 20, flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  messageText: { ...typography.body, color: colours.text, flex: 1 },
  listBlock: { paddingHorizontal: 18 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 17 },
  divider: { borderTopWidth: 1, borderTopColor: colours.border },
  rowText: { flex: 1,minWidth:0 },
  rowTitle: { ...typography.bodyStrong, color: colours.text },
  rowSub: { ...typography.caption, color: colours.textMuted, marginTop: 3 },
  count: { minWidth: 46, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 12, backgroundColor: 'rgba(157,92,255,0.12)', alignItems: 'center' },
  countText: { ...typography.caption, color: colours.violetBright },
  empty: { ...typography.body, color: colours.textMuted, paddingVertical: 22 },
  threadCard: { borderColor: '#3E646C' },
  threadRail: { alignItems: 'center', width: 16, alignSelf: 'stretch', paddingVertical: 4 },
  threadKnot: { width: 10, height: 10, borderWidth: 1, borderColor: colours.mint, transform: [{ rotate: '45deg' }] },
  threadEnd: { width: 4, height: 4, borderRadius: 2, backgroundColor: colours.mint },
  threadLine: { flex: 1, width: 1, minHeight: 18, backgroundColor: '#518180' },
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
  deepBlock: { paddingHorizontal: 17 },
  deepRow: { flexDirection: 'row', gap: 13, paddingVertical: 17 },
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
