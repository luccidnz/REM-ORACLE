import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { DreamRecord, DreamConnection } from '@/core/models';
import { MoodSeal } from '@/components/ui/MoodSeal';
import { WebSafeIcon } from '@/components/ui/WebSafeIcon';
import { orbAppearance } from '@/core/map/orbAppearance';
import { colours, typography } from '@/theme/tokens';

type Lens = 'all' | 'kept' | 'lucid' | 'linked';
const lenses: { key: Lens; label: string }[] = [
  { key: 'all', label: 'All' }, { key: 'kept', label: 'Saved' },
  { key: 'lucid', label: 'Lucid' }, { key: 'linked', label: 'Connected' },
];
const familyNames = { veil: 'Interference veil', helix: 'Braided helix', calyx: 'Mineral calyx', rift: 'Fractured rift', drift: 'Ink drift' };

export function DreamAtlasPicker({ dreams, connections, selectedId, onSelect, onClose }: {
  dreams: DreamRecord[]; connections: DreamConnection[]; selectedId: string | null;
  onSelect: (dream: DreamRecord) => void; onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [lens, setLens] = useState<Lens>('all');
  const linked = useMemo(() => {
    const result = new Map<string, number>();
    if (!selectedId) return result;
    for (const edge of connections) {
      const other = edge.fromDreamId === selectedId ? edge.toDreamId : edge.toDreamId === selectedId ? edge.fromDreamId : null;
      if (other && other !== selectedId) result.set(other, Math.max(result.get(other) ?? 0, edge.score));
    }
    return result;
  }, [connections, selectedId]);
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return dreams.filter(d => {
      if (lens === 'kept' && !d.isPinned && !d.isFavourite) return false;
      if (lens === 'lucid' && !d.isLucid) return false;
      if (lens === 'linked' && !linked.has(d.id)) return false;
      return !needle || [d.title, d.content, d.analysis.summary, ...d.analysis.symbols.map(s => s.label), ...d.analysis.themes.map(t => t.label)].join(' ').toLowerCase().includes(needle);
    }).sort((a,b) => lens === 'linked' ? (linked.get(b.id) ?? 0)-(linked.get(a.id) ?? 0) : Number(b.isPinned)-Number(a.isPinned) || Number(b.isFavourite)-Number(a.isFavourite) || b.dreamDate.localeCompare(a.dreamDate));
  }, [dreams, lens, linked, query]);
  const surprise = () => {
    const alternatives = results.filter(d => d.id !== selectedId);
    const pool = alternatives.length ? alternatives : results;
    const dream = pool[Math.floor(Math.random()*pool.length)];
    if (dream) onSelect(dream);
  };
  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <SafeAreaView style={styles.backdrop}>
        <View style={styles.panel} accessibilityViewIsModal>
          <View style={styles.heading}>
            <View style={{flex:1}}><Text style={styles.title}>Dream Atlas</Text><Text style={styles.sub}>Find a memory in this map view.</Text></View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close atlas" onPress={onClose} style={styles.close}><WebSafeIcon name="close" size={24} color={colours.text}/></Pressable>
          </View>
          <TextInput accessibilityLabel="Search map dreams" value={query} onChangeText={setQuery} placeholder="Title, symbol, memory…" placeholderTextColor={colours.textMuted} style={styles.search} />
          <View style={styles.lenses}>
            {lenses.map(item => <Pressable key={item.key} accessibilityRole="button" accessibilityState={{selected:lens===item.key,disabled:item.key==='linked'&&!selectedId}} disabled={item.key==='linked'&&!selectedId} onPress={()=>setLens(item.key)} style={[styles.lens,lens===item.key&&styles.active,item.key==='linked'&&!selectedId&&{opacity:.4}]}><Text style={styles.lensText}>{item.label}</Text></Pressable>)}
          </View>
          <Pressable accessibilityRole="button" disabled={!results.length} onPress={surprise} style={[styles.surprise,!results.length&&{opacity:.4}]}>
            <WebSafeIcon name="sparkles" size={19} color={colours.amber}/><Text style={styles.lensText}>Rediscover a dream</Text><Text style={styles.sub}>{results.length} found</Text>
          </Pressable>
          <FlatList data={results} keyExtractor={d=>d.id} keyboardShouldPersistTaps="handled" style={{flex:1}} ListEmptyComponent={<Text style={styles.empty}>No dreams match this lens. Try another search or map view.</Text>} renderItem={({item})=>{
            const appearance=orbAppearance(item.id);
            return <Pressable accessibilityRole="button" accessibilityLabel={'Focus '+item.title} onPress={()=>onSelect(item)} style={[styles.row,item.id===selectedId&&styles.active]}>
              <MoodSeal dreamId={item.id} size={50}/>
              <View style={{flex:1,minWidth:0}}><Text numberOfLines={2} style={styles.rowTitle}>{item.title}{item.isPinned?'  ◆':item.isFavourite?'  ★':''}</Text><Text style={[styles.sub,{color:appearance.glow}]}>{familyNames[appearance.family]} · {item.dreamDate}</Text>{lens==='linked'&&<Text style={styles.sub}>{Math.round((linked.get(item.id)??0)*100)}% resonance</Text>}</View>
              <WebSafeIcon name="locate-outline" size={22} color={appearance.glow}/>
            </Pressable>;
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
  row:{flexDirection:'row',alignItems:'center',gap:12,padding:10,minHeight:72,borderRadius:14,borderWidth:1,borderColor:colours.border,marginBottom:6},
  rowTitle:{...typography.bodyStrong,color:colours.text},
  empty:{...typography.body,color:colours.textMuted,padding:18,textAlign:'center'}
});
