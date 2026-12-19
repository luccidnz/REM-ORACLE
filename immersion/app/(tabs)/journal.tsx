import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Keyboard, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { LinearGradient } from 'expo-linear-gradient';
import { Screen } from '@/components/ui/Screen';
import { MoodSeal } from '@/components/ui/MoodSeal';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassCard } from '@/components/ui/GlassCard';
import {DreamSearchShortcuts} from '@/components/ui/DreamSearchShortcuts';
import {VaultProtectionCard} from '@/components/ui/VaultProtectionCard';
import { TagPill } from '@/components/ui/TagPill';
import { useDreamStore } from '@/stores/useDreamStore';
import { filterJournalDreams, type JournalOrder } from '@/core/map/journalDiscovery';
import { orbAppearance,orbFamilyLabels,orbColourName } from '@/core/map/orbAppearance';
import { rediscoverCycle } from '@/core/map/atlasDiscovery';
import { MOOD_PALETTE } from '@/core/analysis/lexicons';
import { relativeDreamDate } from '@/utils/date';
import { colours, radius, shadows, typography } from '@/theme/tokens';

type JournalFilter = 'all' | 'lucid' | 'favourites' | 'pinned';
const FILTERS: Array<{ key: JournalFilter; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { key: 'all', label: 'All', icon: 'albums-outline' },
  { key: 'lucid', label: 'Lucid', icon: 'eye-outline' },
  { key: 'favourites', label: 'Favourites', icon: 'star-outline' },
  { key: 'pinned', label: 'Pinned', icon: 'pin-outline' },
];

