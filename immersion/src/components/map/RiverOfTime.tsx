import {useMemo} from 'react';
import {FlatList,Pressable,StyleSheet,Text,View} from 'react-native';
import type {DreamRecord} from '@/core/models';
import {riverOfTime} from '@/core/map/riverOfTime';
import {MoodSeal} from '@/components/ui/MoodSeal';
import {colours,typography} from '@/theme/tokens';
export function RiverOfTime({dreams,selectedId,onSelect}:{dreams:DreamRecord[];selectedId:string|null;onSelect:(d:DreamRecord)=>void}){
 const groups=useMemo(()=>riverOfTime(dreams),[dreams]);
 const entries=useMemo(()=>groups.flatMap(g=>g.dreams.map((d,i)=>({d,first:i===0,date:g.date,gap:g.gap}))),[groups]);
 return <FlatList style={styles.root} contentContainerStyle={{padding:14,paddingBottom:20}} data={entries} keyExtractor={item=>item.d.id} ListHeaderComponent={<View style={{paddingBottom:14}}><Text style={styles.title}>River of Time</Text><Text style={styles.meta}>Oldest to newest · spacing compressed; actual gaps labelled.</Text></View>} renderItem={({item})=><View>
 {item.first?<View style={{paddingLeft:24,paddingVertical:8}}>{item.gap!==null?<Text style={styles.gap}>{item.gap===1?'1 day':item.gap+' days'} since previous recorded date</Text>:null}<Text style={styles.date}>{item.date}</Text></View>:null}
 <Pressable accessibilityRole="button" accessibilityLabel={'Focus '+item.d.title} accessibilityState={{selected:selectedId===item.d.id}} onPress={()=>onSelect(item.d)} style={[styles.entry,selectedId===item.d.id&&styles.active]}><View style={styles.marker}/><MoodSeal dreamId={item.d.id} size={44}/><View style={{flex:1,minWidth:0}}><Text style={styles.name}>{item.d.title}</Text><Text style={styles.meta}>{item.d.isLucid?'Lucid · ':''}{item.d.analysis.dominantMood}</Text></View><Text style={styles.gap}>›</Text></Pressable></View>}/>
}
const styles=StyleSheet.create({root:{flex:1,backgroundColor:'#0A1020'},title:{...typography.h2,color:colours.text},meta:{...typography.caption,color:colours.textMuted},date:{...typography.bodyStrong,color:colours.cyan},gap:{...typography.caption,color:colours.violetBright},entry:{minHeight:64,flexDirection:'row',alignItems:'center',gap:9,padding:10,marginLeft:8,borderLeftWidth:2,borderColor:'#4D587B',backgroundColor:'#151A2C',marginBottom:5,borderTopRightRadius:12,borderBottomRightRadius:12},active:{backgroundColor:'#302749',borderColor:colours.cyan},marker:{width:7,height:7,borderRadius:4,backgroundColor:colours.cyan},name:{...typography.bodyStrong,color:colours.text}});
