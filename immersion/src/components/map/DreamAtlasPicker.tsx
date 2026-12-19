import { useCallback, useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { DreamRecord, DreamConnection } from '@/core/models';
import {DreamSearchShortcuts} from '@/components/ui/DreamSearchShortcuts';
import { MoodSeal } from '@/components/ui/MoodSeal';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { journeyProgress } from '@/core/map/explorationTrail';
import { compareDreams } from '@/core/map/livingUniverse';
import { orbAppearance,orbFamilyLabels,orbColourName } from '@/core/map/orbAppearance';
import { colours, typography } from '@/theme/tokens';

import { atlasLinkedScores, atlasSignatureOrder, atlasRecurringChoices, atlasRecurringIndex, filterAtlasDreams, rediscoverDream, type AtlasLens as Lens } from '@/core/map/atlasDiscovery';
const lenses: { key: Lens; label: string }[] = [
  { key: 'all', label: 'All' }, { key: 'kept', label: 'Saved' },
  { key: 'lucid', label: 'Lucid' }, { key: 'linked', label: 'Connected' }, {key:'visited',label:'This journey'}, {key:'unvisited',label:'Unexplored'}, {key:'recurring',label:'Recurring motifs'},
];

export function DreamAtlasPicker({ dreams, connections, selectedId, onSelect, onClose,initialLens='all',initialQuery='',initialGallery=false,visitedIds=[],onRestartJourney,onRediscover }: {
  dreams: DreamRecord[]; connections: DreamConnection[]; selectedId: string | null; initialLens?:Lens;initialQuery?:string;initialGallery?:boolean;visitedIds?:readonly string[];onRestartJourney?:()=>void;
  onSelect: (dream: DreamRecord) => void; onClose: () => void;onRediscover?:(pool:readonly DreamRecord[])=>void;
}) {
  const {width,height,fontScale}=useWindowDimensions();
  const compact=height<720||fontScale>1.35;
  const [query, setQuery] = useState(initialQuery);
  const [gallery,setGallery]=useState(initialGallery);
  const portraitSize=gallery?(width<360||fontScale>1.35?64:80):50;
  const [lens, setLens] = useState<Lens>(initialLens);
  const [recurringKey,setRecurringKey]=useState<string|null>(null);
  const [motifLimit,setMotifLimit]=useState(8);
  const linked = useMemo(() => atlasLinkedScores(connections, selectedId), [connections, selectedId]);
  const source=useMemo(()=>dreams.find(d=>d.id===selectedId),[dreams,selectedId]);
  const visited=useMemo(()=>new Set(visitedIds),[visitedIds]);
  const progress=useMemo(()=>journeyProgress(dreams,visitedIds),[dreams,visitedIds]);
  const recurring=useMemo(()=>lens==='recurring'?atlasRecurringIndex(dreams):undefined,[dreams,lens]);
  const choices=useMemo(()=>recurring?atlasRecurringChoices(recurring):[],[recurring]);
  const activeMotif=choices.some(m=>m.key===recurringKey)?recurringKey:null;
  const searchScope=useCallback((term:string)=>filterAtlasDreams(dreams,term, lens, linked,visited,recurring,activeMotif), [dreams, lens, linked,visited,recurring,activeMotif]);
  const results=useMemo(()=>searchScope(query),[searchScope,query]);
  const previewScope=useCallback((term:string)=>{
    const matches=searchScope(term);
    return gallery?atlasSignatureOrder(matches):matches;
  },[gallery,searchScope]);
  const ordered=useMemo(()=>gallery?atlasSignatureOrder(results):results,[gallery,results]);
  const surprise = () => { if(onRediscover){onRediscover(results);return;} const dream = rediscoverDream(results, selectedId); if (dream) onSelect(dream); };
  const searchControls=<>
          <TextInput accessibilityLabel="Search map dreams" value={query} onChangeText={setQuery} placeholder="Title, symbol, date, memory…" placeholderTextColor={colours.textMuted} style={styles.search} />
          <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:6}}><Text style={[styles.sub,{flex:1}]}>Try symbol:river, form:rift, feeling:calm or waking:relieved.</Text>{query?<Pressable accessibilityRole="button" accessibilityLabel="Clear Atlas search" onPress={()=>setQuery('')} style={styles.close}><WebSafeIcon name="close-circle" size={22} color={colours.textMuted}/></Pressable>:null}</View>
          <View style={styles.lenses}>{lenses.map(item => <Pressable key={item.key} accessibilityRole="button" accessibilityState={{selected:lens===item.key,disabled:item.key==='linked'&&!selectedId}} disabled={item.key==='linked'&&!selectedId} onPress={()=>{setLens(item.key);setRecurringKey(null);setMotifLimit(8);}} style={[styles.lens,lens===item.key&&styles.active,item.key==='linked'&&!selectedId&&{opacity:.4}]}><Text style={styles.lensText}>{item.label}</Text></Pressable>)}</View>
          <View style={styles.viewSwitch}><Pressable accessibilityRole="button" accessibilityState={{selected:!gallery}} onPress={()=>setGallery(false)} style={[styles.lens,!gallery&&styles.active]}><Text style={styles.lensText}>Memory list</Text></Pressable><Pressable accessibilityRole="button" accessibilityState={{selected:gallery}} onPress={()=>setGallery(true)} style={[styles.lens,gallery&&styles.active]}><Text style={styles.lensText}>Signature gallery</Text></Pressable></View>
          <Pressable accessibilityRole="button" disabled={!results.length} onPress={surprise} style={[styles.surprise,!results.length&&{opacity:.4}]}><WebSafeIcon name="sparkles" size={19} color={colours.amber}/><Text style={styles.lensText}>Rediscover a dream</Text><Text style={styles.sub}>{results.length} found</Text></Pressable>
  </>;
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <SafeAreaView style={styles.backdrop}>
        <View style={[styles.panel,compact&&{height:'100%',padding:10}]} accessibilityViewIsModal>
          <View style={styles.heading}>
            <View style={{flex:1}}><Text style={styles.title}>Dream Atlas</Text><Text style={styles.sub}>Find a memory in this map view.</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close atlas" onPress={onClose} style={styles.close}><WebSafeIcon name="close" size={24} color={colours.text}/></Pressable>
          </View>
          {!compact?searchControls:null}
          <FlatList ListHeaderComponent={<View style={{gap:6,paddingBottom:10}}>{compact?searchControls:null}{lens==='recurring'?<View style={{gap:6}}><Text style={[styles.sub,{color:colours.cyan}]}>Shared recognised symbols and themes in this map view · counts include distinct dreams, not repeated words or proof of a shared meaning.</Text>{choices.length?<View style={styles.lenses}><Pressable accessibilityRole="button" accessibilityLabel="All recurring motifs" accessibilityState={{selected:activeMotif===null}} onPress={()=>setRecurringKey(null)} style={[styles.lens,activeMotif===null&&styles.active]}><Text style={styles.lensText}>All motifs</Text></Pressable>{choices.slice(0,motifLimit).map(m=><Pressable key={m.key} accessibilityRole="button" accessibilityLabel={'Filter recurring '+m.key} accessibilityState={{selected:activeMotif===m.key}} onPress={()=>setRecurringKey(m.key)} style={[styles.lens,activeMotif===m.key&&styles.active]}><Text style={styles.lensText}>{m.label} · {m.count}</Text><Text style={styles.sub}>{m.key.startsWith('symbol:')?'Symbol':'Theme'}</Text></Pressable>)}{choices.length>motifLimit?<Pressable accessibilityRole="button" onPress={()=>setMotifLimit(n=>n+8)} style={styles.lens}><Text style={styles.lensText}>More motifs</Text></Pressable>:null}</View>:null}</View>:null}{gallery?<Text testID="atlas-gallery-guide" style={styles.sub}>Grouped by assigned form and colour, not dream meaning. All active filters still apply.</Text>:null}<DreamSearchShortcuts search={previewScope} query={query} onChange={setQuery}/><Text accessibilityLiveRegion="polite" style={styles.sub}>{progress.explored} of {progress.total} dreams explored in this view · {progress.remaining} remaining</Text><View style={{height:4,borderRadius:2,backgroundColor:colours.border,overflow:'hidden'}}><View style={{height:4,backgroundColor:colours.cyan,width:((progress.total?progress.explored/progress.total:0)*100)+'%' as `${number}%`}}/></View>{onRestartJourney&&progress.explored>0?<Pressable accessibilityRole="button" onPress={()=>{onRestartJourney();setLens('all');setRecurringKey(null);setMotifLimit(8);}} style={styles.lens}><Text style={styles.lensText}>Start a new journey</Text></Pressable>:null}</View>} data={ordered} extraData={gallery} keyExtractor={d=>d.id} keyboardShouldPersistTaps="handled" style={{flex:1,minHeight:0}} ListEmptyComponent={<Text style={styles.empty}>{lens==='recurring'&&!recurring?.size?'No shared recognised motifs in this map view yet.':'No dreams match this lens. Try another search or map view.'}</Text>} renderItem={({item,index})=>{
            const appearance=orbAppearance(item.id);
            const comparison=lens==='linked'&&source?compareDreams(source,item):null;
            const previous=gallery&&index>0?orbAppearance(ordered[index-1]!.id):null;
            const heading=gallery&&(!previous||previous.family!==appearance.family||previous.paletteIndex!==appearance.paletteIndex);
            return <View>{heading?<Text style={[styles.groupHeading,{color:appearance.glow}]}>{orbFamilyLabels[appearance.family]} · {orbColourName(appearance.paletteIndex)}</Text>:null}<Pressable accessibilityRole="button" accessibilityLabel={'Focus '+item.title} accessibilityState={{selected:item.id===selectedId}} onPress={()=>onSelect(item)} style={[styles.row,gallery&&styles.galleryRow,item.id===selectedId&&styles.active]}>
              <MoodSeal dreamId={item.id} size={portraitSize}/>
              <View style={{flex:1,minWidth:0}}><Text numberOfLines={2} style={styles.rowTitle}>{item.title}{item.isPinned?'  ◆':item.isFavourite?'  ★':''}</Text><Text style={[styles.sub,{color:appearance.glow}]}>{orbFamilyLabels[appearance.family]} · {orbColourName(appearance.paletteIndex)} · {item.dreamDate}</Text>{lens==='linked'&&<><Text style={styles.sub}>Similarity score: {Math.round((linked.get(item.id)??0)*100)}/100 · heuristic</Text>{comparison?<Text style={styles.sub}>{comparison.shared.length?'Shared motifs: '+comparison.shared.map(m=>m.label).join(' · '):'No shared recorded motif; other analysis cues may contribute.'}</Text>:null}</>}{lens==='recurring'&&recurring?.get(item.id)?.slice().sort((a,b)=>Number(b.key===activeMotif)-Number(a.key===activeMotif)).slice(0,3).map(m=><Text key={m.key} style={styles.echo}>{m.label} · {m.count} dreams</Text>)}{visited.has(item.id)&&<Text style={styles.sub}>Visited this journey</Text>}</View>
              <WebSafeIcon name="locate-outline" size={22} color={appearance.glow}/>
            </Pressable></View>;
          }}/>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
