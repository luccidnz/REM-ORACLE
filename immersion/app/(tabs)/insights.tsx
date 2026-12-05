import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ArchaeologyPanel } from '@/components/ui/ArchaeologyPanel';
import { VeilHeader } from '@/components/ui/VeilHeader';
import { MOOD_PALETTE } from '@/core/analysis/lexicons';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { GlassCard } from '@/components/ui/GlassCard';
import { StatCard } from '@/components/ui/StatCard';
import { SectionLabel } from '@/components/ui/Typography';
import { buildDeepPatterns, buildInsights } from '@/core/insights/insightEngine';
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
    () => connections.filter((connection) => visibleIds.has(connection.fromDreamId) && visibleIds.has(connection.toDreamId)),
    [connections, visibleIds],
  );
  const insights = useMemo(() => buildInsights(visibleDreams, visibleConnections), [visibleConnections, visibleDreams]);
  const deepPatterns = useMemo(() => deepUnlocked ? buildDeepPatterns(dreams) : [], [deepUnlocked, dreams]);

  const [openSymbol, setOpenSymbol] = useState<string | null>(null);
  const [symbolLimit,setSymbolLimit]=useState(8);
  const symbolEntries=useMemo(()=>openSymbol?visibleDreams.filter(d=>d.analysis.symbols.some(s=>s.canonical===openSymbol)).sort((a,b)=>b.dreamDate.localeCompare(a.dreamDate)||b.createdAt.localeCompare(a.createdAt)):[],[openSymbol,visibleDreams]);
  const arc = insights.emotionalArc.slice(-14);

  return (
    <Screen>
      <VeilHeader title="Oracle Insights" body={deepUnlocked ? 'Reading across your whole dream vault.' : 'Reading the last 30 days of your dream vault.'} />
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

      <ArchaeologyPanel dreams={visibleDreams}/>
      <SectionLabel style={styles.section}>Recurring Symbols</SectionLabel>
      <GlassCard>
        <View style={styles.listBlock}>
          {insights.recurringSymbols.length ? insights.recurringSymbols.slice(0, 10).map((symbol, index) => (
            <View key={symbol.symbol} style={index > 0 && styles.divider}>
              <Pressable accessibilityRole="button" accessibilityState={{expanded:openSymbol===symbol.symbol}} onPress={()=>{setSymbolLimit(8);setOpenSymbol(openSymbol===symbol.symbol?null:symbol.symbol);}} style={styles.row}>
                <View style={styles.symbolMarker} /><View style={styles.rowText}><Text style={styles.rowTitle}>{symbol.label}</Text><Text style={styles.rowSub}>Across {symbol.count} dreams · tap to explore</Text></View>
                <View style={styles.count}><Text style={styles.countText}>×{symbol.count} {openSymbol===symbol.symbol?'−':'+'}</Text></View>
              </Pressable>
              {openSymbol===symbol.symbol ? symbolEntries.slice(0,symbolLimit).map(d=><Pressable key={d.id} accessibilityRole="button" onPress={()=>router.push(`/dream/${d.id}`)} style={styles.symbolDream}><View style={styles.rowText}><Text style={styles.rowTitle}>{d.title}</Text><Text style={styles.rowSub}>{d.dreamDate}</Text></View><WebSafeIcon name="arrow-forward" size={18} color={colours.violetBright}/></Pressable>) : null}
              {openSymbol===symbol.symbol&&symbolEntries.length>symbolLimit?<Pressable accessibilityRole="button" onPress={()=>setSymbolLimit(n=>n+8)} style={styles.symbolDream}><Text style={styles.rowTitle}>Reveal more · {symbolEntries.length-symbolLimit} remaining</Text></Pressable>:null}
            </View>
          )) : <Text style={styles.empty}>When a symbol returns in a second dream, its count and most recent appearance will show here.</Text>}
        </View>
      </GlassCard>

      <SectionLabel style={styles.section}>Dominant Themes</SectionLabel>
      <GlassCard>
        <View style={styles.listBlock}>
          {insights.dominantThemes.length ? insights.dominantThemes.map((theme, index) => (
            <View key={theme.key} style={[styles.themeRow, index > 0 && styles.divider]}>
              <Text style={styles.themeName}>{theme.label}</Text>
              <View style={styles.themeTrack}><View style={[styles.themeWeight, { width: `${Math.round(theme.score * 100)}%` }]} /></View>
            </View>
          )) : <Text style={styles.empty}>Themes appear here when the oracle finds a motif in your words.</Text>}
        </View>
      </GlassCard>

      <SectionLabel style={styles.section}>Emotional Arc</SectionLabel>
      <GlassCard>
        {arc.length ? (
          <View style={styles.arcPanel}>
            <Text style={styles.arcKey}>Emotional intensity · oldest to newest</Text>
            <View style={styles.arc}>
              {arc.map((point, index) => {
                const palette = MOOD_PALETTE[point.mood];
                return (
                  <View key={`${point.date}-${index}`} style={styles.arcColumn} accessible
                    accessibilityLabel={`${point.date}, ${palette.label}, intensity ${Math.round(point.intensity * 100)} percent`}>
                    <LinearGradient colors={[palette.glow, palette.primary + '49']} style={[styles.arcBar, { height: 6 + point.intensity * 92 }]} />
                  </View>
                );
              })}
            </View>
            <View style={styles.axis}>
              <Text style={styles.arcDate}>{arc[0]?.date}</Text>
              {arc.length > 1 && <Text style={styles.arcDate}>{arc[arc.length - 1]?.date}</Text>}
            </View>
          </View>
        ) : <View style={styles.listBlock}><Text style={styles.empty}>Each dream adds a point in time. Its colour follows the mood, and its height follows emotional intensity.</Text></View>}
      </GlassCard>

      <SectionLabel style={styles.section}>Deep Resonance Matrix</SectionLabel>
      {deepUnlocked ? (
        <GlassCard strong>
          <View style={styles.deepBlock}>
            {deepPatterns.length ? deepPatterns.map((pattern, index) => (
              <View key={pattern.key} style={[styles.deepRow, index > 0 && styles.divider]}>
                <View style={styles.deepIcon}><WebSafeIcon name="git-compare-outline" size={20} color={colours.cyan} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.deepTitle}>{pattern.label}</Text>
                  <Text style={styles.deepBody}>{pattern.description}</Text>
                  <Text style={styles.deepMeta}>{pattern.count} recurrences · {Math.round(pattern.confidence * 100)}% pattern confidence</Text>
                </View>
              </View>
            )) : <Text style={styles.empty}>Deep patterns need at least two dreams sharing the same symbolic relationship.</Text>}
          </View>
        </GlassCard>
      ) : (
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
      <Text style={styles.disclaimer}>Patterns are reflective signals, not diagnosis or prediction. Your personal associations remain the highest authority.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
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
