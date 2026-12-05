import { useEffect,useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
import { observatoryEvidence,elapsedPosition } from '@/core/map/observatoryEvidence';
import { filterDreamsByWindow } from '@/core/map/views';
import { useDreamStore } from '@/stores/useDreamStore';
import { useEntitlements } from '@/stores/useSettingsStore';
import { colours, radius, spacing, typography } from '@/theme/tokens';

export default function InsightsScreen() {
  const dreams = useDreamStore((state) => state.dreams);
  const connections = useDreamStore((state) => state.connections);
  const entitlements = useEntitlements();
  const historyDays = entitlements.limits['insights.historyDays'];
  const deepUnlocked = entitlements.limits['insights.deepPatterns'] === true;
  const visibleDreams = useMemo(
    () => filterDreamsByWindow(dreams, typeof historyDays === 'number' && Number.isFinite(historyDays) ? historyDays : null),
    [dreams, historyDays],
  );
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

  const arc = insights.emotionalArc.slice(-14);

  return (
    <Screen>
      <VeilHeader title="Oracle Insights" body={deepUnlocked ? 'Reading across your whole dream vault.' : 'Reading the last 30 days of your dream vault.'} />
      <View style={styles.sectionNav}>{([{key:'overview',label:'Overview'},{key:'symbols',label:'Symbols'},{key:'emotion',label:'Emotions'},{key:'archive',label:'Archaeology'},{key:'resonance',label:'Resonance'}] as const).map(tab=><Pressable key={tab.key} accessibilityRole="button" accessibilityState={{selected:section===tab.key}} onPress={()=>{setSection(tab.key);setMore(8);setMotif(null);setRelation(null);setEntryLimit(12);}} style={[styles.navChip,section===tab.key&&styles.navActive]}><Text style={styles.navText}>{tab.label}</Text></Pressable>)}</View>
      {section==='overview'?<>
      <View style={styles.stats}>
        <StatCard value={insights.dreamCount} label={deepUnlocked ? 'Dreams' : 'Recent'} />
        <StatCard value={insights.recurringSymbols.length} label="Recurring" />
        <StatCard value={visibleConnections.length} label="Links" />
      </View>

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
          <Text style={styles.messageText}>{insights.oracleMessage}</Text>
        </View>
      </GlassCard>


      <ArchaeologyPanel dreams={visibleDreams} section="discoveries"/>
      </>:null}
      {section==='symbols'?<>
        <SectionLabel style={styles.section}>Symbol Observatory</SectionLabel>
        <Text style={styles.explain}>Occurrences count distinct dreams in this insight window, not mentions. Themes are local interpretation cues.</Text>
        <GlassCard><View style={styles.listBlock}>
        {evidence.motifs.slice(0,more).map(m=><View key={m.key}><Pressable accessibilityRole="button" accessibilityState={{expanded:motif===m.key}} style={styles.row} onPress={()=>{setEntryLimit(12);setMotif(k=>k===m.key?null:m.key);}}><View style={styles.rowText}><Text style={styles.rowTitle}>{m.label}</Text><Text style={styles.rowSub}>{m.kind} · {m.ids.size} of {evidence.total} dreams</Text><View style={[styles.themeTrack,{width:'100%',height:5,marginTop:8}]}><View style={[styles.themeWeight,{height:5,width:`${100*m.ids.size/Math.max(1,evidence.total)}%`}]}/></View></View><Text style={styles.countText}>  {motif===m.key?'−':'+'}</Text></Pressable>
        {motif===m.key?visibleDreams.filter(d=>m.ids.has(d.id)).slice(0,entryLimit).map(d=><Pressable key={d.id} accessibilityRole="button" onPress={()=>router.push(`/dream/${d.id}`)} style={styles.symbolDream}><View style={styles.rowText}><Text style={styles.rowTitle}>{d.title}</Text><Text style={styles.rowSub}>{d.dreamDate}{m.kind==='symbol'?' · '+(d.analysis.symbols.find(s=>s.canonical===m.canonical)?.evidence??[]).join(', '):''}</Text></View><WebSafeIcon name="arrow-forward" size={16} color={colours.cyan}/></Pressable>):null}{motif===m.key&&m.ids.size>entryLimit?<Pressable accessibilityRole="button" style={styles.row} onPress={()=>setEntryLimit(n=>n+12)}><Text style={styles.countText}>Reveal more dreams</Text></Pressable>:null}</View>)}
        {evidence.motifs.length>more?<Pressable accessibilityRole="button" style={styles.row} onPress={()=>setMore(n=>n+8)}><Text style={styles.countText}>Reveal more motifs</Text></Pressable>:null}
        {!evidence.motifs.length?<Text style={styles.empty}>No recognised motifs in this window yet.</Text>:null}
        </View></GlassCard><ArchaeologyPanel dreams={visibleDreams} section="motifs"/>
      </>:null}
      {section==='archive'?<ArchaeologyPanel dreams={visibleDreams} section="archive"/>:null}
      {section==='emotion'?<>
      <SectionLabel style={styles.section}>Emotional Journey</SectionLabel>
      <Text style={styles.explain}>Local wording-derived intensity, not a measurement of emotion or wellbeing. Select a dream below to inspect it.</Text>
      <View style={styles.sectionNav}>{(['sequence','elapsed'] as const).map(k=><Pressable key={k} accessibilityRole="button" accessibilityState={{selected:arcMode===k}} style={[styles.navChip,arcMode===k&&styles.navActive]} onPress={()=>setArcMode(k)}><Text style={styles.navText}>{k==='sequence'?'Dream sequence':'Elapsed time'}</Text></Pressable>)}</View>
      <GlassCard><View style={styles.arcPanel}>
      <Text style={styles.arcKey}>Latest 14 dreams · intensity scale 0–100</Text>
      <View style={{height:120,position:'relative',borderLeftWidth:1,borderBottomWidth:1,borderColor:colours.borderStrong,marginHorizontal:10}}>
      {[0,50,100].map(v=><View key={v} style={{position:'absolute',bottom:`${v}%`,left:0,right:0,borderTopWidth:1,borderColor:colours.border}}><Text style={[styles.arcDate,{position:'absolute',left:-28,top:-8}]}>{v}</Text></View>)}
      {arc.map((point,index)=>{const palette=MOOD_PALETTE[point.mood];const x=arcMode==='elapsed'?elapsedPosition(point.date,arc[0]!.date,arc[arc.length-1]!.date):(index+.5)/arc.length;return x===null?null:<View key={index} accessibilityLabel={`${point.date}, ${palette.label}`} style={{position:'absolute',left:`${x*100}%`,bottom:`${Math.max(0,Math.min(1,point.intensity))*100}%`,width:9,height:9,borderRadius:5,backgroundColor:palette.glow,transform:[{translateX:-4},{translateY:4}]}}/>;})}
      </View><View style={styles.axis}><Text style={styles.arcDate}>{arc[0]?.date??'No entries'}</Text><Text style={styles.arcDate}>{arc.at(-1)?.date??''}</Text></View>
      <View style={styles.sectionNav}>{[...new Set(arc.map(p=>p.mood))].map(m=><Text key={m} style={[styles.rowSub,{color:MOOD_PALETTE[m].glow}]}>● {MOOD_PALETTE[m].label}</Text>)}</View>
      </View></GlassCard>
      <GlassCard><View style={styles.listBlock}>{visibleDreams.slice().sort((a,b)=>b.dreamDate.localeCompare(a.dreamDate)||b.createdAt.localeCompare(a.createdAt)).slice(0,14).map(d=><View key={d.id}><Pressable accessibilityRole="button" onPress={()=>setArcSelection(k=>k===d.id?null:d.id)} style={styles.row}><View style={styles.rowText}><Text style={styles.rowTitle}>{d.title}</Text><Text style={styles.rowSub}>{d.dreamDate} · {MOOD_PALETTE[d.analysis.dominantMood].label} · {Math.round(d.analysis.emotionalIntensity*100)}/100</Text></View><Text style={styles.countText}>+</Text></Pressable>{arcSelection===d.id?<Pressable accessibilityRole="button" onPress={()=>router.push(`/dream/${d.id}`)} style={styles.symbolDream}><Text style={styles.rowTitle}>Open original dream →</Text></Pressable>:null}</View>)}</View></GlassCard>
      </>:null}
      {section==='resonance'?<>
      <SectionLabel style={styles.section}>Resonance Observatory</SectionLabel>
      {deepUnlocked?<><Text style={styles.explain}>Observed co-occurrence, not statistical confidence. Symbol–theme associations may be generated by the same interpretation rule.</Text><ResonanceGraph relationships={evidence.relationships} selected={relation} onSelect={key=>{setEntryLimit(12);setRelation(key||null);}} includeRules={includeRules} onRules={()=>{setIncludeRules(v=>!v);setRelation(null);setEntryLimit(12);}}/><GlassCard><View style={styles.deepBlock}>
        {orderedRelationships.slice(0,more).map(pair=><View key={pair.key}><Pressable accessibilityRole="button" accessibilityState={{expanded:relation===pair.key}} style={styles.deepRow} onPress={()=>{setEntryLimit(12);setRelation(k=>k===pair.key?null:pair.key);}}><View style={styles.deepIcon}><WebSafeIcon name="git-compare-outline" size={20} color={colours.cyan}/></View><View style={{flex:1}}><Text style={styles.deepTitle}>{pair.a.label} ↔ {pair.b.label}</Text><Text style={styles.deepBody}>{pair.count} of {pair.total} dreams · {pair.ruleLinked?'Rule-linked':'Observed co-occurrence'}</Text><Text style={styles.countText}>{relation===pair.key?'Hide evidence −':'Explore evidence +'}</Text></View></Pressable>
        {relation===pair.key?<View style={{paddingBottom:12}}><Text style={styles.deepBody}>{pair.count}/{pair.a.ids.size} dreams with {pair.a.label}; {pair.count}/{pair.b.ids.size} with {pair.b.label}.</Text><Text style={styles.deepBody}>{pair.ruleLinked?'The symbol can directly contribute to this theme in the Oracle rules; this is not independent evidence.':'Shared presence alone does not establish causation or significance.'}</Text>{visibleDreams.filter(d=>pair.ids.includes(d.id)).slice(0,entryLimit).map(d=><Pressable key={d.id} accessibilityRole="button" style={styles.symbolDream} onPress={()=>router.push(`/dream/${d.id}`)}><View style={styles.rowText}><Text style={styles.rowTitle}>{d.title}</Text><Text style={styles.rowSub}>{d.dreamDate}</Text></View><WebSafeIcon name="arrow-forward" size={16} color={colours.cyan}/></Pressable>)}{pair.ids.length>entryLimit?<Pressable accessibilityRole="button" onPress={()=>setEntryLimit(n=>n+12)} style={styles.row}><Text style={styles.countText}>Reveal more dreams</Text></Pressable>:null}</View>:null}</View>)}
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
  rowText: { flex: 1 },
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