const styles=StyleSheet.create({
  backdrop:{flex:1,justifyContent:'center',alignItems:'center',padding:14,backgroundColor:'rgba(2,3,12,.88)'},
  panel:{width:'100%',maxWidth:560,height:'88%',maxHeight:700,padding:16,borderRadius:24,borderWidth:1,borderColor:'#66577F',backgroundColor:'#101225'},
  heading:{flexDirection:'row',alignItems:'center',gap:10,marginBottom:12},
  title:{...typography.h2,color:colours.text},sub:{...typography.caption,color:colours.textMuted},
  close:{width:44,height:44,alignItems:'center',justifyContent:'center'},
  search:{minHeight:48,borderWidth:1,borderColor:colours.borderStrong,borderRadius:14,paddingHorizontal:14,color:colours.text,fontSize:16},
  lenses:{flexDirection:'row',flexWrap:'wrap',gap:6,marginVertical:10},
  lens:{minHeight:44,justifyContent:'center',paddingHorizontal:12,borderRadius:12,borderWidth:1,borderColor:colours.border},
  active:{backgroundColor:'#302446',borderColor:'#9A83BD'},
  lensText:{...typography.bodyStrong,color:colours.text},
  surprise:{flexDirection:'row',flexWrap:'wrap',gap:10,alignItems:'center',minHeight:48,paddingHorizontal:12,marginBottom:8,borderRadius:14,backgroundColor:'#28213B'},
  viewSwitch:{flexDirection:'row',flexWrap:'wrap',gap:6,marginBottom:8},groupHeading:{...typography.overline,marginTop:8,marginBottom:6},galleryRow:{minHeight:96},
  row:{flexDirection:'row',alignItems:'center',gap:12,padding:10,minHeight:72,borderRadius:14,borderWidth:1,borderColor:colours.border,marginBottom:6},
  rowTitle:{...typography.bodyStrong,color:colours.text},echo:{...typography.caption,color:colours.cyan,marginTop:3},
  empty:{...typography.body,color:colours.textMuted,padding:18,textAlign:'center'}
});