export default function JournalScreen() {
  const dreams = useDreamStore((state) => state.dreams);
  const hydrate = useDreamStore((state) => state.hydrate);
  const vaultError = useDreamStore((state) => state.error);
  const loading=useDreamStore(state=>state.loading);
  const [query, setQuery] = useState('');
  const params=useLocalSearchParams<{query?:string;filter?:string}>();
  const [filter, setFilter] = useState<JournalFilter>('all');
  const [order,setOrder]=useState<JournalOrder>('kept');
  const [refinementsOpen,setRefinementsOpen]=useState(false);
  const {width,height,fontScale}=useWindowDimensions();
  const shortLandscape=width>=480&&width>height&&height<560&&fontScale<=1.2;
  const stackedToolbar=fontScale>1.2||width<350;
  const listRef=useRef<FlatList<(typeof dreams)[number]>>(null);
  const selectedFilter=FILTERS.find(entry=>entry.key===filter)?.label??'All';
  const selectedOrder=order==='kept'?'Saved first':order==='newest'?'Newest':'Oldest';
  useEffect(()=>{listRef.current?.scrollToOffset({offset:0,animated:false});},[query,filter,order]);

  useEffect(()=>{if(typeof params.query==='string'&&/^(?:symbolid|themeid):[a-z0-9_-]+$/i.test(params.query)){setQuery(params.query);setFilter('all');router.setParams({query:undefined});}},[params.query]);
  useEffect(()=>{const next=params.filter;if(next==='all'||next==='lucid'||next==='favourites'||next==='pinned'){setFilter(next);setQuery('');router.setParams({filter:undefined});}},[params.filter]);
  const lastRediscovery=useRef<string|null>(null);
  const rediscoveryHistory=useRef<string[]>([]);
  useFocusEffect(useCallback(() => { void hydrate(); }, [hydrate]));

  const searchScope=useCallback((term:string)=>vaultError?[]:filterJournalDreams(dreams,term,filter,order),[dreams,filter,order,vaultError]);
  const visibleDreams=useMemo(()=>searchScope(query),[searchScope,query]);

  const hasFilters = query.trim().length > 0 || filter !== 'all';
  const refined=hasFilters||order!=='kept';

  return (
    <Screen scroll={false} contentStyle={styles.screen}>
      <View testID="journal-persistent-controls" style={[styles.persistentControls,shortLandscape&&styles.landscapeControls]}>
      <View style={[styles.header,shortLandscape&&styles.landscapeHeader]}>
        <View style={{ flex: 1 }}><Text style={styles.title}>Dream Journal</Text><Text style={styles.subtitle}>{vaultError ? 'Vault could not be verified' : loading?'Checking journal…': `${dreams.length} recorded ${dreams.length === 1 ? 'dream' : 'dreams'}`}</Text></View>
        <Pressable style={[styles.add,(vaultError||loading)&&{opacity:0.5}]} disabled={Boolean(vaultError)||loading} accessibilityState={{disabled:Boolean(vaultError)||loading}} onPress={() => router.push('/dream/new')} accessibilityRole="button" accessibilityLabel="Record a dream"><WebSafeIcon name="add" size={32} color={colours.white} /></Pressable>
      </View>
        <View style={[styles.toolbar,shortLandscape&&styles.landscapeToolbar,stackedToolbar&&styles.largeToolbar]}>
          <View style={[styles.searchShell,stackedToolbar&&{flex:0}]}>
        <WebSafeIcon name="search-outline" size={20} color={colours.textFaint} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          accessibilityLabel="Search the dream journal"
          placeholder="Search dreams…"
          placeholderTextColor={colours.textFaint}
          style={styles.searchInput}
          returnKeyType="search"
          autoCorrect={false}
        />
        {query ? <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setQuery('')} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}><WebSafeIcon name="close-circle" size={20} color={colours.textMuted} /></Pressable> : null}
      </View>
          <Pressable testID="journal-refine-button" accessibilityRole="button" accessibilityLabel="Journal filters and sort" accessibilityHint={selectedFilter+' · '+selectedOrder} accessibilityState={{expanded:refinementsOpen}} onPress={()=>{Keyboard.dismiss();setRefinementsOpen(true);}} style={[styles.refine,stackedToolbar&&{maxWidth:'100%'},refined&&styles.filterActive]}>
            <WebSafeIcon name="settings-outline" size={21} color={colours.violetBright}/>
            <View style={styles.refineCopy}><Text style={[styles.filterText,styles.filterTextActive]}>Filter &amp; sort</Text><Text testID="journal-filter-summary" style={styles.refineSummary}>{selectedFilter} · {selectedOrder}</Text></View>
          </Pressable>
        </View>
        {hasFilters&&!loading&&!vaultError&&!shortLandscape?<Text accessibilityLabel={`${visibleDreams.length} results`} style={styles.resultCount}>{visibleDreams.length} matching {visibleDreams.length===1?'dream':'dreams'}</Text>:null}
      </View>
      <Modal visible={refinementsOpen} transparent animationType="none" onRequestClose={()=>setRefinementsOpen(false)}>
        <View style={styles.scrim}>
          <Pressable accessibilityRole="button" accessibilityLabel="Dismiss journal filters" onPress={()=>setRefinementsOpen(false)} style={StyleSheet.absoluteFill}/>
          <View testID="journal-refinements" accessibilityViewIsModal style={styles.refinements}>
            <View style={styles.sheetHeader}><Text accessibilityRole="header" style={styles.sheetTitle}>Filter &amp; sort dreams</Text><Pressable accessibilityRole="button" accessibilityLabel="Close journal filters" onPress={()=>setRefinementsOpen(false)} style={styles.sheetClose}><WebSafeIcon name="close-circle" color={colours.text} size={25}/></Pressable></View>
            <ScrollView style={styles.sheetScroller} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
              <Text style={styles.sheetLabel}>Show</Text>
              <View style={styles.filters}>{FILTERS.map(entry=>{const active=filter===entry.key;return <Pressable key={entry.key} accessibilityRole="button" accessibilityLabel={entry.label} accessibilityState={{selected:active}} onPress={()=>setFilter(entry.key)} style={[styles.filter,active&&styles.filterActive]}><WebSafeIcon name={entry.icon} size={15} color={active?colours.violetBright:colours.textMuted}/><Text style={[styles.filterText,active&&styles.filterTextActive]}>{entry.label}</Text></Pressable>;})}</View>
              <Text style={styles.sheetLabel}>Order</Text>
              <View style={styles.filters}>{(['kept','newest','oldest'] as const).map(o=><Pressable accessibilityRole="button" accessibilityState={{selected:order===o}} key={o} onPress={()=>setOrder(o)} style={[styles.filter,order===o&&styles.filterActive]}><Text style={[styles.filterText,order===o&&styles.filterTextActive]}>{o==='kept'?'Saved first':o==='newest'?'Newest':'Oldest'}</Text></Pressable>)}</View>
              {query?<View style={styles.queryBox}><Text style={styles.sheetLabel}>Current search</Text><Text testID="journal-active-query" selectable style={styles.queryText}>{query}</Text><Pressable accessibilityRole="button" accessibilityLabel="Clear search filters" style={styles.clearQuery} onPress={()=>setQuery('')}><Text style={styles.filterTextActive}>Clear search</Text></Pressable></View>:null}
              <DreamSearchShortcuts search={searchScope} query={query} onChange={setQuery}/><Text style={styles.searchHelp}>Search by feeling:calm, waking:relieved, dreamfeeling:afraid or title:river. Combine filters with your own words.</Text>
            </ScrollView>
            <View style={styles.sheetFooter}><Pressable accessibilityRole="button" accessibilityLabel="Reset journal filters" onPress={()=>{setQuery('');setFilter('all');setOrder('kept');}} style={styles.reset}><Text style={styles.filterTextActive}>Reset</Text></Pressable><Pressable testID="journal-refinements-done" accessibilityRole="button" onPress={()=>setRefinementsOpen(false)} style={styles.done}><Text style={styles.doneText}>{loading||vaultError?'Done':`Show ${visibleDreams.length} ${visibleDreams.length===1?'dream':'dreams'}`}</Text></Pressable></View>
          </View>
        </View>
      </Modal>

      {vaultError?<View accessibilityRole="alert" style={{marginHorizontal:20,marginBottom:10,padding:14,borderWidth:1,borderColor:colours.amber,borderRadius:14}}><Text style={[styles.subtitle,{color:colours.amber}]}>The local vault could not be verified. Do not erase site data, reinstall, or import a replacement backup.</Text><Pressable accessibilityRole="button" style={{minHeight:44,justifyContent:'center'}} onPress={()=>{void hydrate();}}><Text style={{...typography.bodyStrong,color:colours.violetBright}}>Retry vault read</Text></Pressable></View>:null}

      <FlatList ref={listRef} testID="journal-scroll" style={styles.journalList}
        ListHeaderComponent={<View style={{gap:10,marginBottom:10}}><View style={{marginHorizontal:-20}}>      <Pressable accessibilityRole="button" onPress={()=>router.push('/dream-meanings')} style={{marginHorizontal:20,marginBottom:10,minHeight:44,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,borderWidth:1,borderColor:colours.borderStrong,borderRadius:12,backgroundColor:'#211B35'}}><WebSafeIcon name="sparkles-outline" size={18} color={colours.violetBright}/><Text style={{...typography.bodyStrong,color:colours.violetBright,flex:1}}>Dream Dictionary · explore meanings</Text><WebSafeIcon name="chevron-forward" size={18} color={colours.violetBright}/></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Return to Sleep" onPress={()=>router.push('/return-to-sleep')} style={{marginHorizontal:20,marginBottom:10,minHeight:44,flexDirection:'row',alignItems:'center',gap:8,paddingHorizontal:12,borderWidth:1,borderColor:colours.borderStrong,borderRadius:12,backgroundColor:'#171326'}}><WebSafeIcon name="moon-outline" size={18} color={colours.lunar}/><Text style={{...typography.bodyStrong,color:colours.text,flex:1}}>Return to Sleep</Text><WebSafeIcon name="chevron-forward" size={18} color={colours.textMuted}/></Pressable>
</View><VaultProtectionCard compact/>{visibleDreams.length&&!loading ? <Pressable accessibilityRole="button" accessibilityHint="Explore matching dreams without repeating the current discovery cycle" onPress={() => { const next = rediscoverCycle(visibleDreams,rediscoveryHistory.current,lastRediscovery.current); if(next.dream){rediscoveryHistory.current=next.history;lastRediscovery.current=next.dream.id;router.push(`/dream/${next.dream.id}`);} }} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, marginBottom: 10, borderWidth: 1, borderRadius: 14, borderColor: colours.borderStrong, backgroundColor: '#211A35' }}><WebSafeIcon name="sparkles" size={20} color={colours.amber} /><Text style={{ ...typography.bodyStrong, color: colours.text, flex: 1 }}>Revisit a dream</Text><WebSafeIcon name="arrow-forward" size={18} color={colours.violetBright} /></Pressable> : null}</View>}
        data={visibleDreams}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, visibleDreams.length === 0 && styles.emptyList]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={vaultError
          ? <EmptyState title="Vault unavailable" body="An unsuccessful read is not proof that your dreams are gone. Keep your existing storage intact." action="Retry safely" onAction={()=>{void hydrate();}} />
          : loading
          ? <Text style={[styles.subtitle,{textAlign:'center',padding:20}]}>Checking your dream vault…</Text>
          : hasFilters
          ? <EmptyState title="No matching dreams" body="Try another symbol, feeling, phrase, or journal filter." action="Clear filters" onAction={() => { setQuery(''); setFilter('all'); }} />
          : <EmptyState title="The journal is quiet" body="Start with the colour, face or place that stayed with you. Your first entry will light an orb on the Dream Map." action="Record a dream" onAction={() => router.push('/dream/new')} />}
        renderItem={({ item }) => {
          const palette = MOOD_PALETTE[item.analysis.dominantMood];
          const signature=orbAppearance(item.id);
          return (
            <Pressable testID="journal-dream-row" accessibilityRole="button" accessibilityLabel={'Open dream '+item.title} onPress={() => router.push(`/dream/${item.id}`)} style={({ pressed }) => pressed && styles.pressed}>
              <GlassCard style={[styles.card, item.isPinned && styles.pinnedCard]}>
                <LinearGradient colors={[`${palette.primary}20`, 'transparent']} start={{ x: 0, y: 0 }} end={{ x: 0.9, y: 1 }} style={StyleSheet.absoluteFill} />
                <View style={styles.cardContent}>
                  <MoodSeal dreamId={item.id} size={48}/>
                  <View style={styles.cardMain}>
                    <View style={styles.titleRow}>
                      <Text numberOfLines={2} style={styles.cardTitle}>{item.title}</Text>
                      {item.isPinned ? <WebSafeIcon name="pin" size={15} color={colours.cyan} /> : null}
                      {item.isFavourite ? <WebSafeIcon name="star" size={15} color={colours.amber} /> : null}
                    </View>
                    <Text style={styles.date}>{relativeDreamDate(item.dreamDate)} · {palette.label}{item.isLucid ? ' · Lucid' : ''}</Text>
                    <Text style={[styles.date,{color:signature.glow}]}>{orbFamilyLabels[signature.family]} · {orbColourName(signature.paletteIndex)}</Text>
                    <Text numberOfLines={2} style={styles.summary}>{item.analysis.summary}</Text>
                    <View style={styles.tags}>{item.analysis.emotions.slice(0, 3).map((emotion) => <TagPill key={emotion.key} label={emotion.key} accent={palette.glow} />)}</View>
                  </View>
                  <WebSafeIcon name="chevron-forward" size={20} color={colours.textFaint} />
                </View>
              </GlassCard>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 0 },
  journalList:{flex:1,minHeight:0},
  persistentControls:{flexShrink:0,paddingBottom:8,backgroundColor:'#101322',borderBottomWidth:1,borderBottomColor:colours.border},
  landscapeControls:{flexDirection:'row',alignItems:'center',gap:8,paddingBottom:4},
  landscapeHeader:{flex:1,minWidth:0,paddingTop:4,paddingBottom:4,paddingHorizontal:10},
  toolbar:{flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:12},
  landscapeToolbar:{flex:1.65,minWidth:0,paddingLeft:0,paddingRight:10},
  largeToolbar:{flexDirection:'column',alignItems:'stretch'},
  header: { flexShrink:0,flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingTop: 10, paddingBottom: 9 },
  title: { ...typography.h1, color: colours.text },
  subtitle: { ...typography.body, color: colours.textMuted, marginTop: 2 },
  add: { width: 50, height: 50, borderRadius: 25, borderWidth: 1, borderColor: '#B59AD7', backgroundColor: '#532A85', alignItems: 'center', justifyContent: 'center', ...shadows.glow },
  searchShell: { flex:1,minWidth:0,minHeight: 48, borderRadius: radius.lg, borderWidth: 1, borderColor: colours.border, backgroundColor: 'rgba(13,12,29,0.88)', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 9, gap: 5 },
  searchInput: { ...typography.body, color: colours.text, flex: 1,minWidth:0, minHeight: 48 },
  refine:{minHeight:48,borderRadius:12,borderWidth:1,borderColor:colours.borderStrong,backgroundColor:'#211B35',flexDirection:'row',alignItems:'center',gap:5,paddingHorizontal:8,flexShrink:0,maxWidth:'45%'},
  refineCopy:{flexShrink:1,minWidth:0},
  refineSummary:{...typography.caption,color:colours.textMuted,fontSize:10,flexShrink:1},
  scrim:{flex:1,backgroundColor:'#080911CC',justifyContent:'center',alignItems:'center',padding:12},
  refinements:{width:'100%',maxWidth:560,maxHeight:'95%',minHeight:0,backgroundColor:'#15182A',borderColor:colours.borderStrong,borderWidth:1,borderRadius:18,padding:12},
  sheetHeader:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8},
  sheetTitle:{...typography.h2,color:colours.text,flex:1},
  sheetClose:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  sheetScroller:{flexShrink:1,minHeight:0},
  sheetContent:{gap:7,paddingBottom:10},
  sheetLabel:{...typography.overline,color:colours.textMuted},
  searchHelp:{...typography.caption,color:colours.textMuted},
  queryBox:{padding:8,borderColor:colours.border,borderWidth:1,borderRadius:10,gap:4},
  queryText:{...typography.body,color:colours.text,flexShrink:1},
  clearQuery:{minHeight:44,justifyContent:'center'},
  sheetFooter:{flexDirection:'row',alignItems:'center',gap:8,paddingTop:5},
  reset:{minHeight:44,justifyContent:'center',paddingHorizontal:12},
  done:{flex:1,minHeight:44,justifyContent:'center',alignItems:'center',borderRadius:12,backgroundColor:'#3F2C63',borderColor:colours.violetBright,borderWidth:1,paddingHorizontal:8},
  doneText:{...typography.bodyStrong,color:colours.text,textAlign:'center'},
  filters: { paddingVertical: 4, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  filter: { minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colours.border, backgroundColor: 'rgba(255,255,255,0.018)', paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6 },
  filterActive: { borderColor: colours.borderStrong, backgroundColor: 'rgba(157,92,255,0.13)' },
  filterText: { ...typography.caption, color: colours.textMuted, fontSize: 12 },
  filterTextActive: { color: colours.violetBright },
  resultCount: { ...typography.caption, color: colours.textFaint, alignSelf: 'flex-end',marginRight:14,marginTop:3 },
  list: { paddingHorizontal: 20, paddingBottom: 24, gap: 14 },
  emptyList: { flexGrow: 1, justifyContent: 'center', paddingBottom: 24 },
  card: { borderRadius: radius.lg },
  pinnedCard: { borderColor: 'rgba(86,232,255,0.3)' },
  cardContent: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 16 },
  cardMain: { flex: 1,minWidth:0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  cardTitle: { ...typography.h3, color: colours.text, flexShrink: 1 },
  date: { ...typography.caption, color: colours.textMuted, marginTop: 3 },
  summary: { ...typography.body, color: colours.textMuted, marginTop: 10 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 12 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.992 }] },
});
