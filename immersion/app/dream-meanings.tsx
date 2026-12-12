import { useMemo,useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/ui/Screen';
import { MeaningCard } from '@/components/ui/DreamMeaningsReading';
import { searchDreamMeanings,DREAM_MEANINGS } from '@/core/analysis/dreamMeanings';
import { colours,typography } from '@/theme/tokens';
export default function DreamMeaningsScreen(){
 const [query,setQuery]=useState('');
 const [spiritual,setSpiritual]=useState(false);
 const [limit,setLimit]=useState(12);
 const entries=useMemo(()=>searchDreamMeanings(query),[query]);
 return <Screen header={<View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Back from dream dictionary" onPress={()=>router.canGoBack()?router.back():router.replace('/(tabs)/journal')} style={styles.back}><Text style={styles.action}>‹ Back</Text></Pressable></View>} contentStyle={{paddingTop:12}}>
 <Text accessibilityRole="header" style={styles.heading}>Dream Dictionary</Text>
 <Text style={styles.body}>{DREAM_MEANINGS.length} original meanings to explore, even without a saved dream. Symbols can have different meanings depending on context and your own associations.</Text>
 <TextInput accessibilityLabel="Search dream dictionary" placeholder="Search symbols, colours, actions…" placeholderTextColor={colours.textMuted} value={query} onChangeText={v=>{setQuery(v);setLimit(12);}} style={styles.input} autoCorrect={false}/>
 <View style={styles.row}>{[false,true].map(v=><Pressable key={String(v)} accessibilityRole="button" accessibilityState={{selected:spiritual===v}} onPress={()=>setSpiritual(v)} style={[styles.button,spiritual===v&&styles.selected]}><Text style={styles.action}>{v?'Spiritual lens':'Symbolic lens'}</Text></Pressable>)}</View>
 <Text style={styles.body}>{entries.length} meanings found</Text>
 <View style={{gap:10,marginVertical:12}}>{entries.slice(0,limit).map(entry=><MeaningCard key={entry.id} entry={entry} spiritual={spiritual}/>)}</View>
 {!entries.length?<Text style={styles.body}>No matching entry yet. Try a shorter word or another image.</Text>:null}
 {entries.length>limit?<Pressable accessibilityRole="button" onPress={()=>setLimit(n=>n+12)} style={styles.button}><Text style={styles.action}>Explore more meanings</Text></Pressable>:null}
 <Text style={[styles.body,{marginTop:16}]}>An original symbolic reference, not a prediction, diagnosis or proof of spiritual events. Available offline once the app is loaded.</Text>
 </Screen>;
}
const styles=StyleSheet.create({
 header:{paddingHorizontal:16,paddingVertical:4},back:{minHeight:44,alignSelf:'flex-start',justifyContent:'center',paddingHorizontal:12},heading:{...typography.h1,color:colours.text,marginBottom:8},body:{...typography.caption,color:colours.textMuted,lineHeight:20},input:{...typography.body,color:colours.text,minHeight:48,paddingHorizontal:14,borderWidth:1,borderColor:colours.borderStrong,borderRadius:12,backgroundColor:'#14162A',marginVertical:14},row:{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:12},button:{minHeight:44,justifyContent:'center',paddingHorizontal:14,borderRadius:12,borderWidth:1,borderColor:colours.borderStrong,backgroundColor:'#18152B'},selected:{backgroundColor:'#39264F',borderColor:colours.violetBright},action:{...typography.bodyStrong,color:colours.violetBright}
});